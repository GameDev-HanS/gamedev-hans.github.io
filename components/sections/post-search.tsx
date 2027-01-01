"use client"

import { Suspense, useMemo, useRef, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { SearchIcon, XIcon } from "lucide-react"

import { Reveal } from "@/components/shared/motion/reveal"
import { Pagination } from "@/components/shared/pagination"
import { Input } from "@/components/ui/input"
import { STAGGER } from "@/lib/motion"
import { UI, type Locale } from "@/lib/i18n"
import type { SearchIndexEntry } from "@/lib/posts"

/** 목록의 글 하나. card는 서버에서 그린 PostCard (썸네일 basePath가 서버에서만 정확해서 클라이언트는 거르기만 함) */
export type SearchItem = { slug: string; card: ReactNode }

type IndexState =
  | { status: "idle" | "loading" | "error" }
  | { status: "ready"; entries: Map<string, SearchIndexEntry> }

const COLUMNS = 3
/** 한 페이지에 보여 주는 글 수 */
const PAGE_SIZE = 12

type PostSearchProps = { items: SearchItem[]; indexUrl: string; locale?: Locale }

const normalize = (value: string) => value.normalize("NFC").toLowerCase()

/** 공백으로 나눈 단어가 모두 들어 있으면 일치. "#셰이더"처럼 #으로 시작하면 태그 이름의 일부와 비교 */
function matches(entry: SearchIndexEntry, terms: string[]): boolean {
  return terms.every((term) =>
    term.startsWith("#") && term.length > 1
      ? entry.tags.some((tag) => tag.includes(term.slice(1)))
      : entry.text.includes(term)
  )
}

// 블로그 목록 검색바 + 글 카드 그리드. 지금 보고 있는 보기(전체·분류)의 글 안에서 찾습니다.
// 검색할 본문은 페이지에 넣지 않고, 검색창에 처음 포커스하거나 입력할 때 indexUrl(/blog/search-index.json)을
// 한 번만 불러옵니다 (v1.2.1). 불러오는 동안·실패하면 안내 문구를 보여 주고 목록은 그대로 둡니다.
// 검색어가 없으면 12개씩 나눠 주소의 ?page= 페이지를 보여 주고 (v1.2.4), Esc나 지우기 버튼으로 검색어를 비웁니다.
// 검색은 페이지와 상관없이 모든 글에서 찾고, 결과는 나누지 않고 모두 보여 줍니다.
// 정적 페이지에는 ?page=가 없으므로 빌드 때는 1페이지를 그려 두고, 브라우저에서 주소를 읽어 바꿉니다 (Suspense 필요).
export function PostSearch(props: PostSearchProps) {
  return (
    <Suspense fallback={<PostSearchView {...props} requestedPage={1} />}>
      <PostSearchFromUrl {...props} />
    </Suspense>
  )
}

function PostSearchFromUrl(props: PostSearchProps) {
  return <PostSearchView {...props} requestedPage={Number(useSearchParams().get("page"))} />
}

function PostSearchView({
  items,
  indexUrl,
  locale = "ko",
  requestedPage,
}: PostSearchProps & { requestedPage: number }) {
  const t = UI[locale]
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState<IndexState>({ status: "idle" })
  const requested = useRef(false)
  const top = useRef<HTMLDivElement>(null)

  const loadIndex = () => {
    if (requested.current) return
    requested.current = true
    setIndex({ status: "loading" })
    fetch(indexUrl)
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<SearchIndexEntry[]>
      })
      .then((entries) => setIndex({ status: "ready", entries: new Map(entries.map((entry) => [entry.slug, entry])) }))
      .catch(() => {
        // 다음 포커스·입력 때 다시 시도할 수 있게 합니다
        requested.current = false
        setIndex({ status: "error" })
      })
  }

  const terms = useMemo(() => normalize(query).split(/\s+/).filter(Boolean), [query])
  const searching = terms.length > 0 && index.status === "ready"
  const shown = searching
    ? items.filter((item) => {
        const entry = index.entries.get(item.slug)
        return entry !== undefined && matches(entry, terms)
      })
    : items

  // 숫자가 아니거나 범위를 벗어난 ?page=는 가까운 페이지로 맞춥니다
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), pageCount)
  const visible = searching ? shown : shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // 검색창 아래 한 줄 안내: 결과 개수, 또는 인덱스를 불러오는 중·실패
  const status =
    terms.length === 0
      ? ""
      : index.status === "ready"
        ? t.searchResults(shown.length)
        : index.status === "error"
          ? t.searchError
          : t.searchLoading

  return (
    <div ref={top} className="flex min-w-0 scroll-mt-20 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onFocus={loadIndex}
            onChange={(event) => {
              loadIndex()
              setQuery(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("")
            }}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
            // 브라우저 기본 지우기(×) 버튼은 숨기고 아래 버튼으로 통일
            className="h-10 pr-10 pl-9 text-sm md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.clearSearch}
              className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <XIcon aria-hidden className="size-4" />
            </button>
          )}
        </div>
        {/* 결과 개수·불러오는 중 안내는 화면 낭독기에도 바뀔 때마다 읽어 줍니다 */}
        <p aria-live="polite" className="font-mono text-xs text-muted-foreground">
          {status}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {searching ? t.noSearchResults : t.noPosts}
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, i) => (
            <Reveal as="li" key={item.slug} delay={(i % COLUMNS) * STAGGER}>
              {item.card}
            </Reveal>
          ))}
        </ul>
      )}
      {!searching && (
        <Pagination
          page={page}
          pageCount={pageCount}
          onNavigate={() => top.current?.scrollIntoView()}
          locale={locale}
        />
      )}
    </div>
  )
}
