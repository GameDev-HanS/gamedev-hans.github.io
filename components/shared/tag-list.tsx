import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { UI, type Locale } from "@/lib/i18n"
import type { Tag } from "@/lib/posts"

const tagHref = (slug: string) => `/blog/tags/${slug}`

// 글 하나의 태그 칩 (#표시 이름). linked면 칩을 누르면 태그별 글 목록으로 갑니다.
// 글 카드는 카드 전체가 글 상세 링크라 링크 안 링크가 되지 않도록 linked 없이 표시만 합니다.
// 영어판(locale "en")은 태그 페이지가 없어 linked 없이 쓰고, 목록 이름만 영어로 읽힙니다.
export function TagList({ tags, linked = false, locale = "ko" }: { tags: Tag[]; linked?: boolean; locale?: Locale }) {
  return (
    <ul className="flex flex-wrap gap-1.5 font-mono" aria-label={UI[locale].tags}>
      {tags.map((tag) => (
        <li key={tag.slug}>
          {linked ? (
            <Badge
              variant="outline"
              // 누르기 쉽게 높이를 28px 이상으로 (Badge 기본 h-5는 min-height가 덮어씀)
              className="min-h-7 accent-hover press"
              render={<Link href={tagHref(tag.slug)} />}
            >
              #{tag.label}
            </Badge>
          ) : (
            <Badge variant="outline">#{tag.label}</Badge>
          )}
        </li>
      ))}
    </ul>
  )
}
