import { getSearchIndex } from "@/lib/posts"

// 블로그 검색 인덱스: 빌드 때 out/blog/search-index.json 파일 하나로 만듭니다 (v1.2.1).
// 글 본문 평문을 페이지 HTML에 넣지 않고 여기로 빼서, 목록·분류 페이지는 가볍게 두고
// 검색바를 처음 쓸 때만 이 파일을 한 번 불러옵니다 (components/sections/post-search.tsx).
// 정적 내보내기에서는 force-static이어야 빌드 시 파일로 생성됩니다 (node_modules/next/dist/docs/01-app/02-guides/static-exports.md).
export const dynamic = "force-static"

export function GET() {
  return Response.json(getSearchIndex())
}
