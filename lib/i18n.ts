// 언어(한국어 기본 + 영어) 화면 문구 사전 (v1.1.0). 한국어 페이지는 지금 주소 그대로, 영어 페이지는 /en 아래에 있습니다.
// 문구가 수십 개뿐이고 라우팅도 /en 폴더로 직접 나누므로 i18n 라이브러리 없이 객체 하나로 둡니다.
// 클라이언트 컴포넌트(헤더 언어 전환·메뉴)에서도 import하므로 서버 전용 코드(fs 등)는 넣지 않습니다.
import { siteConfig } from "@/config/site"

export const LOCALES = ["ko", "en"] as const
export type Locale = (typeof LOCALES)[number]

/** 영어 페이지 주소 앞부분 */
export const EN_PREFIX = "/en"

/** 언어에 맞는 사이트 안 주소. ko는 그대로, en은 앞에 /en을 붙입니다 ("/" → "/en"). */
export function localePath(locale: Locale, href: string): string {
  if (locale === "ko") return href
  return href === "/" ? EN_PREFIX : `${EN_PREFIX}${href}`
}

/** 주소가 영어 페이지(/en, /en/...)인지 */
export function isEnglishPath(pathname: string): boolean {
  return pathname === EN_PREFIX || pathname.startsWith(`${EN_PREFIX}/`)
}

