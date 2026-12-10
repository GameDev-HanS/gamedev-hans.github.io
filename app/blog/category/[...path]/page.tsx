import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Container } from "@/components/layout/container"
import { BlogBrowser } from "@/components/sections/blog-browser"
import { PageHeader } from "@/components/shared/page-header"
import { pageMetadata } from "@/lib/metadata"
import { findCategory, getAllCategoryPaths, getPostsByCategory } from "@/lib/posts"

// 빌드 시 content/categories.json의 모든 분류(글이 없는 분류 포함)마다 정적 페이지를 만들고, 그 밖의 주소는 404
// /blog/category/client, /blog/category/client/unity … (v1.2.0)
export function generateStaticParams() {
  return getAllCategoryPaths().map((path) => ({ path }))
}

export const dynamicParams = false

const title = (labels: string[]) => labels.join(" › ")
const describe = (labels: string[], count: number) => `'${title(labels)}' 분류 글 ${count}개`

export async function generateMetadata({ params }: PageProps<"/blog/category/[...path]">): Promise<Metadata> {
  const { path } = await params
  const category = findCategory(path)
  if (!category) return {}
  const href = `/blog/category/${category.path.join("/")}`
  return pageMetadata({
    title: title(category.labels),
    description: describe(category.labels, getPostsByCategory(category.path).length),
    path: href,
    // 영어판 분류 페이지(/en/blog/category/...)와 서로 연결
    languages: { ko: href, en: `/en${href}` },
  })
}

// 분류별 글 목록: /blog와 같은 구성이고, 분류 트리에서 이 분류가 강조됩니다. 상위 분류는 하위 분류 글까지 모두 보여 줍니다.
export default async function CategoryPage({ params }: PageProps<"/blog/category/[...path]">) {
  const { path } = await params
  const category = findCategory(path)
  if (!category) notFound()
  const posts = getPostsByCategory(category.path)

  return (
    <Container className="flex flex-col gap-8 py-12">
      <PageHeader title={title(category.labels)} description={describe(category.labels, posts.length)} />
      <BlogBrowser posts={posts} current={category.path} />
    </Container>
  )
}
