import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Container } from "@/components/layout/container"
import { BlogBrowser } from "@/components/sections/blog-browser"
import { PageHeader } from "@/components/shared/page-header"
import { pageMetadata } from "@/lib/metadata"
import { findCategory, getAllCategoryPaths, getPostsByCategory } from "@/lib/posts"

// 영어판 분류별 글 목록: 한국어 /blog/category/...와 같이 모든 분류(글이 없는 분류 포함)마다 정적 페이지를 만들고,
// 그 밖의 주소는 404. /en/blog/category/server, /en/blog/category/server/multithread …
export function generateStaticParams() {
  return getAllCategoryPaths().map((path) => ({ path }))
}

export const dynamicParams = false

const title = (labels: string[]) => labels.join(" › ")
const describe = (labels: string[], count: number) => `${count} post${count === 1 ? "" : "s"} in '${title(labels)}'`

export async function generateMetadata({ params }: PageProps<"/en/blog/category/[...path]">): Promise<Metadata> {
  const { path } = await params
  const category = findCategory(path, "en")
  if (!category) return {}
  const href = `/blog/category/${category.path.join("/")}`
  return pageMetadata({
    title: title(category.labels),
    description: describe(category.labels, getPostsByCategory(category.path, "en").length),
    path: `/en${href}`,
    locale: "en",
    languages: { ko: href, en: `/en${href}` },
  })
}

// 분류별 글 목록 (영어): /en/blog와 같은 구성이고, 분류 트리에서 이 분류가 강조됩니다.
// 상위 분류는 하위 분류 글까지 모두 보여 줍니다. 글은 번역본이 있는 글만입니다.
export default async function EnglishCategoryPage({ params }: PageProps<"/en/blog/category/[...path]">) {
  const { path } = await params
  const category = findCategory(path, "en")
  if (!category) notFound()
  const posts = getPostsByCategory(category.path, "en")

  return (
    <Container className="flex flex-col gap-8 py-12">
      <PageHeader title={title(category.labels)} description={describe(category.labels, posts.length)} />
      <BlogBrowser posts={posts} current={category.path} locale="en" />
    </Container>
  )
}