export const UI = {
  ko: {
    siteDescription: siteConfig.description,
    interests: "관심 분야",
    studying: "지금 공부 중",
    skillStack: "기술 스택",
    skillCategory: { language: "언어", engine: "게임 엔진", os: "운영체제", ide: "IDE", etc: "기타" },
    careerTitle: "경력·학력",
    timelineType: { work: "경력", education: "교육", certificate: "자격증" },
    certificates: "자격증",
    recentPosts: "최근 글",
    noPosts: "아직 글이 없습니다.",
    video: "영상",
    english: "EN",
    englishLabel: "영어판 있음",
    tags: "태그",
    prevNextNav: "이전·다음 글",
    prevPost: "이전 글",
    nextPost: "다음 글",
    backToList: "목록으로",
    blogTitle: "블로그",
    blogDescription: "게임 개발 공부와 개발 과정, 일상 기록",
    // 글 분류·검색·히스토리·목차 (v1.2.0)
    category: "분류",
    categoryNav: "분류 선택",
    allCategories: "전체",
    searchLabel: "글 검색",
    searchPlaceholder: "제목·내용·#태그 검색",
    clearSearch: "검색어 지우기",
    searchResults: (n: number) => `검색 결과 ${n}개`,
    noSearchResults: "검색 결과가 없습니다.",
    searchLoading: "검색 준비 중…",
    searchError: "검색 데이터를 불러오지 못했습니다. 다시 입력해 보세요.",
    // 글 목록 페이지 번호 (v1.2.4)
    pagination: {
      nav: "글 목록 페이지",
      prev: "이전 페이지",
      next: "다음 페이지",
      page: (n: number) => `${n}페이지`,
    },
    history: "히스토리",
    toc: "목차",
    updated: (date: string) => `수정 ${date}`,
    // 글 본문 이미지 크게 보기 (v1.2.2)
    imageZoom: {
      title: "이미지",
      open: (alt: string) => (alt ? `${alt} — 크게 보기` : "이미지 크게 보기"),
      close: "닫기",
    },
    // 블로그 활동 잔디
    activity: {
      title: "블로그 활동",
      summary: (days: number) => `최근 6개월 · ${days}일 활동`,
      day: (date: string, count: number) => (count ? `${date} · 활동 ${count}회` : `${date} · 활동 없음`),
      month: (month: number) => `${month}월`,
      weekdays: ["", "월", "", "수", "", "금", ""],
      less: "적음",
      more: "많음",
    },
    // 플레이 게임 페이지 (v1.1.2)
    games: {
      title: "플레이 게임",
      description: "지금까지 플레이한 게임 기록",
      metaTitle: "게임",
      yearTitle: (year: number) => `${year} 플레이 게임`,
      yearDescription: (year: number) => `${year}년에 플레이한 게임 기록`,
      status: { playing: "플레이 중", cleared: "클리어", dropped: "중단", wishlist: "하고 싶은 게임" },
      noStatus: "플레이한 게임",
      empty: "아직 기록한 게임이 없습니다",
      trailerNotice:
        "PV 표시가 있는 게임을 누르면 공식 PV(YouTube)가 팝업으로 재생됩니다. 누르기 전에는 YouTube에 연결하지 않습니다.",
      coverCopyright: "표지 이미지 저작권은 각 게임사에 있습니다.",
      all: "전체",
      viewNav: "보기 선택",
      platforms: "플랫폼",
      playtime: (hours: number) => `${hours}시간`,
      rating: (value: number) => `5점 만점에 ${value}점`,
      watchTrailer: (title: string) => `${title} PV 보기`,
      close: "닫기",
      watchOnYoutube: "YouTube에서 보기",
      // 플랫폼 이름 바꾸기 (데이터는 한국어로 적음). 없는 이름은 그대로
      platformName: {} as Record<string, string>,
    },
  },
  en: {
    siteDescription: "Notes on game development and my everyday life",
    interests: "Interests",
    studying: "Currently studying",
    skillStack: "Tech Stack",
    skillCategory: { language: "Languages", engine: "Game Engines", os: "OS", ide: "IDEs", etc: "Other" },
    careerTitle: "Experience & Education",
    timelineType: { work: "Work", education: "Education", certificate: "Certificate" },
    certificates: "Certificates",
    recentPosts: "Recent Posts",
    noPosts: "No posts yet.",
    video: "Video",
    english: "EN",
    englishLabel: "English available",
    tags: "Tags",
    prevNextNav: "Previous and next posts",
    prevPost: "Previous",
    nextPost: "Next",
    backToList: "Back to list",
    blogTitle: "Blog",
    blogDescription: "Game development study notes, devlogs, and everyday life (English translations)",
    category: "Category",
    categoryNav: "Categories",
    allCategories: "All",
    searchLabel: "Search posts",
    searchPlaceholder: "Search titles, content, #tags",
    clearSearch: "Clear search",
    searchResults: (n: number) => `${n} result${n === 1 ? "" : "s"}`,
    noSearchResults: "No matching posts.",
    searchLoading: "Preparing search…",
    searchError: "Couldn't load search data. Please try typing again.",
    pagination: {
      nav: "Post list pages",
      prev: "Previous page",
      next: "Next page",
      page: (n: number) => `Page ${n}`,
    },
    history: "History",
    toc: "Contents",
    updated: (date: string) => `Updated ${date}`,
    activity: {
      title: "Blog activity",
      summary: (days: number) => `Last 6 months · ${days} active day${days === 1 ? "" : "s"}`,
      day: (date: string, count: number) =>
        count ? `${date} · ${count} update${count === 1 ? "" : "s"}` : `${date} · No activity`,
      month: (month: number) =>
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1],
      weekdays: ["", "Mon", "", "Wed", "", "Fri", ""],
      less: "Less",
      more: "More",
    },
    imageZoom: {
      title: "Image",
      open: (alt: string) => (alt ? `${alt} — view larger` : "View larger image"),
      close: "Close",
    },
    games: {
      title: "Games I've Played",
      description: "A log of the games I've played so far",
      metaTitle: "Games",
      yearTitle: (year: number) => `Games I Played in ${year}`,
      yearDescription: (year: number) => `A log of the games I played in ${year}`,
      status: { playing: "Playing", cleared: "Cleared", dropped: "Dropped", wishlist: "Wishlist" },
      noStatus: "Played",
      empty: "No games logged yet",
      trailerNotice:
        "Click a game marked PV to play its official trailer (YouTube) in a pop-up. Nothing is loaded from YouTube until you click.",
      coverCopyright: "Cover images are copyright of their respective publishers.",
      all: "All",
      viewNav: "Select view",
      platforms: "Platforms",
      playtime: (hours: number) => `${hours} h`,
      rating: (value: number) => `${value} out of 5 stars`,
      watchTrailer: (title: string) => `Watch ${title} trailer`,
      close: "Close",
      watchOnYoutube: "Watch on YouTube",
      platformName: { 모바일: "Mobile" } as Record<string, string>,
    },
  },
} as const satisfies Record<Locale, unknown>
