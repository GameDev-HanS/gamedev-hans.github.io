// 클라이언트 컴포넌트에서 import하면 빌드 단계에서 오류가 나도록 막습니다 (fs 사용)
import "server-only"

import fs from "node:fs"
import path from "node:path"

import GithubSlugger from "github-slugger"
import matter from "gray-matter"
import { toString as mdastToString } from "mdast-util-to-string"
import { cache } from "react"
import remarkGfm from "remark-gfm"
import remarkMdx from "remark-mdx"
import remarkParse from "remark-parse"
import { unified } from "unified"
import { visit } from "unist-util-visit"
import { z } from "zod"

import { SLUG, SLUG_MESSAGE, dateString, formatIssues, required } from "./schema"

// 블로그 글 데이터 로더. content/posts/*.mdx의 맨 위 YAML(frontmatter)을 읽고 검증합니다.
// 형식이 틀리면 파일 이름이 들어간 메시지로 빌드를 실패시켜 잘못된 글이 배포되지 않게 합니다.
const POSTS_DIR = path.join(process.cwd(), "content", "posts")
const PUBLIC_DIR = path.join(process.cwd(), "public")

// YAML은 2026-11-09를 Date로 읽으므로 문자열 YYYY-MM-DD로 맞춘 뒤 검사
const yamlDate = (example: string) =>
  z.preprocess((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value), dateString(example))

/** 글 수정 이력(선택): 오래된 것부터 날짜순 { date, note } 목록. 한국어 글과 영어 번역본이 함께 씁니다 */
const historySchema = (exampleNote: string) =>
  z
    .array(
      z.object({
        date: yamlDate(`- { date: 2026-12-04, note: ${exampleNote} }`),
        note: z.string(required(`note: ${exampleNote}`)).trim().min(1, "설명이 비어 있습니다"),
      })
    )
    .refine(
      (items) => items.every((item, i) => i === 0 || items[i - 1].date <= item.date),
      "날짜가 오래된 것부터 차례대로 적혀 있어야 합니다"
    )
    .optional()

type HistoryItem = { date: string; note: string }

/** 마지막 수정일: 이력의 마지막 날짜가 작성일보다 뒤일 때만 */
function lastUpdate(history: HistoryItem[], date: string): string | undefined {
  const last = history.at(-1)?.date
  return last && last > date ? last : undefined
}

const frontmatterSchema = z.object({
  title: z.string(required("title: 게임 루프 이해하기")).trim().min(1, "제목이 비어 있습니다"),
  date: yamlDate("date: 2026-11-09"),
  // 처음 작성한 시각(선택, "HH:mm"): 같은 날 쓴 글끼리 작성 순서대로 정렬합니다. 수정해도 바꾸지 않습니다
  time: z
    .string("따옴표로 감싼 \"HH:mm\" 형식이어야 합니다 (예: time: \"14:30\")")
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "\"HH:mm\" 형식이어야 합니다 (예: time: \"14:30\")")
    .optional(),
  summary: z.string(required("summary: 한 줄 요약")).trim().min(1, "요약이 비어 있습니다"),
  // 분류: content/categories.json의 "상위" 또는 "상위/하위" (예: client/unity, daily). 실제 존재 여부는 readPost에서 검사
  category: z
    .string(required("category: client/unity"))
    .regex(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/, "\"상위\" 또는 \"상위/하위\" 형식이어야 합니다 (예: client/unity, daily)"),
  // 글 수정 이력(선택): 오래된 것부터 날짜순 { date, note } 목록. 글 상세의 '히스토리' 블록에 표시
  history: historySchema("첫 작성"),
  tags: z
    .array(z.string().regex(SLUG, SLUG_MESSAGE), required("tags: [game-programming, devlog]"))
    .min(1, "태그를 1개 이상 적습니다")
    // 같은 태그가 두 번 있으면 칩이 겹쳐 보이므로 막습니다
    .refine((tags) => new Set(tags).size === tags.length, "같은 태그가 두 번 적혀 있습니다"),
  // 대표 이미지(선택): public/images/posts/ 아래 파일 경로
  thumbnail: z
    .string()
    .regex(/^\/images\/posts\/(?!.*\.\.)\S+$/, "/images/posts/로 시작하는 경로여야 합니다")
    .optional(),
})

