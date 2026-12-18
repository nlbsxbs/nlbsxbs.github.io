// 构建后处理：
// 1. 把 SSG 产出的 404 页复制为 dist/404.html，供 GitHub Pages 作为未知路径兜底
// 2. 基于 posts-meta.json 与 site.json 生成 dist/sitemap.xml 与 dist/rss.xml（URL 基于 siteUrl + VITE_BASE）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const nested = path.join(dist, '404', 'index.html')
const target = path.join(dist, '404.html')

if (!fs.existsSync(nested)) {
  console.error('[postbuild] 未找到 dist/404/index.html，请确认 ssgOptions.includedRoutes 包含 /404')
  process.exit(1)
}
fs.copyFileSync(nested, target)
console.log('[postbuild] dist/404/index.html -> dist/404.html')

// ---------- 站点 URL ----------
const site = JSON.parse(fs.readFileSync(path.join(root, 'src/config/site.json'), 'utf8'))
const meta = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/posts-meta.json'), 'utf8'))

function normalizeBase(value) {
  let base = String(value || '/')
  if (!base.startsWith('/')) base = `/${base}`
  if (!base.endsWith('/')) base = `${base}/`
  return base
}

const base = normalizeBase(process.env.VITE_BASE || '/')
const siteUrl = String(site.siteUrl || '').replace(/\/+$/, '')
const baseWithoutSlash = base === '/' ? '' : base.replace(/\/$/, '')
const rootUrl = baseWithoutSlash && siteUrl.endsWith(baseWithoutSlash)
  ? siteUrl
  : `${siteUrl}${baseWithoutSlash}`
const absUrl = (p = '') => `${rootUrl}/${String(p).replace(/^\//, '')}`

const pageSize = Number(site.pageSize) >= 1 ? Math.floor(Number(site.pageSize)) : 5
const posts = Array.isArray(meta.posts) ? meta.posts : []
const latestDate = posts.reduce((latest, p) => (p.updated > latest ? p.updated : latest), '') || new Date().toISOString().slice(0, 10)

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function rfc822(ymd) {
  const date = new Date(`${ymd}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? new Date().toUTCString() : date.toUTCString()
}

// ---------- sitemap.xml ----------
/** @type {{ loc: string, lastmod: string, changefreq: string, priority: string }[]} */
const urlEntries = []
const addUrl = (p, lastmod, changefreq, priority) => {
  urlEntries.push({ loc: absUrl(p), lastmod: lastmod || latestDate, changefreq, priority })
}

addUrl('/', latestDate, 'daily', '1.0')
addUrl('/archives/', latestDate, 'weekly', '0.6')
addUrl('/categories/', latestDate, 'weekly', '0.6')
addUrl('/tags/', latestDate, 'weekly', '0.6')
addUrl('/about/', latestDate, 'monthly', '0.5')

for (const post of posts) {
  addUrl(`/posts/${encodeURIComponent(post.slug)}/`, post.updated || post.date, 'monthly', '0.8')
}

const homePages = Math.ceil(posts.length / pageSize)
for (let page = 2; page <= homePages; page += 1) {
  addUrl(`/page/${page}/`, latestDate, 'daily', '0.4')
}

for (const [prefix, items] of [
  ['categories', Array.isArray(meta.categories) ? meta.categories : []],
  ['tags', Array.isArray(meta.tags) ? meta.tags : []],
]) {
  for (const item of items) {
    if (!item || typeof item.name !== 'string' || !item.name) continue
    const basePath = `/${prefix}/${encodeURIComponent(item.name)}/`
    const totalPages = Math.max(1, Math.ceil((Number(item.count) || 0) / pageSize))
    addUrl(basePath, latestDate, 'weekly', '0.5')
    for (let page = 2; page <= totalPages; page += 1) {
      addUrl(`${basePath}page/${page}/`, latestDate, 'weekly', '0.3')
    }
  }
}

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urlEntries.map(
    (entry) =>
      `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${escapeXml(entry.lastmod)}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`,
  ),
  '</urlset>',
  '',
].join('\n')

fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemapXml)

// ---------- rss.xml ----------
const siteLink = absUrl('/')
const feedLink = absUrl('/rss.xml')
const rssItems = posts.map((post) => {
  const link = absUrl(`/posts/${encodeURIComponent(post.slug)}/`)
  const categories = [...(post.categories || []), ...(post.tags || [])]
    .map((name) => `      <category>${escapeXml(name)}</category>`)
    .join('\n')
  return [
    '    <item>',
    `      <title>${escapeXml(post.title)}</title>`,
    `      <link>${escapeXml(link)}</link>`,
    `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
    `      <pubDate>${rfc822(post.date)}</pubDate>`,
    `      <description>${escapeXml(post.description || post.excerpt || '')}</description>`,
    categories,
    '    </item>',
  ]
    .filter(Boolean)
    .join('\n')
})

const rssXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '  <channel>',
  `    <title>${escapeXml(site.title || site.name)}</title>`,
  `    <link>${escapeXml(siteLink)}</link>`,
  `    <atom:link href="${escapeXml(feedLink)}" rel="self" type="application/rss+xml"/>`,
  `    <description>${escapeXml(site.description || site.title || site.name)}</description>`,
  '    <language>zh-CN</language>',
  `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
  ...rssItems,
  '  </channel>',
  '</rss>',
  '',
].join('\n')

fs.writeFileSync(path.join(dist, 'rss.xml'), rssXml)

console.log(
  `[postbuild] dist/sitemap.xml (${urlEntries.length} urls) + dist/rss.xml (${rssItems.length} items) [${rootUrl}/]`,
)
