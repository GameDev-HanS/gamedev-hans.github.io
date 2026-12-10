import Link from "next/link"
import { ChevronDownIcon } from "lucide-react"

import { UI, localePath, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type CategoryCount = { slug: string; label: string; count: number }
export type CategoryTreeItem = CategoryCount & { children: CategoryCount[] }

// locale "en"이면 /en/blog, /en/blog/category/... 로 연결 (영어판도 같은 구성)
const categoryHref = (path: string[], locale: Locale) =>
  localePath(locale, path.length === 0 ? "/blog" : `/blog/category/${path.join("/")}`)

// 블로그 분류 트리: 전체 → 상위 분류 → 하위 분류. current는 지금 보고 있는 분류 경로([]면 전체)이고,
// 그 항목은 포인트 색 글자·왼쪽 선으로 강조합니다. 글이 없는 분류도 구조가 보이도록 0으로 표시합니다.
// 데스크톱(lg 이상)은 왼쪽 사이드바, 모바일은 목록 위에 접힌 상태(<details>)로 보여 줍니다.
export function CategoryNav({
  tree,
  total,
  current,
  locale = "ko",
}: {
  tree: CategoryTreeItem[]
  total: number
  current: string[]
  locale?: Locale
}) {
  const t = UI[locale]
  const currentKey = current.join("/")
  const currentLabel = (() => {
    const top = tree.find((item) => item.slug === current[0])
    if (!top) return t.allCategories
    const child = top.children.find((item) => item.slug === current[1])
    return child ? `${top.label} › ${child.label}` : top.label
  })()

  const link = (path: string[], label: string, count: number, depth: 1 | 2) => {
    const active = path.join("/") === currentKey
    return (
      <Link
        href={categoryHref(path, locale)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center justify-between gap-2 border-l-2 py-1.5 pr-2 transition-colors",
          // 전체·상위 분류는 같은 들여쓰기, 하위 분류만 한 단계 안쪽
          depth === 2 ? "pl-7 text-[0.8125rem]" : "pl-3 font-medium",
          active
            ? "border-primary text-primary"
            : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
        )}
      >
        <span>{label}</span>
        <span className="font-mono text-xs opacity-70">{count}</span>
      </Link>
    )
  }

  const list = (
    <ul className="flex flex-col gap-0.5 text-sm">
      <li>{link([], t.allCategories, total, 1)}</li>
      {tree.map((top) => (
        <li key={top.slug}>
          {link([top.slug], top.label, top.count, 1)}
          {top.children.length > 0 && (
            <ul className="flex flex-col gap-0.5">
              {top.children.map((child) => (
                <li key={child.slug}>{link([top.slug, child.slug], child.label, child.count, 2)}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )

  return (
    <>
      {/* 데스크톱: 스크롤해도 따라오는 사이드바 (헤더 높이만큼 띄움) */}
      <nav aria-label={t.categoryNav} className="sticky top-20 hidden lg:block">
        <p className="mb-2 pl-3 font-mono text-xs tracking-wider text-muted-foreground uppercase">{t.category}</p>
        {list}
      </nav>
      {/* 모바일: 지금 분류를 보여 주는 접힌 메뉴. 데스크톱 메뉴와는 display로 하나만 보여서 화면 낭독기도 한 번만 읽음 */}
      <details className="group border lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
          <span>
            <span className="text-muted-foreground">{t.category}: </span>
            {currentLabel}
          </span>
          <ChevronDownIcon aria-hidden className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <nav aria-label={t.categoryNav} className="border-t py-2">
          {list}
        </nav>
      </details>
    </>
  )
}
