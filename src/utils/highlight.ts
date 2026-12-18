// 代码高亮（只用 highlight.js，按需注册常用语言，禁止全量 import 所有语言）
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import csharp from 'highlight.js/lib/languages/csharp'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import go from 'highlight.js/lib/languages/go'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import scss from 'highlight.js/lib/languages/scss'
import shell from 'highlight.js/lib/languages/shell'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

const registered: Record<string, Parameters<typeof hljs.registerLanguage>[1]> = {
  bash,
  c,
  cpp,
  csharp,
  css,
  diff,
  go,
  java,
  javascript,
  json,
  markdown,
  python,
  rust,
  scss,
  shell,
  sql,
  typescript,
  xml,
  yaml,
}

for (const [name, language] of Object.entries(registered)) {
  hljs.registerLanguage(name, language)
}

// JSX 按 JavaScript 语法高亮（Hexo 旧文章多篇使用 ```jsx 围栏）
hljs.registerAliases(['jsx'], { languageName: 'javascript' })

const PLAIN_LANGS = new Set(['text', 'txt', 'plain', 'plaintext', 'none'])

// 未标注语言时只在这些常用语言里做自动检测，避免短片段被猜成冷门语言
const AUTO_DETECT_SUBSET = [
  'javascript',
  'typescript',
  'xml',
  'css',
  'scss',
  'json',
  'bash',
  'python',
  'sql',
  'yaml',
  'markdown',
]

export interface HighlightedCode {
  /** highlight.js 输出的 HTML（已转义，可直接 v-html） */
  html: string
  language: string
  label: string
  autoDetected: boolean
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * 高亮一段代码。
 * 仅在代码围栏没有标注语言时才自动检测（且只在已注册的常用语言范围内）。
 */
export function highlightCode(code: string, rawLang?: string): HighlightedCode {
  const requested = (rawLang || '').trim().split(/\s+/)[0]?.toLowerCase() || ''

  if (!requested) {
    if (!code.trim()) {
      return { html: escapeHtml(code), language: 'plaintext', label: '纯文本', autoDetected: false }
    }
    const result = hljs.highlightAuto(code, AUTO_DETECT_SUBSET)
    const detected = result.language || ''
    const label = detected ? hljs.getLanguage(detected)?.name || detected : '纯文本'
    return {
      html: result.value,
      language: detected || 'plaintext',
      label,
      autoDetected: true,
    }
  }

  if (PLAIN_LANGS.has(requested)) {
    return { html: escapeHtml(code), language: 'plaintext', label: '纯文本', autoDetected: false }
  }

  const definition = hljs.getLanguage(requested)
  if (!definition) {
    // 标注了语言但不在按需注册集合里：不高亮、不自动检测，按纯文本展示
    return { html: escapeHtml(code), language: requested, label: rawLang?.trim() || requested, autoDetected: false }
  }

  const result = hljs.highlight(code, { language: requested, ignoreIllegals: true })
  return {
    html: result.value,
    language: requested,
    label: requested === 'jsx' ? 'JSX' : definition.name || requested,
    autoDetected: false,
  }
}

/**
 * 把高亮后的 HTML 按行拆分并平衡行内 span（多行注释/字符串等跨行 token 不会断标签）。
 */
export function splitHighlightLines(html: string): string[] {
  const source = html.endsWith('\n') ? html.slice(0, -1) : html
  const lines: string[] = []
  const openTags: string[] = []
  let current = ''
  const tagPattern = /(<span\b[^>]*>|<\/span>)|([^<]+)/g

  const closeOpenTags = () => openTags.slice().reverse().map(() => '</span>').join('')
  const reopenTags = () => openTags.join('')

  let match: RegExpExecArray | null
  while ((match = tagPattern.exec(source))) {
    if (match[1]) {
      const tag = match[1]
      current += tag
      if (tag.startsWith('</')) openTags.pop()
      else openTags.push(tag)
    } else if (match[2]) {
      const parts = match[2].split('\n')
      for (let i = 0; i < parts.length; i += 1) {
        current += parts[i]
        if (i < parts.length - 1) {
          lines.push(current + closeOpenTags())
          current = reopenTags()
        }
      }
    }
  }
  lines.push(current)
  return lines
}
