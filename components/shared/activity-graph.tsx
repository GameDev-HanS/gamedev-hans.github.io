"use client"

import { useSyncExternalStore } from "react"

import { todayInSeoul } from "@/lib/date"
import { UI, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const WEEKS = 26
const DAY_MS = 24 * 60 * 60 * 1000

// 활동 횟수 → 색 단계 (0 없음 ~ 4 많음)
const LEVEL_CLASSES = ["bg-muted", "bg-primary/30", "bg-primary/55", "bg-primary/80", "bg-primary"]

function getLevel(count: number): number {
  if (count === 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  return count <= 6 ? 3 : 4
}

// 날짜는 시간대에 따라 하루씩 밀리지 않게 모두 UTC 자정으로 계산합니다
const parse = (date: string) => Date.parse(`${date}T00:00:00Z`)
const format = (time: number) => new Date(time).toISOString().slice(0, 10)

const noSubscribe = () => () => {}

// GitHub 잔디 모양의 최근 6개월 활동 기록 (열 = 한 주, 일요일 시작). 날짜와 횟수만 보여 주고 무엇을 했는지는 적지 않습니다.
// 글 카드와 같은 폭을 채웁니다. 넓은 화면에서는 세로로 너무 길어지지 않게 칸을 가로로 조금 넓게(4:3) 그립니다.
// 정적 사이트라 마지막 배포 뒤에도 오늘까지 보이도록, 오늘 날짜는 브라우저에서 다시 구합니다 (첫 렌더는 빌드 날짜).
export function ActivityGraph({
  counts,
  buildDate,
  locale = "ko",
}: {
  counts: Record<string, number>
  buildDate: string
  locale?: Locale
}) {
  const t = UI[locale].activity
  const today = parse(useSyncExternalStore(noSubscribe, todayInSeoul, () => buildDate))
  const firstDay = today - (new Date(today).getUTCDay() + (WEEKS - 1) * 7) * DAY_MS

  const weeks = Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const time = firstDay + (week * 7 + day) * DAY_MS
      const date = format(time)
      return { date, count: counts[date] ?? 0, future: time > today }
    }),
  )
  const activeDays = weeks.flat().filter((day) => !day.future && day.count > 0).length

  return (
    <section aria-labelledby="blog-activity-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="blog-activity-title" className="font-heading text-sm font-semibold">
          {t.title}
        </h2>
        <p className="text-xs text-muted-foreground">{t.summary(activeDays)}</p>
      </div>
      {/* 칸 하나하나는 화면 낭독기에 너무 길어, 위 요약 문장으로 대신합니다 */}
      <div aria-hidden className="flex gap-2 font-mono text-[10px] leading-none text-muted-foreground">
        <div className="grid shrink-0 grid-rows-7 gap-0.5 pt-4 sm:gap-1">
          {t.weekdays.map((name, day) => (
            <span key={day} className="flex items-center">
              {name}
            </span>
          ))}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[repeat(26,minmax(0,1fr))] gap-0.5 sm:gap-1">
          {weeks.map((week) => {
            // 1일이 들어 있는 주 위에 달 이름을 적음
            const monthStart = week.find((day) => day.date.endsWith("-01"))
            return (
              <div key={week[0].date} className="flex min-w-0 flex-col gap-0.5 sm:gap-1">
                <span className="h-3 whitespace-nowrap">
                  {monthStart && !monthStart.future && t.month(Number(monthStart.date.slice(5, 7)))}
                </span>
                {week.map((day) => (
                  <span
                    key={day.date}
                    title={day.future ? undefined : t.day(day.date, day.count)}
                    className={cn("aspect-square rounded-[2px] sm:aspect-[4/3]", day.future ? "invisible" : LEVEL_CLASSES[getLevel(day.count)])}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>
      <div aria-hidden className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
        <span className="mr-1">{t.less}</span>
        {LEVEL_CLASSES.map((color) => (
          <span key={color} className={cn("size-2.5 rounded-[2px]", color)} />
        ))}
        <span className="ml-1">{t.more}</span>
      </div>
    </section>
  )
}
