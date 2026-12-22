import { Container } from "@/components/layout/container"
import { BlogActivity } from "@/components/sections/blog-activity"
import { BlogBrowser } from "@/components/sections/blog-browser"
import { PageHeader } from "@/components/shared/page-header"
import { UI } from "@/lib/i18n"
import { pageMetadata } from "@/lib/metadata"
import { getAllEnglishPosts } from "@/lib/posts"

export const metadata = pageMetadata({
  title: UI.en.blogTitle,
  description: UI.en.blogDescription,
  path: "/en/blog",
  locale: "en",
  languages: { ko: "/blog", en: "/en/blog" },
})

// 영어 글 목록: 한국어 /blog와 같은 구성(왼쪽 분류 트리 + 검색바·글 카드)이고 글자만 영어입니다.
// 번역본이 있는 글만, 최신순. 분류 이름은 labelEn, 검색은 /en/blog/search-index.json.
export default function EnglishBlogPage() {
  return (
    <Container className="flex flex-col gap-8 py-12">
      <PageHeader title={UI.en.blogTitle} description={UI.en.blogDescription} />
      <BlogBrowser posts={getAllEnglishPosts()} current={[]} locale="en" />
      <BlogActivity locale="en" />
    </Container>
  )
}
