import { CategoryNav } from "@/components/shared/category-nav"
import { PostCard } from "@/components/shared/post-card"
import { PostSearch } from "@/components/sections/post-search"
import { withBasePath } from "@/lib/base-path"
import { getAllPosts, getCategoryTree, type Post } from "@/lib/posts"

// 블로그 목록 본문: 왼쪽 분류 트리 + 오른쪽 검색바·글 카드. /blog(전체)와 /blog/category/...가 함께 씁니다.
// current는 지금 분류 경로([]면 전체), posts는 그 분류의 글(최신순)입니다.
// 카드는 서버에서 그려 넘기고(썸네일 basePath가 서버에서만 정확), 검색할 본문은 페이지에 넣지 않고
// 검색 인덱스 파일(/blog/search-index.json)에서 불러옵니다 (v1.2.1). 주소의 basePath도 서버에서 붙여 넘깁니다.
export function BlogBrowser({ posts, current }: { posts: Post[]; current: string[] }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
      <CategoryNav tree={getCategoryTree()} total={getAllPosts().length} current={current} />
      <PostSearch
        items={posts.map((post) => ({ slug: post.slug, card: <PostCard post={post} /> }))}
        indexUrl={withBasePath("/blog/search-index.json")}
      />
    </div>
  )
}
