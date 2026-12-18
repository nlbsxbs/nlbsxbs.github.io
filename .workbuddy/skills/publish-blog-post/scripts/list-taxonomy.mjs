// 打印站点分类表（content/categories.json）与现有文章用过的标签，供发布 skill 判断分类和复用标签。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

// 本脚本位于 .workbuddy/skills/publish-blog-post/scripts/，往上 4 层是项目根目录
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const categoriesPath = path.join(root, 'content/categories.json')
const postsDir = path.join(root, 'content/posts')

function main() {
  if (!fs.existsSync(categoriesPath)) {
    console.error(`未找到 ${categoriesPath}`)
    process.exitCode = 1
    return
  }
  const { categories = [] } = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'))
  console.log(`分类表（content/categories.json，共 ${categories.length} 个，只能选其中 1 个）：`)
  for (const item of categories) {
    console.log(`- ${item.name}：${item.description || ''}`)
  }

  const tagCount = new Map()
  const catCount = new Map()
  if (fs.existsSync(postsDir)) {
    for (const file of fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'))) {
      try {
        const { data } = matter(fs.readFileSync(path.join(postsDir, file), 'utf8'))
        const tags = Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : []
        const cats = Array.isArray(data.categories) ? data.categories : data.categories ? [data.categories] : []
        for (const t of tags) tagCount.set(String(t), (tagCount.get(String(t)) || 0) + 1)
        for (const c of cats) catCount.set(String(c), (catCount.get(String(c)) || 0) + 1)
      } catch {
        // 单篇解析失败不影响整体输出
      }
    }
  }

  const fmt = (map) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([k, v]) => `${k}(${v})`)
      .join('、') || '（暂无）'

  console.log('\n现有文章已用过的标签（可优先复用）：')
  console.log(fmt(tagCount))
  console.log('\n现有文章已用过的分类（核对是否都还在 categories.json 中）：')
  console.log(fmt(catCount))
}

main()
