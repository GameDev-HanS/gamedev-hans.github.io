"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { UI, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const linkClass = cn(buttonVariants({ variant: "outline", size: "icon" }), "accent-hover font-mono")

// 목록 아래 페이지 번호: 이전 · 1 2 3 · 다음. 주소의 ?page=로 이동하고, 1페이지는 ?page= 없이 원래 주소를 씁니다.
// 한 페이지뿐이면 아무것도 보여 주지 않습니다. 첫·마지막 페이지에서는 이전·다음을 누를 수 없게 흐리게 둡니다.
export function Pagination({
  page,
  pageCount,
  onNavigate,
  locale = "ko",
}: {
  page: number
  pageCount: number
  /** 페이지를 옮길 때 (새 탭으로 열 때는 불리지 않음) */
  onNavigate?: () => void
  locale?: Locale
}) {
  const pathname = usePathname()
  if (pageCount <= 1) return null

  const t = UI[locale].pagination
  const hrefOf = (target: number) => (target === 1 ? pathname : `${pathname}?page=${target}`)

  const arrow = (target: number, label: string, icon: ReactNode) =>
    target < 1 || target > pageCount ? (
      <span aria-hidden className={cn(linkClass, "pointer-events-none opacity-50")}>
        {icon}
      </span>
    ) : (
      <Link href={hrefOf(target)} scroll={false} onNavigate={onNavigate} aria-label={label} className={linkClass}>
        {icon}
      </Link>
    )

  return (
    <nav aria-label={t.nav}>
      <ul className="flex flex-wrap justify-center gap-1">
        <li>{arrow(page - 1, t.prev, <ChevronLeftIcon aria-hidden />)}</li>
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((number) => (
          <li key={number}>
            <Link
              href={hrefOf(number)}
              scroll={false}
              onNavigate={onNavigate}
              aria-label={t.page(number)}
              aria-current={number === page ? "page" : undefined}
              className={cn(linkClass, number === page && "border-primary text-primary dark:border-primary")}
            >
              {number}
            </Link>
          </li>
        ))}
        <li>{arrow(page + 1, t.next, <ChevronRightIcon aria-hidden />)}</li>
      </ul>
    </nav>
  )
}
