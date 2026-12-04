import { UI, type Locale } from "@/lib/i18n"
import type { Post } from "@/lib/posts"
import { cn } from "@/lib/utils"

const box = "flex flex-col gap-3 border bg-card/40 p-5"
const boxTitle = "font-mono text-xs tracking-wider text-muted-foreground uppercase"

// 글 상세의 '히스토리 → 목차' 블록 (v1.2.0). 모든 글을 히스토리 / 목차 / 내용 순서로 정돈해 보여 줍니다.
// - 히스토리: frontmatter history(글 수정 이력). 영어판은 번역본에 영어 history를 적었을 때만 보이고, 이력이 없으면 블록을 숨깁니다
// - 목차: 본문 ##·### 제목에서 빌드 시 만든 목록. 누르면 그 제목으로 이동하고, 제목이 없으면 블록을 숨깁니다
export function PostOutline({ post, locale = "ko" }: { post: Post; locale?: Locale }) {
  const t = UI[locale]
  const showHistory = post.history.length > 0
  if (!showHistory && post.toc.length === 0) return null

  return (
    <div className="flex flex-col gap-4">
      {showHistory && (
        <section aria-labelledby="post-history" className={box}>
          <h2 id="post-history" className={boxTitle}>
            {t.history}
          </h2>
          <ol className="flex flex-col gap-1.5 text-sm">
            {/* 최근 이력이 위로 오도록 거꾸로 */}
            {[...post.history].reverse().map((item, index) => (
              <li key={`${item.date}-${index}`} className="flex gap-4">
                <time dateTime={item.date} className="shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                  {item.date}
                </time>
                <span>{item.note}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {post.toc.length > 0 && (
        <nav aria-labelledby="post-toc" className={box}>
          <h2 id="post-toc" className={boxTitle}>
            {t.toc}
          </h2>
          <ol className="flex flex-col gap-1.5 text-sm">
            {post.toc.map((item) => (
              <li key={item.id} className={cn(item.depth === 3 && "pl-4 text-[0.8125rem]")}>
                <a href={`#${item.id}`} className="link-hover text-muted-foreground hover:text-foreground">
                  {item.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </div>
  )
}
