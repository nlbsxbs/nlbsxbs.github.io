// Markdown 渲染管线（仅在进入文章页时懒加载）：
// - 通过 import.meta.glob('../../content/posts/*.md', { query: '?raw' }) 按 slug 懒加载对应那一篇原文
// - markdown-it（GFM 表格 / 脚注）+ KaTeX + 标题 id / 锚点按钮 + 代码块围栏折叠标记
// - 正文按"HTML 片段 / 顶层代码块"切块，供 PostPage 用 CodeBlock 组件渲染代码块
import { reactive } from 'vue'
import MarkdownIt from 'markdown-it'
import footnote from 'markdown-it-footnote'
import katexPluginModule from '@vscode/markdown-it-katex'
import meta from '@/generated/posts-meta.json'
import { withBase } from '@/utils/url'

export type CodeFold = 'none' | 'folded' | 'unfolded'

export interface HeadingItem {
  id: string
  text: string
  level: 2 | 3
}

export type MarkdownBlock =
  | { type: 'html'; html: string }
  | { type: 'code'; id: string; code: string; lang: string; fold: CodeFold; title: string }

export interface RenderedPost {
  blocks: MarkdownBlock[]
  headings: HeadingItem[]
}

const postLoaders = import.meta.glob('../../content/posts/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

const loaders = new Map<string, () => Promise<string>>()
for (const [filePath, loader] of Object.entries(postLoaders)) {
  const filename = filePath.split('/').pop() || ''
  const slug = filename.replace(/\.md$/, '')
  if (slug) loaders.set(slug, loader)
}

// slug → 源文件名：frontmatter 的 slug 与文件名不同时，按构建期元数据里的 file 找对应 md
const slugToFile = new Map<string, string>()
for (const post of (meta as { posts?: { slug?: string; file?: string }[] }).posts ?? []) {
  if (post.slug && post.file) slugToFile.set(String(post.slug), String(post.file))
}

function resolveLoader(slug: string): (() => Promise<string>) | undefined {
  return loaders.get(slugToFile.get(slug) ?? slug)
}

/** 去掉文首 YAML frontmatter（元数据已由构建脚本单独产出，这里只留正文） */
function stripFrontmatter(raw: string): string {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

/**
 * 把紧跟代码围栏闭合行之后的 `>folded` / `>unfolded` 标记并入 fence info，
 * 避免它被 markdown-it 当成引用块渲染。
 */
function mergeFenceFoldMarkers(source: string): string {
  const lines = source.split('\n')
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  let openLine = -1

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (!inFence) {
      const open = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/)
      if (open) {
        inFence = true
        fenceChar = open[1][0]
        fenceLen = open[1].length
        openLine = i
      }
      continue
    }

    const closePattern = new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`)
    if (closePattern.test(line)) {
      inFence = false
      const next = lines[i + 1]
      if (next !== undefined) {
        const marker = next.trim().match(/^>\s*(folded|unfolded)$/i)
        if (marker) {
          lines[openLine] = `${lines[openLine].replace(/\s+$/, '')} ${marker[1].toLowerCase()}`
          lines[i + 1] = ''
        }
      }
    }
  }
  return lines.join('\n')
}

/** 判断公式内容是否按 Hexo / MathJax 习惯用双反斜杠转义（如 `\\frac`、`\\begin`） */
function looksHexoEscapedMath(content: string): boolean {
  return /\\\\[A-Za-z]/.test(content)
}

/** Hexo 双反斜杠公式还原为 KaTeX 直接可读的 LaTeX（`\\\\` 行换行还原为 `\\`） */
function unescapeHexoMath(content: string): string {
  return content.replace(/\\\\/g, '\\')
}

function isLineStartOnlyWhitespace(text: string, pos: number): boolean {
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1
  return /^[ \t]*$/.test(text.slice(lineStart, pos))
}

function isLineEndOnlyWhitespace(text: string, pos: number): boolean {
  const lineEnd = text.indexOf('\n', pos)
  return /^[ \t]*$/.test(text.slice(pos, lineEnd === -1 ? text.length : lineEnd))
}

function renderDisplayMath(text: string, start: number, end: number, content: string): string {
  const latex = content.trim()
  if (isLineStartOnlyWhitespace(text, start) && isLineEndOnlyWhitespace(text, end)) {
    return `$$\n${latex}\n$$`
  }
  return `$$${latex.replace(/\s*\n\s*/g, ' ')}$$`
}

/**
 * 规整 Hexo / MathJax 风格的公式写法，统一成 markdown-it-katex 认识的 `$` / `$$`：
 * - `\\(...\\)` / `\(...\)` → `$...$`
 * - `\\[...\\]` / `\[...\]` → `$$...$$`（独占行时仍独占）
 * - `$$...$$` 内若是 Hexo 双反斜杠转义则还原
 * 跳过行内代码与代码围栏，避免误改示例代码。
 */
function convertMathInText(text: string): string {
  let out = ''
  let i = 0
  const len = text.length
  const findClose = (open: string, close: string, from: number) => {
    const closeAt = text.indexOf(close, from + open.length)
    if (closeAt === -1) return null
    return { content: text.slice(from + open.length, closeAt), end: closeAt + close.length }
  }

  while (i < len) {
    const char = text[i]

    if (char === '`' && text[i - 1] !== '\\') {
      let run = 1
      while (text[i + run] === '`') run += 1
      const fence = '`'.repeat(run)
      const closeAt = text.indexOf(fence, i + run)
      if (closeAt !== -1) {
        out += text.slice(i, closeAt + run)
        i = closeAt + run
        continue
      }
      out += fence
      i += run
      continue
    }

    // Hexo 转义的行内公式 \\(...\\)
    if (text.startsWith('\\\\(', i)) {
      const found = findClose('\\\\(', '\\\\)', i)
      if (found) {
        const content = looksHexoEscapedMath(found.content)
          ? unescapeHexoMath(found.content)
          : found.content
        out += `$${content.trim()}$`
        i = found.end
        continue
      }
    }

    // Hexo 转义的块级公式 \\[...\\]
    if (text.startsWith('\\\\[', i)) {
      const found = findClose('\\\\[', '\\\\]', i)
      if (found) {
        const content = looksHexoEscapedMath(found.content)
          ? unescapeHexoMath(found.content)
          : found.content
        out += renderDisplayMath(text, i, found.end, content)
        i = found.end
        continue
      }
    }

    // 通用行内公式 \(...\)
    if (text.startsWith('\\(', i)) {
      const found = findClose('\\(', '\\)', i)
      if (found) {
        out += `$${found.content.trim()}$`
        i = found.end
        continue
      }
    }

    // 通用块级公式 \[...\]
    if (text.startsWith('\\[', i)) {
      const found = findClose('\\[', '\\]', i)
      if (found) {
        out += renderDisplayMath(text, i, found.end, found.content)
        i = found.end
        continue
      }
    }

    // $$...$$ 内还原 Hexo 双反斜杠转义
    if (text.startsWith('$$', i)) {
      const closeAt = text.indexOf('$$', i + 2)
      if (closeAt !== -1) {
        const content = text.slice(i + 2, closeAt)
        const normalized = looksHexoEscapedMath(content) ? unescapeHexoMath(content) : content
        out += `$$${normalized}$$`
        i = closeAt + 2
        continue
      }
    }

    out += char
    i += 1
  }

  return out
}