// 태그 표시 이름 대응표 content/tags.json: { "영문 slug": "화면에 보일 이름" }
const TAGS_JSON = "content/tags.json"
const tagLabelsSchema = z
  .record(z.string(), z.string("표시 이름은 문자열이어야 합니다").trim().min(1, "표시 이름이 비어 있습니다"))
  // 키 검사는 record의 키 스키마 대신 여기서 합니다 (키 스키마 메시지는 zod 기본 영어 문구로 바뀌어 보임)
  .superRefine((labels, ctx) => {
    for (const key of Object.keys(labels)) {
      if (!SLUG.test(key)) {
        ctx.addIssue({ code: "custom", path: [key], message: `키(태그 slug)는 ${SLUG_MESSAGE}` })
      }
    }
  })

/** 화면에 보일 태그. slug는 URL(/blog/tags/<slug>), label은 표시 이름 */
export type Tag = { slug: string; label: string }

/** 글의 분류. path는 URL(/blog/category/client/unity), labels는 표시 이름 (["클라이언트", "Unity"]) */
export type PostCategory = { path: string[]; labels: string[] }

/** 목차 항목: 본문의 ##(depth 2)·###(depth 3) 제목. id는 rehype-slug가 제목에 붙이는 것과 같은 값 */
export type TocItem = { depth: 2 | 3; text: string; id: string }

export type Post = Omit<z.infer<typeof frontmatterSchema>, "tags" | "category" | "history"> & {
  /** 파일 이름 (URL: /blog/<slug>) */
  slug: string
  /** frontmatter 순서 그대로, 표시 이름을 붙인 태그 */
  tags: Tag[]
  /** 표시 이름을 붙인 분류 */
  category: PostCategory
  /** 글 수정 이력 (오래된 것부터). 한국어 글은 frontmatter에 없으면 [{ date, note: "작성" }], 영어판은 번역본에 적은 것만 (없으면 []) */
  history: HistoryItem[]
  /** 마지막 수정일 (history의 마지막 날짜, 작성일보다 뒤일 때만) */
  updated?: string
  /** 본문에 <Video> 컴포넌트가 있는지 (빌드 시 계산, 목록 카드의 "영상" 표시) */
  hasVideo: boolean
  /** 영어 번역본(content/posts/en/<slug>.mdx)이 있는지 (목록 카드의 "EN" 표시, 언어 전환) */
  hasEnglish: boolean
  /** 목차 (본문 ##·### 제목) */
  toc: TocItem[]
  /** 검색용 본문 평문 (/blog 검색바) */
  searchText: string
}

// MDX 본문을 문법 트리로 읽는 파서. MDX 빌드(next.config.ts)와 같은 문법 규칙(remark-mdx + remark-gfm)을 씁니다.
// frontmatter는 gray-matter가 이미 떼어 낸 본문을 넘기므로 remark-frontmatter는 필요 없습니다.
const mdxParser = unified().use(remarkParse).use(remarkMdx).use(remarkGfm)

type BodyInfo = { hasVideo: boolean; toc: TocItem[]; searchText: string }

// 같은 본문은 한 번만 해석합니다. getAllPosts()는 React cache라 정적 빌드에서 페이지마다 다시 불리므로,
// 본문 내용을 키로 결과를 모듈에 기억해 둡니다 (내용이 바뀌면 키가 달라져 다시 해석)
const bodyMemo = new Map<string, BodyInfo>()

/**
 * 본문(frontmatter 제외)을 MDX 문법 트리로 한 번 읽어 다음을 구합니다.
 * - hasVideo: <Video> 컴포넌트가 있는지. 정규식 대신 JSX 요소 이름으로 찾으므로 코드 블록·인라인 코드와
 *   {/* 주석 *\/} 안에 예시로 적은 <Video>는 세지 않습니다.
 * - toc: ##·### 제목 목록. id는 rehype-slug(next.config.ts)와 같은 github-slugger로 문서 안 모든 제목을
 *   차례대로 넣어 계산해야 같은 이름 제목의 -1, -2 번호가 맞습니다.
 * - searchText: 글자·코드만 이은 평문 (JSX 속성·{표현식}·import는 빠짐)
 */
