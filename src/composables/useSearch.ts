// 站内搜索：首次打开搜索弹层时才 fetch search-index.json，用 flexsearch 建一次索引；
// 支持中文、拼音全拼、首字母；标题权重最高，其次标签/分类/摘要，正文最低。
import { Document } from 'flexsearch'
import { pinyin } from 'pinyin-pro'
import { categories, tags } from '@/utils/posts'
import { categoryPath, postPath, tagPath } from '@/utils/url'

export interface SearchDoc {
  slug: string
  title: string
  excerpt: string
  content: string
  categories: string[]
  tags: string[]
  pinyin?: string
  initials?: string
}

interface IndexedDoc extends SearchDoc {
  tagsText: string
  categoriesText: string
  [key: string]: unknown
}

export interface Segment {
  text: string
  hit: boolean
}

export type SearchItemType = 'post' | 'page' | 'category' | 'tag'

export interface SearchResultItem {
  key: string
  type: SearchItemType
  icon: string
  title: string
  snippet: string
  to: string
  titleSegments: Segment[]
  snippetSegments: Segment[]
}

export interface SearchGroups {
  posts: SearchResultItem[]
  pages: SearchResultItem[]
  categories: SearchResultItem[]
  tags: SearchResultItem[]
}

export const EMPTY_GROUPS: SearchGroups = { posts: [], pages: [], categories: [], tags: [] }

const MAX_POST_RESULTS = 10
const MAX_TAXONOMY_RESULTS = 8

// ---------- 静态页面（页面分组） ----------
const PAGES: Array<{ title: string; to: string; summary: string; icon: string }> = [
  { title: '首页', to: '/', summary: '返回博客首页，浏览最新文章', icon: 'home' },
  { title: '归档', to: '/archives/', summary: '按年月浏览全部文章', icon: 'archive' },
  { title: '分类', to: '/categories/', summary: '按分类查看文章', icon: 'folder' },
  { title: '标签', to: '/tags/', summary: '按标签查看文章', icon: 'tag' },
  { title: '导航', to: '/about/', summary: '常用站点与工具导航', icon: 'compass' },
]

