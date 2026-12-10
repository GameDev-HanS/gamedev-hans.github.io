import { getSearchIndex } from "@/lib/posts"

// 영어판 블로그 검색 인덱스: 빌드 때 out/en/blog/search-index.json 파일 하나로 만듭니다.
// 한국어 /blog/search-index.json과 같은 형식이고, 번역본이 있는 글의 영어 제목·요약·분류·본문으로 만듭니다.
// 정적 내보내기에서는 force-static이어야 빌드 시 파일로 생성됩니다 (node_modules/next/dist/docs/01-app/02-guides/static-exports.md).
export const dynamic = "force-static"

export function GET() {
  return Response.json(getSearchIndex("en"))
}
