// 클라이언트 컴포넌트에서 import하면 빌드 단계에서 오류가 나도록 막습니다 (git 실행)
import "server-only"

import { execFileSync } from "node:child_process"

import { cache } from "react"

/**
 * 날짜("2026-12-23") → 그날 블로그 저장소 커밋 수 (블로그 활동 잔디용).
 * 글뿐 아니라 사이트 기능·디자인 작업도 셉니다. 커밋 제목 같은 내용은 읽지 않고 날짜만 씁니다.
 * 봇(Dependabot 등) 커밋과 병합 커밋은 뺍니다.
 * git이 없거나 이력이 일부만 있으면(얕은 복제) 틀린 잔디 대신 빈 값을 돌려주고, 화면에서는 숨깁니다.
 * → 배포(deploy.yml)의 build 작업은 fetch-depth: 0으로 전체 이력을 받아야 합니다.
 */
export const getActivity = cache((): Record<string, number> => {
  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  try {
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") {
      console.warn("블로그 활동: git 이력이 일부만 있어 잔디를 숨깁니다 (checkout에 fetch-depth: 0 필요)")
      return {}
    }
    const counts: Record<string, number> = {}
    for (const line of git("log", "--no-merges", "--date=short", "--format=%ad %an").split("\n")) {
      const date = line.slice(0, 10)
      if (!date || line.endsWith("[bot]")) continue
      counts[date] = (counts[date] ?? 0) + 1
    }
    return counts
  } catch {
    console.warn("블로그 활동: git을 실행할 수 없어 잔디를 숨깁니다")
    return {}
  }
})
