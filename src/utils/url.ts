import { site } from '@/config/site'

/** 把站内绝对路径拼上部署 base（根路径部署时原样返回，子路径部署时加前缀） */
export function withBase(path: string): string {
  if (!path || /^https?:\/\//i.test(path) || path.startsWith('mailto:') || path.startsWith('#')) {
    return path
  }
  const base = import.meta.env.BASE_URL || '/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  return `${normalizedBase}${path.replace(/^\//, '')}`
}

/**
 * 站内路径 → 绝对 URL（canonical / og:url 等）。
 * site.siteUrl 可能是纯域名（根路径部署），也可能已包含子路径（如 https://user.github.io/repo）；
 * 若检测到已带 base 前缀则不重复拼接。
 */
export function absoluteUrl(path = ''): string {
  const base = import.meta.env.BASE_URL || '/'
  const basePrefix = base.endsWith('/') ? base : `${base}/`
  const baseWithoutSlash = basePrefix.replace(/\/$/, '')
  const siteBase = site.siteUrl.replace(/\/+$/, '')
  const origin =
    baseWithoutSlash && siteBase.endsWith(baseWithoutSlash)
      ? siteBase.slice(0, -baseWithoutSlash.length)
      : siteBase
  return `${origin}${basePrefix}${path.replace(/^\//, '')}`
}

/** 文章详情路径（slug 做 URL 编码，解码由 vue-router 处理） */
export function postPath(slug: string): string {
  return `/posts/${encodeURIComponent(slug)}/`
}

/** 分类详情路径 */
export function categoryPath(name: string): string {
  return `/categories/${encodeURIComponent(name)}/`
}

/** 标签详情路径 */
export function tagPath(name: string): string {
  return `/tags/${encodeURIComponent(name)}/`
}

/** 列表分页路径：第 1 页回落到列表首页，第 n 页为 <base>page/<n>/ */
export function paginatedPath(basePath: string, page: number): string {
  const base = basePath.endsWith('/') ? basePath : `${basePath}/`
  return page <= 1 ? base : `${base}page/${page}/`
}

/** 文章列表每页条数（来自 site.json） */
export function pageSize(): number {
  const size = Number(site.pageSize)
  return Number.isFinite(size) && size >= 1 ? Math.floor(size) : 5
}
