// 唯一的数据入口：只读构建期生成的轻量元数据索引。
// 禁止在此文件同步 import 任何 md 正文（正文按 slug 懒加载，见阶段 2 的 markdown.ts）。
import meta from '@/generated/posts-meta.json'

export interface PostMeta {
  slug: string
  title: string
  date: string
  updated: string
  categories: string[]
  tags: string[]
  description: string
  excerpt: string
  cover: string
  wordCount: number
  readingTime: number
}

export interface CountItem {
  name: string
  count: number
}

export interface ArchiveItem {
  key: string
  year: number
  month: number
  label: string
  count: number
}

export interface SiteStats {
  posts: number
  categories: number
  tags: number
}

const data = meta as {
  stats: SiteStats
  categories: CountItem[]
  tags: CountItem[]
  archives: ArchiveItem[]
  posts: PostMeta[]
}

export const posts: PostMeta[] = data.posts
export const stats: SiteStats = data.stats
export const categories: CountItem[] = data.categories
export const tags: CountItem[] = data.tags
export const archives: ArchiveItem[] = data.archives

export function findPostBySlug(slug: string): PostMeta | undefined {
  return posts.find((p) => p.slug === slug)
}

export function getPostsByCategory(name: string): PostMeta[] {
  return posts.filter((post) => post.categories.includes(name))
}

export function getPostsByTag(name: string): PostMeta[] {
  return posts.filter((post) => post.tags.includes(name))
}

/** 相关文章：同标签每个 +2 分、同分类 +1 分，得分 > 0 才入选；取分数最高的 3 篇（同分按日期新的优先） */
export function getRelatedPosts(current: PostMeta, limit = 3): PostMeta[] {
  const scored = posts
    .filter((post) => post.slug !== current.slug)
    .map((post) => {
      const sharedTags = post.tags.filter((tag) => current.tags.includes(tag)).length
      const sharedCategories = post.categories.filter((category) => current.categories.includes(category)).length
      return { post, score: sharedTags * 2 + sharedCategories }
    })
    .filter((item) => item.score > 0)
  // posts 已按日期倒序，稳定排序保留同分时日期新的在前
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((item) => item.post)
}

/**
 * 上一篇 / 下一篇（以日期倒序的 posts 为准）：
 * 上一篇 = 更早发布的一篇（索引更大），下一篇 = 更晚发布的一篇（索引更小）
 */
export function getPostNeighbors(slug: string): { previous?: PostMeta; next?: PostMeta } {
  const index = posts.findIndex((post) => post.slug === slug)
  if (index === -1) return {}
  return {
    previous: posts[index + 1],
    next: posts[index - 1],
  }
}
