// 文章格式统一工具：把任意写法的 Markdown 整理成本站统一格式后再放进 content/posts/。
//
// 统一规则（详见 README「一、以后怎么写文章」）：
//   1. 文件名（去 .md）= 文章链接 slug，只用小写英文/数字/短横线，不再需要 frontmatter 里的 slug
//   2. frontmatter 只保留本站真正读取的字段：title、date、updated、categories、tags、description、draft
//   3. categories / tags 一律写成列表（多个）
//   4. 清掉无用内容：Hexo 遗留字段（toc 等）、GFM-TOC 手动目录块、与页面标题重复的文首 H1
//
// 用法：
//   node scripts/normalize-post.mjs content/posts/xxx.md            预览整理结果（不写盘）
//   node scripts/normalize-post.mjs content/posts/xxx.md --write    整理并写回（会按 slug 重命名文件）
//   node scripts/normalize-post.mjs --all --check                   检查现有文章是否都符合统一格式
//   node scripts/normalize-post.mjs --all --write                   把现有文章全部整理成统一格式
// 可选覆盖（单次整理时用）：--title= --slug= --date= --updated= --categories=a,b --tags=x,y --description=
//   （也支持 --category= / --tag= 重复传多次）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { pinyin } from 'pinyin-pro'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const postsDir = path.join(root, 'content/posts')

const KNOWN_KEYS = ['title', 'date', 'updated', 'categories', 'tags', 'description', 'draft']
// Hexo / Icarus 遗留但本站不用的字段，整理时直接移除
const LEGACY_KEYS = ['toc', 'cover', 'thumbnail', 'top_img', 'abbrlink', 'copyright', 'sticky', 'comments', 'password', 'layout', 'permalink', 'excerpt_separator']

const pad = (n) => String(n).padStart(2, '0')
const DATE_RE = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/

function formatDate(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return ''
  // 与 build-content.mjs 一致，用 UTC 取值，避免 YAML 解析出的时间在时区换算后偏移
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}

function formatLocalDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 从原始 frontmatter 文本里取某个字段的原始字符串（避免日期/时区被改写） */
function rawField(fmText, key) {
  if (!fmText) return ''
  const m = fmText.match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'))
  if (!m) return ''
  let v = m[1].trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
  return v.trim()
}

/** 中文/混合文件名转成英文 slug；纯英文就只做小写与连字符化 */
function slugify(text) {
  const base = String(text ?? '').replace(/\.md$/i, '').trim()
  const draft = /[^\x00-\x7f]/.test(base)
    ? pinyin(base, { toneType: 'none', separator: '-', nonZh: 'consecutive' })
    : base
  const slug = draft
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug
}

function toList(value) {
  if (value == null) return []
  const raw = Array.isArray(value) ? value : [value]
  return [...new Set(raw.flatMap((v) => String(v).split(/[,，]/)).map((s) => s.trim()).filter(Boolean))]
}

