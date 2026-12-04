import { CategoryNav } from "@/components/shared/category-nav"
import { PostCard } from "@/components/shared/post-card"
import { PostSearch, type SearchItem } from "@/components/sections/post-search"
import { getAllPosts, getCategoryTree, type Post } from "@/lib/posts"

// 블로그 목록 본문: 왼쪽 분류 트리 + 오른쪽 검색바·글 카드. /blog(전체)와 /blog/category/...가 함께 씁니다.
// current는 지금 분류 경로([]면 전체), posts는 그 분류의 글(최신순)입니다.
export function BlogBrowser({ posts, current }: { posts: Post[]; current: string[] }) {
  const items: SearchItem[] = posts.map((post) => {
    const tags = post.tags.flatMap((tag) => [tag.label, tag.slug]).map((value) => value.toLowerCase())
    return {
      slug: post.slug,
      text: [post.title, post.summary, ...post.category.labels, ...tags, post.searchText]
        .join(" ")
        .normalize("NFC")
        .toLowerCase(),
      tags,
      card: <PostCard post={post} />,
    }
  })

  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
      <CategoryNav tree={getCategoryTree()} total={getAllPosts().length} current={current} />
      <PostSearch items={items} />
    </div>
  )
}