function analyzeBody(content: string, where: string): BodyInfo {
  const memo = bodyMemo.get(content)
  if (memo) return memo

  let tree
  try {
    tree = mdxParser.parse(content)
  } catch (error) {
    // MDX 문법 오류는 어차피 글 렌더링에서도 빌드가 실패하므로, 파일 이름을 붙여 먼저 알립니다
    throw new Error(`${where}: MDX 본문을 읽을 수 없습니다 — ${(error as Error).message}`)
  }
  let hasVideo = false
  const toc: TocItem[] = []
  const words: string[] = []
  const slugger = new GithubSlugger()
  visit(tree, (node) => {
    // node.type으로 좁히면 name(string | null)이 있는 MDX JSX 노드 타입이 됩니다 (프래그먼트 <>는 null)
    if ((node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") && node.name === "Video") {
      hasVideo = true
    } else if (node.type === "heading") {
      const text = mdastToString(node)
      const id = slugger.slug(text)
      if (node.depth === 2 || node.depth === 3) toc.push({ depth: node.depth, text, id })
    } else if (node.type === "text" || node.type === "inlineCode" || node.type === "code") {
      words.push(node.value)
    }
  })
  const info = { hasVideo, toc, searchText: words.join(" ").replace(/\s+/g, " ").trim() }
  bodyMemo.set(content, info)
  return info
}

// ── 분류 (content/categories.json) ─────────────────────────────────
// [{ slug, label, labelEn, children?: [{ slug, label, labelEn }] }] 순서 = 사이드바 순서
const CATEGORIES_JSON = "content/categories.json"

const categoryNode = z.object({
  slug: z.string().regex(SLUG, `slug는 ${SLUG_MESSAGE}`),
  label: z.string("표시 이름(label)이 필요합니다").trim().min(1, "표시 이름이 비어 있습니다"),
  labelEn: z.string("영어 이름(labelEn)이 필요합니다").trim().min(1, "영어 이름이 비어 있습니다"),
})
const categoriesSchema = z
  .array(categoryNode.extend({ children: z.array(categoryNode).optional() }))
  .superRefine((items, ctx) => {
    const unique = (slugs: string[], at: (string | number)[]) => {
      if (new Set(slugs).size !== slugs.length) {
        ctx.addIssue({ code: "custom", path: at, message: "같은 slug가 두 번 있습니다" })
      }
    }
    unique(items.map((item) => item.slug), [])
    items.forEach((item, i) => unique((item.children ?? []).map((child) => child.slug), [i, "children"]))
  })

export type CategoryNode = z.infer<typeof categoryNode> & { children?: z.infer<typeof categoryNode>[] }

/** 분류 트리. 파일이 없거나 JSON·형식이 틀리면 빌드 실패 (글마다 category가 필수라서) */
export const getCategories = cache((): CategoryNode[] => {
  const parsed = categoriesSchema.safeParse(readJson(CATEGORIES_JSON))
  if (!parsed.success) {
    throw new Error(`${CATEGORIES_JSON}: 분류 목록이 올바르지 않습니다 — ${formatIssues(parsed.error)}`)
  }
  return parsed.data
})

/** "client/unity" → 분류 이름. 없는 분류면 null */
function resolveCategory(value: string, locale: "ko" | "en" = "ko"): PostCategory | null {
  const [main, sub] = value.split("/")
  const top = getCategories().find((item) => item.slug === main)
  if (!top) return null
  const pick = (node: z.infer<typeof categoryNode>) => (locale === "en" ? node.labelEn : node.label)
  if (sub === undefined) return { path: [top.slug], labels: [pick(top)] }
  const child = top.children?.find((item) => item.slug === sub)
  return child ? { path: [top.slug, child.slug], labels: [pick(top), pick(child)] } : null
}

/** 언어별 글 목록 (영어는 번역본이 있는 글만) */
const postsOf = (locale: "ko" | "en"): Post[] => (locale === "en" ? getAllEnglishPosts() : getAllPosts())

/**
 * 분류 트리에 글 수를 붙여 돌려줍니다 (상위 분류의 수 = 그 아래 모든 글).
 * locale "en"이면 label을 영어 이름(labelEn)으로 바꾸고, 글 수도 번역본이 있는 글로 셉니다.
 */
export function getCategoryTree(
  locale: "ko" | "en" = "ko"
): (CategoryNode & { count: number; children: (z.infer<typeof categoryNode> & { count: number })[] })[] {
  const posts = postsOf(locale)
  const countOf = (path: string[]) => posts.filter((post) => inCategory(post, path)).length
  const named = <T extends z.infer<typeof categoryNode>>(node: T): T =>
    locale === "en" ? { ...node, label: node.labelEn } : node
  return getCategories().map((top) => ({
    ...named(top),
    count: countOf([top.slug]),
    children: (top.children ?? []).map((child) => ({ ...named(child), count: countOf([top.slug, child.slug]) })),
  }))
}

/** 분류 경로(["client"] 또는 ["client", "unity"])에 속하는지. 상위 경로면 그 아래 하위 분류 글도 포함 */
function inCategory(post: Post, path: string[]): boolean {
  return path.every((slug, i) => post.category.path[i] === slug)
}

/** 분류 경로의 글을 최신순으로 (getAllPosts()와 같은 순서). locale "en"이면 번역본이 있는 글만 */
export function getPostsByCategory(path: string[], locale: "ko" | "en" = "ko"): Post[] {
  return postsOf(locale).filter((post) => inCategory(post, path))
}

/** 분류 경로 → 표시 이름(locale "en"이면 영어 이름). 없는 경로면 null */
export function findCategory(path: string[], locale: "ko" | "en" = "ko"): PostCategory | null {
  if (path.length === 0 || path.length > 2) return null
  return resolveCategory(path.join("/"), locale)
}

/** 모든 분류 경로 (글 0개 분류 포함, 정적 페이지 생성용) */
export function getAllCategoryPaths(): string[][] {
  return getCategories().flatMap((top) => [[top.slug], ...(top.children ?? []).map((child) => [top.slug, child.slug])])
}

/** 저장소의 JSON 파일을 읽습니다. 파일이 없으면 undefined, JSON이 틀리면 빌드 실패 */
function readJson(file: string): unknown {
  const full = path.join(process.cwd(), file)
  if (!fs.existsSync(full)) return undefined
  // Windows 편집기가 붙이는 BOM(파일 맨 앞의 보이지 않는 문자)은 JSON 오류가 되므로 떼고 읽습니다
  const text = fs.readFileSync(full, "utf8")
  const raw = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  try {
    return JSON.parse(raw)
  } catch (error) {
    throw new Error(`${file}: JSON 형식이 올바르지 않습니다 — ${(error as Error).message}`)
  }
}

/**
 * 태그 slug → 표시 이름 대응표. 파일이 없으면 빈 대응표(모든 태그를 slug 그대로 표시)이고,
 * JSON이나 형식이 틀리면 빌드를 실패시킵니다. 대응표에만 있고 글에 안 쓰인 태그는 괜찮습니다.
 */
const getTagLabels = cache((): Record<string, string> => {
  const data = readJson(TAGS_JSON)
  if (data === undefined) return {}

  const parsed = tagLabelsSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error(`${TAGS_JSON}: 태그 표시 이름 대응표가 올바르지 않습니다 — ${formatIssues(parsed.error)}`)
  }
  return parsed.data
})

