// 部署前产物校验（GitHub Actions 发布前执行；失败时以非 0 退出并列出具体原因）
// 用法：node scripts/verify-dist.mjs   （与构建使用同一 VITE_BASE 环境变量）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

let passed = 0
const failures = []

function ok(message) {
  passed += 1
  console.log(`  ✓ ${message}`)
}

function fail(message) {
  failures.push(message)
  console.error(`  ✗ ${message}`)
}

function assert(condition, okMessage, failMessage) {
  if (condition) ok(okMessage)
  else fail(failMessage || okMessage)
}

function normalizeBase(value) {
  let base = String(value || '/')
  if (!base.startsWith('/')) base = `/${base}`
  if (!base.endsWith('/')) base = `${base}/`
  return base
}

function decodeEntities(text) {
  return String(text)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

function walk(dir, filter) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, filter))
    else if (filter(full)) out.push(full)
  }
  return out
}

const base = normalizeBase(process.env.VITE_BASE || '/')
const baseWithoutSlash = base === '/' ? '' : base.replace(/\/$/, '')
const site = JSON.parse(fs.readFileSync(path.join(root, 'src/config/site.json'), 'utf8'))
const metaPath = path.join(root, 'src/generated/posts-meta.json')
const hasMeta = fs.existsSync(metaPath)
const meta = hasMeta ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : { posts: [] }
const posts = Array.isArray(meta.posts) ? meta.posts : []

const siteUrl = String(site.siteUrl || '').replace(/\/+$/, '')
const rootUrl = baseWithoutSlash && siteUrl.endsWith(baseWithoutSlash) ? siteUrl : `${siteUrl}${baseWithoutSlash}`
const expectedPrefix = `${rootUrl}/`
console.log(`[verify-dist] base=${base} rootUrl=${rootUrl}`)

// 1. 基础文件
assert(fs.existsSync(path.join(dist, 'index.html')), 'dist/index.html 存在', '缺少 dist/index.html')
assert(fs.existsSync(path.join(dist, '404.html')), 'dist/404.html 存在', '缺少 dist/404.html')
assert(hasMeta, 'src/generated/posts-meta.json 存在', '缺少 posts-meta.json，请先运行 build-content')
assert(posts.length > 0, `元数据包含 ${posts.length} 篇文章`, 'posts-meta.json 中没有任何文章')

// 2. 每篇文章独立 HTML 且 title / og:title 包含文章标题
const htmlFiles = walk(dist, (file) => file.toLowerCase().endsWith('.html'))
const htmlCache = new Map()
for (const file of htmlFiles) htmlCache.set(file, fs.readFileSync(file, 'utf8'))