/** 跳过代码围栏，只处理普通正文段落里的公式 */
function normalizeHexoMath(source: string): string {
  const lines = source.split('\n')
  const out: string[] = []
  let buffer: string[] = []
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0

  const flush = () => {
    if (!buffer.length) return
    out.push(convertMathInText(buffer.join('\n')))
    buffer = []
  }

  for (const line of lines) {
    if (!inFence) {
      const open = line.match(/^\s{0,3}(`{3,}|~{3,})/)
      if (open) {
        flush()
        inFence = true
        fenceChar = open[1][0]
        fenceLen = open[1].length
        out.push(line)
      } else {
        buffer.push(line)
      }
      continue
    }
    out.push(line)
    if (new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`).test(line)) {
      inFence = false
    }
  }
  flush()
  return out.join('\n')
}

/** 生成稳定标题 id：slug 化，中文等非 ASCII 字符用 encodeURIComponent 编码 */
export function createHeadingIdGenerator(): (text: string) => string {
  const seen = new Map<string, number>()
  return (text: string) => {
    const slug = text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}_-]+/gu, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
    const base = encodeURIComponent(slug || 'section')
    const count = seen.get(base) || 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const ANCHOR_ICON =
  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>'

function anchorButton(id: string): string {
  const safeId = escapeHtml(id)
  return `<button type="button" class="heading-anchor" data-heading-id="${safeId}" aria-label="复制章节链接" title="复制章节链接">${ANCHOR_ICON}</button>`
}

type MdToken = ReturnType<MarkdownIt['parse']>[number]

function tokensToText(tokens: MdToken[] | null | undefined): string {
  if (!tokens || !tokens.length) return ''
  let out = ''
  for (const token of tokens) {
    switch (token.type) {
      case 'text':
      case 'code_inline':
      case 'math_inline':
      case 'math_block':
        out += token.content
        break
      case 'softbreak':
      case 'hardbreak':
        out += ' '
        break
      case 'image':
        out += tokensToText(token.children)
        break
      default:
        if (token.children?.length) out += tokensToText(token.children)
    }
  }
  return out
}

function inlinePlainText(token: MdToken): string {
  if (token.children?.length) {
    return tokensToText(token.children).replace(/\s+/g, ' ').trim()
  }
  return token.content.replace(/\s+/g, ' ').trim()
}

const katexPlugin =
  (katexPluginModule as unknown as { default?: typeof katexPluginModule }).default ?? katexPluginModule

const md = new MarkdownIt({
  // Hexo 原文允许内嵌 HTML（例如居中段落、<!-- more --> 摘要分隔），与旧站行为保持一致
  html: true,
  linkify: true,
  breaks: false,
  typographer: false,
})
// @types/markdown-it-footnote 的 CJS 类型与 ESM 入口类型不一致，这里按同一插件签名接入
md.use(footnote as unknown as (instance: MarkdownIt) => void)
md.use(katexPlugin, { throwOnError: false })

// 外链统一 target="_blank" rel="noopener"；站内绝对路径自动补部署 base
const defaultLinkOpen =
  md.renderer.rules.link_open ??
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  const href = token.attrGet('href') || ''
  if (/^https?:\/\//i.test(href)) {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener')
  } else if (href.startsWith('/') && !href.startsWith('//')) {
    token.attrSet('href', withBase(href))
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

// 图片：站内绝对路径补 base，懒加载，交给 PostPage 的灯箱接管点击
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  const src = token.attrGet('src') || ''
  const resolvedSrc = src.startsWith('/') && !src.startsWith('//') ? withBase(src) : src
  const alt = self.renderInlineAsText(token.children || [], options, env)
  const title = token.attrGet('title')
  const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
  return `<img src="${escapeHtml(resolvedSrc)}" alt="${escapeHtml(alt)}"${titleAttr} loading="lazy" decoding="async">`
}

// 表格横向滚动容器
md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

// 标题右侧锚点按钮（h2 / h3 由预处理阶段写入 meta.headingId）
md.renderer.rules.heading_close = (tokens, idx, options, _env, self) => {
  const token = tokens[idx]
  const closeTag = self.renderToken(tokens, idx, options)
  const headingId = (token.meta as { headingId?: string } | null)?.headingId
  return headingId ? `${anchorButton(headingId)}${closeTag}` : closeTag
}

/** 简单整篇渲染（导航页等静态 Markdown 页面用）：不注入标题锚点按钮，沿用同一套链接 / 图片规则 */
export function renderSimpleMarkdown(raw: string): string {
  return md.render(normalizeHexoMath(stripFrontmatter(raw)), {})
}

/** 把 md 原文（可能含 frontmatter）渲染成片段块 + 标题清单 */
export function renderMarkdown(raw: string): RenderedPost {
  const source = normalizeHexoMath(mergeFenceFoldMarkers(stripFrontmatter(raw)))
  const env: Record<string, unknown> = {}
  const tokens = md.parse(source, env)

  const headings: HeadingItem[] = []
  const nextHeadingId = createHeadingIdGenerator()

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.type === 'heading_open' && (token.tag === 'h2' || token.tag === 'h3')) {
      const inline = tokens[i + 1]
      const text = inline && inline.type === 'inline' ? inlinePlainText(inline) : token.content
      const id = nextHeadingId(text)
      token.attrSet('id', id)
      token.attrJoin('class', 'content-heading')
      const close = tokens[i + 2]
      if (close && close.type === 'heading_close') {
        close.meta = { ...(close.meta || {}), headingId: id }
      }
      headings.push({ id, text, level: token.tag === 'h2' ? 2 : 3 })
    }
  }

  const blocks: MarkdownBlock[] = []
  let htmlTokens: MdToken[] = []
  let depth = 0
  let codeIndex = 0

  const flushHtml = () => {
    if (!htmlTokens.length) return
    const html = md.renderer.render(htmlTokens, md.options, env)
    if (html.trim()) blocks.push({ type: 'html', html })
    htmlTokens = []
  }

  for (const token of tokens) {
    if (token.type === 'fence' && depth === 0) {
      flushHtml()
      const info = (token.info || '').trim()
      // 兼容 Hexo / Icarus 写法：```js 折叠代码块 >folded
      // 第一个词是语言，>folded / >unfolded 控制折叠，其余作为代码块标题
      const parts = info.split(/\s+/).filter(Boolean)
      const lang = parts[0] || ''
      let fold: CodeFold = 'none'
      const titleParts: string[] = []
      for (const part of parts.slice(1)) {
        const flag = part.toLowerCase()
        if (flag === '>folded' || flag === 'folded') fold = 'folded'
        else if (flag === '>unfolded' || flag === 'unfolded') fold = 'unfolded'
        else titleParts.push(part)
      }
      blocks.push({
        type: 'code',
        id: `code-${codeIndex}`,
        code: token.content.replace(/\n$/, ''),
        lang,
        fold,
        title: titleParts.join(' '),
      })
      codeIndex += 1
      continue
    }

    htmlTokens.push(token)
    if (token.type.endsWith('_open')) depth += 1
    else if (token.type.endsWith('_close')) depth = Math.max(0, depth - 1)
  }
  flushHtml()

  return { blocks, headings }
}

// 已渲染结果缓存：路由守卫 await ensurePostRendered 后，PostPage setup 同步读取
const renderedCache = reactive(new Map<string, RenderedPost>())
const inflight = new Map<string, Promise<RenderedPost | undefined>>()

export function getRenderedPost(slug: string): RenderedPost | undefined {
  return renderedCache.get(slug)
}

export function hasPostSource(slug: string): boolean {
  return Boolean(resolveLoader(slug))
}

/** 按 slug 懒加载对应那一个 md 并渲染（每个 slug 只加载 / 渲染一次） */
export async function ensurePostRendered(slug: string): Promise<RenderedPost | undefined> {
  const cached = renderedCache.get(slug)
  if (cached) return cached

  const loader = resolveLoader(slug)
  if (!loader) return undefined

  const pending = inflight.get(slug)
  if (pending) return pending

  const task: Promise<RenderedPost | undefined> = loader()
    .then((raw) => {
      const rendered = renderMarkdown(raw)
      renderedCache.set(slug, rendered)
      return rendered
    })
    .catch((error) => {
      console.warn(`[markdown] 加载文章失败: ${slug}`, error)
      return undefined
    })
    .finally(() => {
      inflight.delete(slug)
    })

  inflight.set(slug, task)
  return task
}