function toTag(slug: string): Tag {
  // 대응표에 없는 태그는 slug를 그대로 표시 (hasOwn: "constructor" 같은 기본 속성 이름을 피함)
  const labels = getTagLabels()
  return { slug, label: Object.hasOwn(labels, slug) ? labels[slug] : slug }
}

/** 글 폴더의 .mdx 파일 이름 목록 (en/ 같은 하위 폴더는 .mdx로 끝나지 않아 빠짐) */
function listMdx(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir).filter((file) => file.endsWith(".mdx"))
}

function readPost(file: string): Post {
  const where = `content/posts/${file}`
  const slug = file.replace(/\.mdx$/, "")
  if (!SLUG.test(slug)) {
    throw new Error(`${where}: 파일 이름은 ${SLUG_MESSAGE}`)
  }

  const { data, content } = matter(fs.readFileSync(path.join(POSTS_DIR, file), "utf8"))
  const parsed = frontmatterSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error(`${where}: 글 정보(frontmatter)가 올바르지 않습니다 — ${formatIssues(parsed.error)}`)
  }

  const { thumbnail } = parsed.data
  if (thumbnail && !fs.existsSync(path.join(PUBLIC_DIR, thumbnail))) {
    throw new Error(`${where}: thumbnail 파일이 없습니다 — public${thumbnail}`)
  }

  const category = resolveCategory(parsed.data.category)
  if (!category) {
    const known = getAllCategoryPaths().map((p) => p.join("/")).join(", ")
    throw new Error(`${where}: ${CATEGORIES_JSON}에 없는 분류입니다 — category: ${parsed.data.category} (쓸 수 있는 값: ${known})`)
  }

  const history = parsed.data.history?.length ? parsed.data.history : [{ date: parsed.data.date, note: "작성" }]

  return {
    slug,
    ...parsed.data,
    tags: parsed.data.tags.map(toTag),
    category,
    history,
    updated: lastUpdate(history, parsed.data.date),
    ...analyzeBody(content, where),
    hasEnglish: getEnglishEntries().has(slug),
  }
}