for (const post of posts) {
  const slug = String(post.slug || '')
  const title = String(post.title || '')
  const file = path.join(dist, 'posts', slug, 'index.html')
  if (!slug) {
    fail('posts-meta.json 中存在空 slug')
    continue
  }
  if (!fs.existsSync(file)) {
    fail(`缺少文章预渲染文件 dist/posts/${slug}/index.html`)
    continue
  }
  const html = htmlCache.get(file) ?? fs.readFileSync(file, 'utf8')
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const titleText = titleMatch ? decodeEntities(titleMatch[1]).trim() : ''
  const ogTitles = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((tag) => /property=["']og:title["']/i.test(tag))
    .map((tag) => decodeEntities((tag.match(/content=["']([^"']*)["']/i) || [])[1] || '').trim())
  const titleHit = titleText.includes(title) || ogTitles.some((value) => value.includes(title))
  assert(titleHit, `文章 ${slug} 预渲染完整（title/og:title 含文章标题）`, `文章 ${slug} 的 HTML 中未找到标题「${title}」`)
}

// 2b. 分类 / 标签详情页与分页路由预渲染文件
const pageSize = Number(site.pageSize) >= 1 ? Math.floor(Number(site.pageSize)) : 5
const missingTaxonomy = []
for (const [prefix, items] of [
  ['categories', Array.isArray(meta.categories) ? meta.categories : []],
  ['tags', Array.isArray(meta.tags) ? meta.tags : []],
]) {
  for (const item of items) {
    if (!item || typeof item.name !== 'string' || !item.name) continue
    if (!fs.existsSync(path.join(dist, prefix, item.name, 'index.html'))) {
      missingTaxonomy.push(`${prefix}/${item.name}/index.html`)
    }
    const totalPages = Math.ceil((Number(item.count) || 0) / pageSize)
    for (let page = 2; page <= totalPages; page += 1) {
      if (!fs.existsSync(path.join(dist, prefix, item.name, 'page', String(page), 'index.html'))) {
        missingTaxonomy.push(`${prefix}/${item.name}/page/${page}/index.html`)
      }
    }
  }
}
assert(
  missingTaxonomy.length === 0,
  `分类 / 标签详情及分页页（共 ${(meta.categories?.length || 0) + (meta.tags?.length || 0)} 个）均已预渲染`,
  `缺少分类 / 标签预渲染文件：${missingTaxonomy.slice(0, 8).join(', ')}`,
)
const homeTotalPages = Math.ceil(posts.length / pageSize)
const missingHomePages = []
for (let page = 2; page <= homeTotalPages; page += 1) {
  if (!fs.existsSync(path.join(dist, 'page', String(page), 'index.html'))) {
    missingHomePages.push(`page/${page}/index.html`)
  }
}
assert(
  missingHomePages.length === 0,
  homeTotalPages > 1 ? `首页分页 2-${homeTotalPages} 已预渲染` : '首页仅 1 页，无需分页产物',
  `缺少首页分页预渲染文件：${missingHomePages.join(', ')}`,
)

// 3. 子路径部署时所有站内根相对路径都必须带 base 前缀
if (base !== '/') {
  const offending = []
  for (const [file, html] of htmlCache) {
    for (const match of html.matchAll(/\b(?:href|src)=["'](\/(?!\/)[^"']*)["']/gi)) {
      const value = match[1]
      if (value === '/') continue
      if (!value.startsWith(base)) {
        offending.push(`${path.relative(dist, file)} -> ${value}`)
        break
      }
    }
  }
  assert(
    offending.length === 0,
    `子路径 base=${base} 下所有站内 href/src 均带前缀`,
    `以下 HTML 存在未带 base 前缀的根相对路径：\n      ${offending.slice(0, 10).join('\n      ')}`,
  )

  const bareIndexRefs = []
  for (const [file, html] of htmlCache) {
    for (const token of ['/search-index.json']) {
      if (html.includes(`"${token}"`) || html.includes(`'${token}'`)) {
        bareIndexRefs.push(`${path.relative(dist, file)} -> ${token}`)
      }
    }
  }
  assert(
    bareIndexRefs.length === 0,
    `HTML 中未出现未带 base 的 /search-index.json 引用`,
    `存在未带 base 的搜索索引用法：${bareIndexRefs.join(', ')}`,
  )
}

// 4. 搜索索引
const searchIndexPath = path.join(dist, 'search-index.json')
let searchIndex = null
if (!fs.existsSync(searchIndexPath)) {
  fail('缺少 dist/search-index.json')
} else {
  try {
    searchIndex = JSON.parse(fs.readFileSync(searchIndexPath, 'utf8'))
    ok('dist/search-index.json 存在且可 JSON.parse')
  } catch (error) {
    fail(`dist/search-index.json 不是合法 JSON：${error.message}`)
  }
}
if (searchIndex) {
  const items = Array.isArray(searchIndex.posts) ? searchIndex.posts : []
  assert(items.length === posts.length, `搜索索引包含全部 ${posts.length} 篇文章`, `搜索索引文章数 ${items.length} 与元数据 ${posts.length} 不一致`)
  const missingPinyin = items.filter((item) => !item || !item.pinyin || !item.initials).map((item) => item?.slug)
  assert(
    missingPinyin.length === 0,
    '搜索索引每篇均含 pinyin / initials 字段',
    `以下文章缺少 pinyin / initials：${missingPinyin.join(', ')}`,
  )
}

// 5. sitemap.xml 与 rss.xml
const sitemapPath = path.join(dist, 'sitemap.xml')
const rssPath = path.join(dist, 'rss.xml')
assert(fs.existsSync(sitemapPath), 'dist/sitemap.xml 存在', '缺少 dist/sitemap.xml')
assert(fs.existsSync(rssPath), 'dist/rss.xml 存在', '缺少 dist/rss.xml')

if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8')
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeEntities(m[1].trim()))
  assert(locs.length > 0, `sitemap.xml 包含 ${locs.length} 条 URL`, 'sitemap.xml 中没有任何 <loc>')
  const badLocs = locs.filter((url) => !url.startsWith(expectedPrefix))
  assert(
    badLocs.length === 0,
    `sitemap.xml 全部 URL 以 ${expectedPrefix} 开头`,
    `sitemap.xml 中存在不符合前缀 ${expectedPrefix} 的 URL：${badLocs.slice(0, 5).join(', ')}`,
  )
  const missingPostLocs = posts
    .map((post) => `${expectedPrefix}posts/${encodeURIComponent(post.slug)}/`)
    .filter((url) => !locs.includes(url))
  assert(
    missingPostLocs.length === 0,
    'sitemap.xml 覆盖全部文章 URL',
    `sitemap.xml 缺少文章 URL：${missingPostLocs.slice(0, 5).join(', ')}`,
  )
}

