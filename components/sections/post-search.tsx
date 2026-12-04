"use client"

import { useMemo, useState, type ReactNode } from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { Reveal } from "@/components/shared/motion/reveal"
import { Input } from "@/components/ui/input"
import { STAGGER } from "@/lib/motion"
import { UI } from "@/lib/i18n"

/** 검색 대상 글 하나. card는 서버에서 그린 PostCard (썸네일 basePath가 서버에서만 정확해서 클라이언트는 거르기만 함) */
export type SearchItem = {
  slug: string
  /** 제목·요약·분류·태그·본문을 소문자로 이은 문자열 */
  text: string
  /** 태그 표시 이름·slug (소문자). "#단어" 검색은 여기서만 찾음 */
  tags: string[]
  card: ReactNode
}

const COLUMNS = 3

const normalize = (value: string) => value.normalize("NFC").toLowerCase()

/** 공백으로 나눈 단어가 모두 들어 있으면 일치. "#셰이더"처럼 #으로 시작하면 태그 이름의 일부와 비교 */
function matches(item: SearchItem, terms: string[]): boolean {
  return terms.every((term) =>
    term.startsWith("#") && term.length > 1
      ? item.tags.some((tag) => tag.includes(term.slice(1)))
      : item.text.includes(term)
  )
}

// 블로그 목록 검색바 + 글 카드 그리드. 지금 보고 있는 보기(전체·분류)의 글 안에서 찾습니다.
// 검색어가 없으면 모든 글을 그대로 보여 주고, Esc나 지우기 버튼으로 검색어를 비웁니다.
export function PostSearch({ items }: { items: SearchItem[] }) {
  const t = UI.ko
  const [query, setQuery] = useState("")
  const terms = useMemo(() => normalize(query).split(/\s+/).filter(Boolean), [query])
  const shown = terms.length > 0 ? items.filter((item) => matches(item, terms)) : items

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("")
            }}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
            // 브라우저 기본 지우기(×) 버튼은 숨기고 아래 버튼으로 통일
            className="h-10 pr-10 pl-9 text-sm md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.clearSearch}
              className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <XIcon aria-hidden className="size-4" />
            </button>
          )}
        </div>
        {/* 결과 개수는 화면 낭독기에도 바뀔 때마다 읽어 줍니다 */}
        <p aria-live="polite" className="font-mono text-xs text-muted-foreground">
          {terms.length > 0 && t.searchResults(shown.length)}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {terms.length > 0 ? t.noSearchResults : t.noPosts}
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((item, index) => (
            <Reveal as="li" key={item.slug} delay={(index % COLUMNS) * STAGGER}>
              {item.card}
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  )
}