/**
 * 모든 글을 처음 작성한 순서의 최신순(날짜·시각 내림차순, 그래도 같으면 slug순)으로 돌려줍니다. 글 폴더가 없으면 빈 배열.
 * React cache로 한 번의 렌더(페이지·generateMetadata) 안에서는 파일을 한 번만 읽습니다.
 */
export const getAllPosts = cache((): Post[] =>
  listMdx(POSTS_DIR)
    .map(readPost)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? "") || a.slug.localeCompare(b.slug))
)

// ── 영어판 (v1.1.0) ────────────────────────────────────────────────
// content/posts/en/<slug>.mdx: 한국어 글과 같은 파일 이름으로 번역본을 둡니다.
// frontmatter에는 title·summary와 (선택) 영어 수정 이력 history만 적고, 날짜·태그·대표 이미지는 한국어 원문 것을 씁니다.
const EN_POSTS_DIR = path.join(POSTS_DIR, "en")

const enFrontmatterSchema = z
  .object({
    title: z.string(required("title: Understanding the Game Loop")).trim().min(1, "제목이 비어 있습니다"),
    summary: z.string(required("summary: One-line summary")).trim().min(1, "요약이 비어 있습니다"),
    // 영어로 쓴 수정 이력(선택, v1.2.1). 적으면 영어 페이지에 히스토리·수정일이 보이고, 없으면 숨깁니다
    history: historySchema("First published"),
  })
  // date·tags 등을 적으면 원문과 어긋날 수 있으므로 막습니다 (원문 값을 씀)
  .strict()

type EnglishEntry = z.infer<typeof enFrontmatterSchema> & BodyInfo

/** 번역본 slug → 제목·요약·영상 여부. 원문(content/posts/<slug>.mdx)이 없는 번역본은 빌드 실패. */
const getEnglishEntries = cache((): Map<string, EnglishEntry> => {
  const koSlugs = new Set(listMdx(POSTS_DIR).map((file) => file.replace(/\.mdx$/, "")))
  const entries = new Map<string, EnglishEntry>()
  for (const file of listMdx(EN_POSTS_DIR)) {
    const where = `content/posts/en/${file}`
    const slug = file.replace(/\.mdx$/, "")
    if (!koSlugs.has(slug)) {
      throw new Error(`${where}: 같은 이름의 한국어 원문(content/posts/${file})이 없습니다 — 번역본은 원문과 같은 파일 이름으로 둡니다`)
    }
    const { data, content } = matter(fs.readFileSync(path.join(EN_POSTS_DIR, file), "utf8"))
    const parsed = enFrontmatterSchema.safeParse(data)
    if (!parsed.success) {
      throw new Error(
        `${where}: 영어 글 정보(frontmatter)가 올바르지 않습니다 (title·summary·history만 적습니다) — ${formatIssues(parsed.error)}`
      )
    }
    entries.set(slug, { ...parsed.data, ...analyzeBody(content, where) })
  }
  return entries
})

/**
 * 원문 글을 영어판으로: 제목·요약·영상 여부·목차·본문은 번역본, 태그는 영문 slug를 그대로 표시 이름으로,
 * 분류는 영어 이름(labelEn)으로. 수정 이력·수정일은 번역본에 적은 영어 history 기준이고,
 * 없으면 비워서 영어판(상세·카드)에 보이지 않습니다 (한국어 설명이 섞이지 않게).
 */
