import { Stagger, StaggerItem } from "@/components/shared/motion/stagger"
import { Section } from "@/components/shared/section"
import { PostCard } from "@/components/shared/post-card"
import { UI, type Locale } from "@/lib/i18n"
import type { Post } from "@/lib/posts"

// 홈의 최근 글 (최대 3개). 히어로 다음에 차례로 나타납니다. 전체 글은 상단 메뉴의 블로그에서 봅니다.
// locale "en"이면 영어판 글(번역본이 있는 글)을 받습니다.
export function RecentPosts({ posts, locale = "ko" }: { posts: Post[]; locale?: Locale }) {
  if (posts.length === 0) return null
  const t = UI[locale]

  return (
    <Section title={t.recentPosts}>
      <Stagger as="ul" delay={0.5} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <StaggerItem as="li" key={post.slug}>
            <PostCard post={post} headingAs="h3" locale={locale} />
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  )
}
