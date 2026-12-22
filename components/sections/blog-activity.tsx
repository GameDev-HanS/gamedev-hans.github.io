import { ActivityGraph } from "@/components/shared/activity-graph"
import { getActivity } from "@/lib/activity"
import { todayInSeoul } from "@/lib/date"
import type { Locale } from "@/lib/i18n"

// 블로그 목록 맨 아래의 활동 잔디. 기록을 읽을 수 없으면 아무것도 그리지 않습니다.
export function BlogActivity({ locale = "ko" }: { locale?: Locale }) {
  const counts = getActivity()
  if (Object.keys(counts).length === 0) return null
  return (
    // 왼쪽 분류 칸(13rem) + 간격(2rem)만큼 밀어 글 카드와 줄을 맞춤
    <div className="mt-8 lg:pl-60">
      <ActivityGraph counts={counts} buildDate={todayInSeoul()} locale={locale} />
    </div>
  )
}