function toPinyin(text: string): string {
  return pinyin(text, { toneType: 'none', separator: ' ', nonZh: 'consecutive' })
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function toInitials(text: string): string {
  return pinyin(text, { pattern: 'first', toneType: 'none', separator: ' ', nonZh: 'consecutive' })
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

interface Searchable {
  title: string
  pinyin: string
  initials: string
}

const pageSearchable: Searchable[] = PAGES.map((page) => ({
  title: page.title,
  pinyin: toPinyin(`${page.title} ${page.summary}`),
  initials: toInitials(page.title),
}))

const taxonomyPinyinCache = new Map<string, Searchable>()

function searchableName(name: string): Searchable {
  let cached = taxonomyPinyinCache.get(name)
  if (!cached) {
    cached = { title: name, pinyin: toPinyin(name), initials: toInitials(name) }
    taxonomyPinyinCache.set(name, cached)
  }
  return cached
}

// ---------- 索引加载与构建 ----------
let searchDocument: Document | null = null
let docsBySlug = new Map<string, IndexedDoc>()
let loadPromise: Promise<void> | null = null

export function loadSearchIndex(): Promise<void> {
  if (loadPromise) return loadPromise
  loadPromise = (async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}search-index.json`, {
      cache: 'no-cache',
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = (await response.json()) as { posts?: SearchDoc[] }
    if (!Array.isArray(data.posts)) throw new Error('搜索索引格式错误')

    const documentIndex = new Document({
      document: {
        id: 'slug',
        index: ['title', 'excerpt', 'content', 'tagsText', 'categoriesText', 'pinyin', 'initials'],
        store: true,
      },
      tokenize: 'forward',
      encoder: 'CJK',
    })

    docsBySlug = new Map()
    for (const post of data.posts) {
      if (!post || typeof post.slug !== 'string' || !post.slug) continue
      const indexed: IndexedDoc = {
        ...post,
        title: String(post.title || post.slug),
        excerpt: String(post.excerpt || ''),
        content: String(post.content || ''),
        categories: Array.isArray(post.categories) ? post.categories : [],
        tags: Array.isArray(post.tags) ? post.tags : [],
        pinyin: String(post.pinyin || '').toLowerCase(),
        initials: String(post.initials || '').toLowerCase(),
        tagsText: (Array.isArray(post.tags) ? post.tags : []).join(' '),
        categoriesText: (Array.isArray(post.categories) ? post.categories : []).join(' '),
      }
      docsBySlug.set(indexed.slug, indexed)
      // FlexSearch 的默认 DocumentData 泛型要求索引签名，运行期就是普通对象
      documentIndex.add(indexed.slug, indexed as never)
    }
    searchDocument = documentIndex
  })().catch((error) => {
    loadPromise = null
    throw error
  })
  return loadPromise
}

// ---------- 匹配与评分 ----------
function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0
  let count = 0
  let from = 0
  while (count < 4) {
    const idx = haystack.indexOf(needle, from)
    if (idx === -1) break
    count += 1
    from = idx + needle.length
  }
  return count
}

function displayLength(term: string): number {
  return Array.from(term).length
}

function scorePost(doc: IndexedDoc, terms: string[], compact: string, usePinyin: boolean): number {
  const title = doc.title.toLowerCase()
  const excerpt = doc.excerpt.toLowerCase()
  const content = doc.content.toLowerCase()
  const tagText = doc.tagsText.toLowerCase()
  const categoryText = doc.categoriesText.toLowerCase()

  let score = 0
  for (const term of terms) {
    score += Math.min(3, countOccurrences(title, term)) * 12
    score += Math.min(2, countOccurrences(tagText, term)) * 6
    score += Math.min(2, countOccurrences(categoryText, term)) * 5
    score += Math.min(2, countOccurrences(excerpt, term)) * 4
    score += Math.min(3, countOccurrences(content, term)) * 2
  }

  if (usePinyin && compact.length >= 2) {
    const py = doc.pinyin || ''
    const initials = doc.initials || ''
    if (py.includes(compact)) score += 7
    if (initials.includes(compact)) score += 5
    // 多词查询：各词拼音分别出现也算命中（如 "jingtai boke"）
    if (score === 0 && terms.length > 1) {
      const allInPinyin = terms.every((term) => term.length >= 2 && py.includes(term))
      const allInInitials = terms.every((term) => term.length >= 2 && initials.includes(term))
      if (allInPinyin) score += 6
      if (allInInitials) score += 4
    }
    // 纯首字母串（如 "v3vs"）可能跨词，只对连续查询串做一次匹配
    if (score === 0 && terms.length === 1 && initials.includes(compact)) score += 5
  }
  return score
}

function matchSimple(searchable: Searchable, name: string, terms: string[], compact: string, usePinyin: boolean): boolean {
  const lower = name.toLowerCase()
  if (terms.every((term) => lower.includes(term))) return true
  if (usePinyin && compact.length >= 2) {
    if (searchable.pinyin.includes(compact) || searchable.initials.includes(compact)) return true
    if (terms.length > 1 && terms.every((term) => term.length >= 2 && searchable.pinyin.includes(term))) return true
  }
  return false
}

// ---------- 高亮分段 ----------
export function splitHighlight(text: string, terms: string[]): Segment[] {
  if (!text) return []
  const lower = text.toLowerCase()
  const ranges: Array<[number, number]> = []
  for (const term of terms) {
    if (!term) continue
    let from = 0
    while (from <= lower.length - term.length) {
      const idx = lower.indexOf(term, from)
      if (idx === -1) break
      ranges.push([idx, idx + term.length])
      from = idx + term.length
    }
  }
  if (!ranges.length) return [{ text, hit: false }]

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const merged: Array<[number, number]> = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range[0] <= last[1]) {
      last[1] = Math.max(last[1], range[1])
    } else {
      merged.push([range[0], range[1]])
    }
  }

  const segments: Segment[] = []
  let pos = 0
  for (const [start, end] of merged) {
    if (start > pos) segments.push({ text: text.slice(pos, start), hit: false })
    segments.push({ text: text.slice(start, end), hit: true })
    pos = end
  }
  if (pos < text.length) segments.push({ text: text.slice(pos), hit: false })
  return segments
}

function makeSnippet(doc: IndexedDoc, terms: string[]): string {
  const excerpt = doc.excerpt || doc.content.slice(0, 120)
  const excerptLower = excerpt.toLowerCase()
  if (terms.some((term) => excerptLower.includes(term))) return excerpt

  const contentLower = doc.content.toLowerCase()
  for (const term of terms) {
    const idx = contentLower.indexOf(term)
    if (idx === -1) continue
    const start = Math.max(0, idx - 24)
    const end = Math.min(doc.content.length, idx + 72)
    const prefix = start > 0 ? '…' : ''
    const suffix = end < doc.content.length ? '…' : ''
    return `${prefix}${doc.content.slice(start, end).trim()}${suffix}`
  }
  return excerpt
}

// ---------- 对外查询 ----------
export function searchAll(rawQuery: string, usePinyin: boolean): SearchGroups {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return EMPTY_GROUPS

  const terms = query.split(/\s+/).filter(Boolean)
  if (!terms.length) return EMPTY_GROUPS
  // 纯单字查询不做拼音/首字母匹配，避免命中过多无关结果
  const compact = terms.join('')
  const pinyinUsable = usePinyin && terms.some((term) => displayLength(term) >= 2)

  // 1) 文章：FlexSearch 取候选，再按字段精确校验与评分（解决 CJK 字符级召回带来的误召回）
  const scored = new Map<string, number>()
  if (searchDocument) {
    try {
      const raw = searchDocument.search(query, { limit: 60, enrich: true }) as unknown as Array<{
        field?: string
        result?: Array<{ id?: string; doc?: IndexedDoc }>
      }>
      for (const fieldResult of raw) {
        for (const entry of fieldResult.result || []) {
          const id = entry.id ?? entry.doc?.slug
          if (typeof id === 'string' && docsBySlug.has(id) && !scored.has(id)) scored.set(id, 0)
        }
      }
    } catch (error) {
      console.warn('[search] FlexSearch 查询失败，回退到全量匹配', error)
    }
  }
  // 兜底：索引候选为空或未覆盖时直接遍历全部文档（个人博客文章量小，耗时毫秒级）
  if (scored.size === 0) {
    docsBySlug.forEach((_doc, slug) => scored.set(slug, 0))
  }

  const postMatches: Array<{ doc: IndexedDoc; score: number }> = []
  scored.forEach((_value, slug) => {
    const doc = docsBySlug.get(slug)
    if (!doc) return
    const score = scorePost(doc, terms, compact, pinyinUsable)
    if (score > 0) postMatches.push({ doc, score })
  })
  postMatches.sort((a, b) => b.score - a.score)

  const posts: SearchResultItem[] = postMatches.slice(0, MAX_POST_RESULTS).map(({ doc }) => {
    const snippet = makeSnippet(doc, terms)
    return {
      key: `post:${doc.slug}`,
      type: 'post',
      icon: 'doc',
      title: doc.title,
      snippet,
      to: postPath(doc.slug),
      titleSegments: splitHighlight(doc.title, terms),
      snippetSegments: splitHighlight(snippet, terms),
    }
  })

  // 2) 页面
  const pages: SearchResultItem[] = []
  PAGES.forEach((page, index) => {
    const searchable = pageSearchable[index]
    if (!matchSimple(searchable, `${page.title} ${page.summary}`, terms, compact, pinyinUsable)) return
    pages.push({
      key: `page:${page.to}`,
      type: 'page',
      icon: page.icon,
      title: page.title,
      snippet: page.summary,
      to: page.to,
      titleSegments: splitHighlight(page.title, terms),
      snippetSegments: splitHighlight(page.summary, terms),
    })
  })

  // 3) 分类
  const categoryItems: SearchResultItem[] = []
  for (const category of categories) {
    if (!matchSimple(searchableName(category.name), category.name, terms, compact, pinyinUsable)) continue
    categoryItems.push({
      key: `category:${category.name}`,
      type: 'category',
      icon: 'folder',
      title: category.name,
      snippet: `分类 · ${category.count} 篇文章`,
      to: categoryPath(category.name),
      titleSegments: splitHighlight(category.name, terms),
      snippetSegments: splitHighlight(`分类 · ${category.count} 篇文章`, terms),
    })
    if (categoryItems.length >= MAX_TAXONOMY_RESULTS) break
  }

  // 4) 标签
  const tagItems: SearchResultItem[] = []
  for (const tag of tags) {
    if (!matchSimple(searchableName(tag.name), tag.name, terms, compact, pinyinUsable)) continue
    tagItems.push({
      key: `tag:${tag.name}`,
      type: 'tag',
      icon: 'tag',
      title: tag.name,
      snippet: `标签 · ${tag.count} 篇文章`,
      to: tagPath(tag.name),
      titleSegments: splitHighlight(tag.name, terms),
      snippetSegments: splitHighlight(`标签 · ${tag.count} 篇文章`, terms),
    })
    if (tagItems.length >= MAX_TAXONOMY_RESULTS) break
  }

  return { posts, pages, categories: categoryItems, tags: tagItems }
}

export function countResults(groups: SearchGroups): number {
  return groups.posts.length + groups.pages.length + groups.categories.length + groups.tags.length
}