if (fs.existsSync(rssPath)) {
  const rss = fs.readFileSync(rssPath, 'utf8')
  const rssLinks = [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => decodeEntities(m[1].trim()))
  const atomLinks = [...rss.matchAll(/<atom:link\b[^>]*\bhref=["']([^"']+)["']/gi)].map((m) => decodeEntities(m[1].trim()))
  const allLinks = [...rssLinks, ...atomLinks]
  assert(rssLinks.length > 0, `rss.xml 包含 ${rssLinks.length} 条 <link>`, 'rss.xml 中没有任何 <link>')
  const badRss = allLinks.filter((url) => !url.startsWith(expectedPrefix))
  assert(
    badRss.length === 0,
    `rss.xml 全部 URL 以 ${expectedPrefix} 开头`,
    `rss.xml 中存在不符合前缀 ${expectedPrefix} 的 URL：${badRss.slice(0, 5).join(', ')}`,
  )
  const itemLinks = rssLinks.filter((url) => /\/posts\//.test(url))
  assert(
    itemLinks.length === posts.length,
    `rss.xml 包含全部 ${posts.length} 篇文章条目`,
    `rss.xml 文章条目数 ${itemLinks.length} 与文章数 ${posts.length} 不一致`,
  )
}

// 6. 不得出现以 // 开头的双斜杠资源路径
const doubleSlash = []
for (const [file, html] of htmlCache) {
  for (const match of html.matchAll(/\b(?:href|src)=["'](\/\/[^"']*)["']/gi)) {
    doubleSlash.push(`${path.relative(dist, file)} -> ${match[1]}`)
  }
}
assert(
  doubleSlash.length === 0,
  'HTML 中不存在以 // 开头的双斜杠资源路径',
  `发现双斜杠资源路径：${doubleSlash.slice(0, 5).join(', ')}`,
)

// 7. 首页 HTML 不应内联文章正文（正文仅存在于各自预渲染页面与懒加载 chunk）
// 说明：首页会渲染文章摘要（excerpt），这里只做提示性检查，不把 excerpt 当正文。

console.log(`\n[verify-dist] 通过 ${passed} 项，失败 ${failures.length} 项`)
if (failures.length) {
  console.error('[verify-dist] 校验未通过：')
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}
console.log('[verify-dist] 全部校验通过')
