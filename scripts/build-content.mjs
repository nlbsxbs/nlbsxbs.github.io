// 构建期内容管线：扫描 content/posts/*.md，生成轻量元数据索引与搜索索引。
// 只负责元数据 / 纯文本提取，不输出任何 DOM；正文在进入文章页时才按 slug 懒加载。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { pinyin } from 'pinyin-pro'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const postsDir = path.join(root, 'content/posts')
const generatedDir = path.join(root, 'src/generated')
const publicDir = path.join(root, 'public')

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const pad = (n) => String(n).padStart(2, '0')

function formatYMD(value) {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

function toArray(value) {
  if (value == null) return []
  const items = (Array.isArray(value) ? value : [value]).map((v) => String(v).trim()).filter(Boolean)
  // 同一篇文章里重复写同一个分类/标签只算一次，避免计数翻倍
  return [...new Set(items)]
}

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    // 只去掉 * / ~（强调与删除线），保留下划线，避免 _config.icarus.yml 这类标识符被截坏
    .replace(/[*~]{1,3}/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function countWords(text) {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length
  const latin = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length
  return { cjk, latin, total: cjk + latin }
}

// 搜索用的全拼（去声调、去分隔、保留英文词）与首字母串；仅构建时计算一次
function toPinyinCompact(text) {
  return pinyin(text, { toneType: 'none', separator: ' ', nonZh: 'consecutive' })
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

// 首字母：同时保留两种写法——按词取首字母（英文词只取首字母、中文取全拼首字母）
// 与 pinyin-pro 的逐字首字母（英文词保留整词），查询时任一命中即可
function toInitials(text) {
  const full = pinyin(text, { pattern: 'first', toneType: 'none', separator: ' ', nonZh: 'consecutive' })
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  const perWord = text
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (/^[A-Za-z0-9]/.test(word)) return word[0].toLowerCase()
      return pinyin(word, { pattern: 'first', toneType: 'none', separator: '' })
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
    })
    .join('')
  return [full, perWord].filter(Boolean).join(' ')
}

function build() {
  if (!fs.existsSync(postsDir)) {
    fs.mkdirSync(postsDir, { recursive: true })
  }
  const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'))

  const posts = []
  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf8')
    const { data, content } = matter(raw)
    if (data.draft === true) continue

    const base = file.replace(/\.md$/, '')
    const slug = String(data.slug || base).trim()
    const plain = stripMarkdown(content)
    const { cjk, latin, total } = countWords(plain)
    const readingTime = Math.max(1, Math.round(cjk / 300 + latin / 200))
    // 兼容 Hexo 的 <!-- more --> 摘要分隔：摘要只取分隔符之前的内容
    const excerptSource = content.split(/<!--\s*more\s*-->/i)[0]
    const excerptPlain = excerptSource === content ? plain : stripMarkdown(excerptSource)
    const excerpt =
      String(data.description || '').trim() ||
      (excerptPlain.length > 120 ? `${excerptPlain.slice(0, 120)}…` : excerptPlain)

    posts.push({
      slug,
      // 源文件名（不含 .md）：slug 与文件名不一致时，文章页靠它找到对应的 md 懒加载
      file: base,
      title: String(data.title || slug),
      date: formatYMD(data.date) || '1970-01-01',
      updated: formatYMD(data.updated || data.date) || formatYMD(data.date) || '1970-01-01',
      categories: toArray(data.categories),
      tags: toArray(data.tags),
      description: String(data.description || '').trim(),
      excerpt,
      cover: data.cover ? String(data.cover) : '',
      wordCount: total,
      readingTime,
      _plain: plain,
    })
  }

  posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)))

  // 分类 / 标签 / 归档 计数
  const catMap = new Map()
  const tagMap = new Map()
  const archiveMap = new Map()
  for (const post of posts) {
    for (const c of post.categories) catMap.set(c, (catMap.get(c) || 0) + 1)
    for (const t of post.tags) tagMap.set(t, (tagMap.get(t) || 0) + 1)
    const [y, m] = post.date.split('-')
    const key = `${y}-${m}`
    if (!archiveMap.has(key)) {
      archiveMap.set(key, {
        key,
        year: Number(y),
        month: Number(m),
        label: `${MONTHS[Number(m) - 1]} ${y}`,
        count: 0,
      })
    }
    archiveMap.get(key).count += 1
  }

  const byCountThenName = (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hans-CN')
  const categories = [...catMap.entries()].map(([name, count]) => ({ name, count })).sort(byCountThenName)
  const tags = [...tagMap.entries()].map(([name, count]) => ({ name, count })).sort(byCountThenName)
  const archives = [...archiveMap.values()].sort((a, b) => (a.key < b.key ? 1 : -1))

  const meta = {
    generatedAt: new Date().toISOString(),
    stats: {
      posts: posts.length,
      categories: categories.length,
      tags: tags.length,
    },
    categories,
    tags,
    archives,
    posts: posts.map(({ _plain, ...rest }) => rest),
  }

  fs.mkdirSync(generatedDir, { recursive: true })
  fs.writeFileSync(path.join(generatedDir, 'posts-meta.json'), `${JSON.stringify(meta, null, 2)}\n`)

  // 搜索索引：正文纯文本 + 标题/分类/标签/摘要/正文的拼音全拼与标题首字母
  // 只有第一次打开搜索弹层时才会被 fetch，不随首屏加载
  fs.mkdirSync(publicDir, { recursive: true })
  const searchIndex = {
    generatedAt: meta.generatedAt,
    posts: posts.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      categories: p.categories,
      tags: p.tags,
      content: p._plain,
      pinyin: toPinyinCompact(
        [p.title, p.categories.join(' '), p.tags.join(' '), p.excerpt, p._plain].join(' '),
      ),
      initials: toInitials([p.title, p.categories.join(' '), p.tags.join(' ')].join(' ')),
    })),
  }
  fs.writeFileSync(path.join(publicDir, 'search-index.json'), `${JSON.stringify(searchIndex)}\n`)

  console.log(
    `[content] ${posts.length} posts -> src/generated/posts-meta.json + public/search-index.json`,
  )
}

build()