function yamlScalar(value) {
  const s = String(value)
  const needsQuote =
    s === '' ||
    /^\s|\s$/.test(s) ||
    /[:#]/.test(s) ||
    /^[-?:,[\]{}&*!|>'"%@`]/.test(s) ||
    /^(true|false|null|yes|no|on|off|~)$/i.test(s) ||
    /^-?\d+(\.\d+)?$/.test(s)
  return needsQuote ? `'${s.replace(/'/g, "''")}'` : s
}

function listBlock(key, items) {
  return [`${key}:`, ...items.map((item) => `  - ${yamlScalar(item)}`)].join('\n')
}

function serialize(fields, body) {
  const lines = ['---']
  lines.push(`title: ${yamlScalar(fields.title)}`)
  lines.push(`date: ${fields.date}`)
  lines.push(`updated: ${fields.updated}`)
  if (fields.categories.length) lines.push(listBlock('categories', fields.categories))
  if (fields.tags.length) lines.push(listBlock('tags', fields.tags))
  if (fields.description) lines.push(`description: ${yamlScalar(fields.description)}`)
  if (fields.draft) lines.push('draft: true')
  lines.push('---')
  return `${lines.join('\n')}\n\n${body}\n`
}

/**
 * 轻量排版：只动格式、不动内容。
 * - 行尾多余空格、连续空行合并成一个
 * - 顶级标题、代码围栏前后留空行（缩进在段落/列表里的围栏不动，避免破坏嵌套）
 * - 列表符号统一成 `- `（分隔线 `* * *` 不动）
 * - 跳过代码块内部原文；`>folded` / `>unfolded` 折叠标记保持紧贴围栏闭合行
 */
function formatBody(body) {
  const src = body.split('\n')
  const out = []
  const isBlank = (s) => s === undefined || s.trim() === ''
  const pushBlank = () => {
    if (out.length && !isBlank(out[out.length - 1])) out.push('')
  }
  const FOLD_RE = /^>\s*(folded|unfolded)\s*$/i
  const THEMATIC_RE = /^\s{0,3}((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/

  let inFence = false
  let fenceChar = ''
  let fenceLen = 0

  for (let i = 0; i < src.length; i += 1) {
    const line = src[i]

    if (inFence) {
      out.push(line)
      const close = new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`)
      if (close.test(line)) {
        inFence = false
        fenceChar = ''
        // 折叠标记必须紧跟闭合围栏，不能插空行
        const next = src[i + 1]
        if (next !== undefined && FOLD_RE.test(next.trim())) {
          out.push(next.trim())
          i += 1
        }
        pushBlank()
      }
      continue
    }

    const trimmed = line.replace(/[ \t]+$/, '')

    const open = trimmed.match(/^(\s{0,3})(`{3,}|~{3,})/)
    if (open) {
      const marker = open[2]
      inFence = true
      fenceChar = marker[0]
      fenceLen = marker.length
      pushBlank()
      out.push(trimmed)
      continue
    }

    if (isBlank(trimmed)) {
      pushBlank()
      continue
    }

    if (/^#{1,6}\s/.test(trimmed)) {
      pushBlank()
      out.push(trimmed)
      pushBlank()
      continue
    }

    if (THEMATIC_RE.test(trimmed)) {
      pushBlank()
      out.push(trimmed)
      pushBlank()
      continue
    }

    const list = trimmed.match(/^([ \t]*)[*+][ \t]+(.*)$/)
    if (list) {
      out.push(`${list[1]}- ${list[2]}`)
      continue
    }

    out.push(trimmed)
  }

  return out.join('\n').replace(/^\n+/, '').replace(/\n+$/, '')
}

/**
 * 把一篇原文整理成统一格式。
 * 返回 { text, slug, notes }，notes 说明做了哪些改动（为空说明原文已符合规范）。
 */
function normalize(rawInput, filePath, opts = {}) {
  const notes = []
  let raw = String(rawInput).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')

  const hasFrontmatter = /^---\n[\s\S]*?\n---[ \t]*(\n|$)/.test(raw)
  if (!hasFrontmatter) notes.push('补全 frontmatter')
  const fmText = hasFrontmatter ? raw.match(/^---\n([\s\S]*?)\n---[ \t]*(\n|$)/)[1] : ''

  const { data = {}, content = raw } = matter(raw)
  const currentBase = path.basename(filePath, '.md')

  // ---- title：frontmatter → 文首 H1 → 文件名 ----
  let body = content
  let title = String(opts.title ?? data.title ?? '').trim()
  const firstLineMatch = body.match(/^\s*\n*([^\n]*)/)
  const firstLine = firstLineMatch ? firstLineMatch[1].trim() : ''
  const h1 = firstLine.match(/^#\s+(.+?)\s*#*\s*$/)
  if (h1) {
    const h1Text = h1[1].trim()
    if (!title) {
      // 没有标题时，把文首一级标题当作文章标题
      title = h1Text
      body = body.replace(/^\s*\n*#\s+[^\n]*\n?/, '\n')
      notes.push('用文首 H1 作为 title')
    } else if (h1Text === title) {
      // 正文里再放一个和标题一样的一级标题会重复，去掉；内容不同的 H1 是正文章节，保留
      body = body.replace(/^\s*\n*#\s+[^\n]*\n?/, '\n')
      notes.push('移除与标题重复的文首 H1')
    }
  }
  if (!title) {
    title = currentBase.trim()
    notes.push('补 title（取文件名）')
  }

  // ---- date / updated：保留原写法，缺了才补 ----
  const rawDate = rawField(fmText, 'date')
  const rawUpdated = rawField(fmText, 'updated')
  let date = ''
  if (DATE_RE.test(rawDate)) date = rawDate
  else if (DATE_RE.test(String(opts.date ?? '').trim())) date = String(opts.date).trim()
  else if (data.date) date = formatDate(new Date(data.date))
  if (!date) {
    date = formatLocalDate(fs.statSync(filePath).mtime)
    notes.push(`补 date（取文件修改时间 ${date.slice(0, 10)}，可自行改）`)
  } else if (opts.date) {
    notes.push(`按参数覆盖 date`)
  }

  let updated = ''
  if (DATE_RE.test(rawUpdated)) updated = rawUpdated
  else if (DATE_RE.test(String(opts.updated ?? '').trim())) updated = String(opts.updated).trim()
  else if (data.updated) updated = formatDate(new Date(data.updated))
  if (!updated) {
    updated = date
    notes.push('补 updated')
  }
  if (opts.updated) notes.push('按参数覆盖 updated')

  // ---- 未使用字段 ----
  const droppedKeys = Object.keys(data).filter((k) => !KNOWN_KEYS.includes(k) && k !== 'slug' && k !== 'category' && k !== 'tag')
  if (droppedKeys.length) {
    const legacy = droppedKeys.filter((k) => LEGACY_KEYS.includes(k))
    const others = droppedKeys.filter((k) => !LEGACY_KEYS.includes(k))
    if (others.length) notes.push(`移除未使用字段：${others.join('、')}`)
    if (legacy.length) notes.push(`移除 Hexo 遗留字段：${legacy.join('、')}`)
  }

  // ---- categories / tags：统一成列表 ----
  const rawCats = opts.categories ?? opts.category ?? data.categories ?? data.category
  const rawTags = opts.tags ?? opts.tag ?? data.tags ?? data.tag
  const categories = toList(rawCats)
  const tags = toList(rawTags)
  const isListShaped = (v) => v == null || Array.isArray(v) || String(v).includes(',')
  if (!isListShaped(data.categories ?? data.category) || !isListShaped(data.tags ?? data.tag)) {
    notes.push('分类/标签统一为列表写法')
  }
  if (opts.categories || opts.category) notes.push('按参数覆盖 categories')
  if (opts.tags || opts.tag) notes.push('按参数覆盖 tags')

  // ---- description ----
  const description = String(
    opts.description ?? data.description ?? data.excerpt ?? data.summary ?? data.abstract ?? '',
  ).trim()
  if (description && !data.description && (data.excerpt || data.summary || data.abstract)) {
    notes.push('把 excerpt/summary 统一为 description')
  }

  // ---- draft ----
  const draft = data.draft === true || data.draft === 'true'

  // ---- slug / 文件名 ----
  let slug
  if (opts.slug) {
    slug = slugify(opts.slug)
    notes.push(`slug 指定为 ${slug}`)
  } else if (data.slug) {
    slug = slugify(String(data.slug))
    if (slug !== String(data.slug).trim()) notes.push(`slug 规范化为 ${slug}`)
    notes.push('移除冗余的 slug 字段（文件名就是链接）')
  } else {
    slug = slugify(currentBase)
    if (!slug) slug = 'post'
  }
  if (slug !== currentBase) notes.push(`文件名规范为 ${slug}.md（链接 /posts/${slug}/）`)

  // ---- 正文清理 + 轻量排版 ----
  const beforeGfm = body
  body = body.replace(/[ \t]*<!--\s*GFM-TOC\s*-->[\s\S]*?<!--\s*GFM-TOC\s*-->[ \t]*\n?/g, '')
  if (body !== beforeGfm) notes.push('移除 GFM-TOC 手动目录块（站点自动生成目录）')
  const beforeFormat = body.replace(/^\n+/, '').replace(/\s+$/, '')
  body = formatBody(beforeFormat)
  if (body !== beforeFormat) notes.push('轻量排版（空行、列表符号、标题与代码块间距）')

  const fields = { title, date, updated, categories, tags, description, draft }
  const text = serialize(fields, body)
  return { text, slug, notes: [...new Set(notes)] }
}

function parseArgs(argv) {
  const opts = { files: [], all: false, write: false, check: false }
  for (const arg of argv) {
    if (arg === '--all') opts.all = true
    else if (arg === '--write') opts.write = true
    else if (arg === '--check') opts.check = true
    else if (arg === '--help' || arg === '-h') opts.help = true
    else if (arg.startsWith('--')) {
      const eq = arg.indexOf('=')
      const key = (eq === -1 ? arg.slice(2) : arg.slice(2, eq)).trim()
      const value = eq === -1 ? '' : arg.slice(eq + 1)
      if (key === 'category' || key === 'categories') opts.categories = [opts.categories, value].filter(Boolean).join(',')
      else if (key === 'tag' || key === 'tags') opts.tags = [opts.tags, value].filter(Boolean).join(',')
      else if (['title', 'slug', 'date', 'updated', 'description'].includes(key)) opts[key] = value
      else console.warn(`[normalize] 忽略未知参数 --${key}`)
    } else opts.files.push(arg)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || (!opts.all && opts.files.length === 0)) {
    console.log(`文章格式统一工具

  node scripts/normalize-post.mjs <文件...> [--write]        整理指定 md（默认只预览，不写盘）
  node scripts/normalize-post.mjs --all --check              检查现有文章是否符合统一格式
  node scripts/normalize-post.mjs --all --write              整理所有现有文章
  可选覆盖：--title= --slug= --date= --updated= --categories=a,b --tags=x,y --description=`)
    process.exitCode = opts.help ? 0 : 1
    return
  }

  const targets = opts.all
    ? fs.readdirSync(postsDir).filter((f) => f.endsWith('.md')).sort().map((f) => path.join(postsDir, f))
    : opts.files.map((f) => path.resolve(f))

  let changed = 0
  for (const file of targets) {
    if (!fs.existsSync(file)) {
      console.error(`✗ 文件不存在：${file}`)
      process.exitCode = 1
      continue
    }
    const raw = fs.readFileSync(file, 'utf8')
    const { text, slug, notes } = normalize(raw, file, opts)
    const name = path.relative(root, file) || file
    const isCompliant = text === raw && path.basename(file) === `${slug}.md`

    if (opts.check) {
      if (isCompliant) {
        console.log(`✓ ${name}`)
      } else {
        changed += 1
        console.log(`✗ ${name}`)
        for (const note of notes) console.log(`    - ${note}`)
        if (!notes.length && text !== raw) console.log('    - 与统一格式存在排版差异')
      }
      continue
    }

    if (!opts.write) {
      console.log(`===== ${name} → content/posts/${slug}.md =====`)
      if (notes.length) console.log(`// ${notes.join('；')}`)
      console.log(text)
      continue
    }

    // --write：写入 content/posts/<slug>.md，原文件在 posts 目录下且文件名不规范的会被重命名/移除
    const target = path.join(postsDir, `${slug}.md`)
    const insidePosts = path.dirname(path.resolve(file)) === path.resolve(postsDir)
    const sameFile = path.resolve(file) === path.resolve(target)
    if (!sameFile && fs.existsSync(target)) {
      console.error(`✗ ${name}：目标文件已存在，跳过（content/posts/${slug}.md）`)
      process.exitCode = 1
      continue
    }
    fs.mkdirSync(postsDir, { recursive: true })
    fs.writeFileSync(target, text)
    if (insidePosts && !sameFile) fs.unlinkSync(file)
    if (isCompliant && sameFile) {
      console.log(`✓ ${name}（已符合统一格式）`)
    } else {
      changed += 1
      console.log(`✎ ${name} → content/posts/${slug}.md`)
      for (const note of notes) console.log(`    - ${note}`)
    }
  }

  if (opts.check) {
    console.log(changed ? `\n共 ${changed} 篇文章需要整理，执行 npm run posts:fix 统一格式。` : '\n全部文章已符合统一格式。')
    if (changed) process.exitCode = 1
  }
}

main()
