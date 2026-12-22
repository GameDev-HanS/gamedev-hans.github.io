import { Container } from "@/components/layout/container"
import { BlogActivity } from "@/components/sections/blog-activity"
import { BlogBrowser } from "@/components/sections/blog-browser"
import { PageHeader } from "@/components/shared/page-header"
import { pageMetadata } from "@/lib/metadata"
import { getAllPosts } from "@/lib/posts"

export const metadata = pageMetadata({
  title: "블로그",
  description: "게임 개발 공부와 개발 과정, 일상 기록",
  path: "/blog",
  languages: { ko: "/blog", en: "/en/blog" },
})

// 블로그 전체 글: 제목 → 왼쪽 분류 트리 + 검색바·글 카드 (v1.2.0)
export default function BlogPage() {
  return (
    <Container className="flex flex-col gap-8 py-12">
      <PageHeader title="블로그" description="게임 개발 공부와 개발 과정, 일상 기록" />
      <BlogBrowser posts={getAllPosts()} current={[]} />
      <BlogActivity />
    </Container>
  )
}