function toEnglish(post: Post, entry: EnglishEntry): Post {
  const history = entry.history ?? []
  return {
    ...post,
    history,
    updated: lastUpdate(history, post.date),
    title: entry.title,
    summary: entry.summary,
    hasVideo: entry.hasVideo,
    toc: entry.toc,
    searchText: entry.searchText,
    tags: post.tags.map((tag) => ({ slug: tag.slug, label: tag.slug })),
    category: resolveCategory(post.category.path.join("/"), "en")!,
  }
}

/** 번역본이 있는 글을 영어판으로, 최신순(getAllPosts()와 같은 순서)으로 돌려줍니다. */
export const getAllEnglishPosts = cache((): Post[] => {
  const entries = getEnglishEntries()
  return getAllPosts().flatMap((post) => {
    const entry = entries.get(post.slug)
    return entry ? [toEnglish(post, entry)] : []
  })
})

/** slug의 영어판 글. 번역본이 없으면 null. */
export function getEnglishPostBySlug(slug: string): Post | null {
  return getAllEnglishPosts().find((post) => post.slug === slug) ?? null
}

/** 영어판 글 사이의 앞뒤 글 (번역본이 있는 글끼리만, getAdjacentPosts와 같은 방향) */
export function getAdjacentEnglishPosts(slug: string): { prev: Post | null; next: Post | null } {
  return adjacent(getAllEnglishPosts(), slug)
}

/**
 * 글에 쓰인 모든 태그와 글 수. 글 수가 많은 순, 같으면 slug순입니다.
 * (한 글 안의 태그 중복은 frontmatter 검증에서 막습니다)
 */
export const getAllTags = cache((): (Tag & { count: number })[] => {
  const counts = new Map<string, Tag & { count: number }>()
  for (const post of getAllPosts()) {
    for (const tag of post.tags) {
      const entry = counts.get(tag.slug)
      if (entry) entry.count += 1
      else counts.set(tag.slug, { ...tag, count: 1 })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug))
})

/** 검색 인덱스 한 항목 (/blog/search-index.json). 검색바가 처음 쓰일 때만 불러옵니다 (v1.2.1) */
export type SearchIndexEntry = {
  slug: string
  /** 제목·요약·분류·태그·본문을 이어 NFC 정규화·소문자로 바꾼 문자열 */
  text: string
  /** 태그 표시 이름·slug (소문자). "#단어" 검색은 여기서만 찾음 */
  tags: string[]
}

/** 검색 인덱스 (최신순). locale "en"이면 영어판 글(제목·요약·본문·분류 모두 영어)로 만듭니다 */
export function getSearchIndex(locale: "ko" | "en" = "ko"): SearchIndexEntry[] {
  return postsOf(locale).map((post) => {
    const tags = post.tags.flatMap((tag) => [tag.label, tag.slug]).map((value) => value.normalize("NFC").toLowerCase())
    return {
      slug: post.slug,
      text: [post.title, post.summary, ...post.category.labels, ...tags, post.searchText]
        .join(" ")
        .normalize("NFC")
        .toLowerCase(),
      tags,
    }
  })
}

/** 그 태그가 붙은 글을 최신순으로 돌려줍니다 (getAllPosts()와 같은 순서). 없으면 빈 배열. */
export function getPostsByTag(tag: string): Post[] {
  return getAllPosts().filter((post) => post.tags.some((item) => item.slug === tag))
}

/** slug에 해당하는 글을 돌려주고, 없으면 null. */
export function getPostBySlug(slug: string): Post | null {
  return getAllPosts().find((post) => post.slug === slug) ?? null
}

/**
 * 날짜순으로 바로 앞뒤 글을 돌려줍니다. prev는 더 오래된 글, next는 더 최근 글이고 없으면 null.
 * 순서는 getAllPosts()와 같습니다 (같은 날이면 slug순).
 */
export function getAdjacentPosts(slug: string): { prev: Post | null; next: Post | null } {
  return adjacent(getAllPosts(), slug)
}

function adjacent(posts: Post[], slug: string): { prev: Post | null; next: Post | null } {
  const index = posts.findIndex((post) => post.slug === slug)
  if (index === -1) return { prev: null, next: null }
  return {
    // 목록이 최신순이라 뒤쪽(index + 1)이 더 오래된 글
    prev: posts[index + 1] ?? null,
    next: posts[index - 1] ?? null,
  }
}
