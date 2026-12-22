/** 한국 시간 기준 오늘 날짜 ("2026-12-23") */
export function todayInSeoul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date())
}
