import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

// 基础页面路由（/404 用于 SSG 预渲染 404 页，构建后由 postbuild 复制为 dist/404.html）
const staticRoutes = ['/', '/archives/', '/categories/', '/tags/', '/about/', '/404']

interface PostsMetaFile {
  posts?: Array<{ slug?: string }>
  categories?: Array<{ name?: string; count?: number }>
  tags?: Array<{ name?: string; count?: number }>
}

/**
 * 预渲染路由全部由构建期元数据生成：
 * 首页及分页、每篇文章、分类 / 标签总览与详情及其分页、固定栏目页、/404。
 */
function buildRoutes(): string[] {
  let meta: PostsMetaFile = {}
  try {
    meta = JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'src/generated/posts-meta.json'), 'utf8'),
    ) as PostsMetaFile
  } catch {
    return [...staticRoutes]
  }
  let pageSize = 5
  try {
    const site = JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'src/config/site.json'), 'utf8'),
    ) as { pageSize?: number }
    if (typeof site.pageSize === 'number' && site.pageSize >= 1) pageSize = Math.floor(site.pageSize)
  } catch {
    /* 使用默认每页 5 篇 */
  }

  const routes = [...staticRoutes]
  const addPaginated = (basePath: string, count: number) => {
    const totalPages = Math.ceil(count / pageSize)
    for (let page = 2; page <= totalPages; page += 1) {
      routes.push(`${basePath}page/${page}/`)
    }
  }

  const posts = meta.posts || []
  for (const post of posts) {
    if (typeof post.slug === 'string' && post.slug) {
      routes.push(`/posts/${encodeURIComponent(post.slug)}/`)
    }
  }
  addPaginated('/', posts.length)

  for (const [prefix, items] of [
    ['categories', meta.categories || []],
    ['tags', meta.tags || []],
  ] as const) {
    for (const item of items) {
      if (typeof item.name !== 'string' || !item.name) continue
      // 这里用未编码的中文名生成路由，让 vite-ssg 输出 dist/categories/<中文名>/index.html；
      // HTTP 服务器会把请求 URL 里的 %E5%89%8D%E7%AB%AF 解码成中文目录，若产物目录名是 %XX 字面量则直接访问会 404
      const basePath = `/${prefix}/${item.name}/`
      routes.push(basePath)
      addPaginated(basePath, typeof item.count === 'number' ? item.count : 0)
    }
  }
  return routes
}

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  ssgOptions: {
    dirStyle: 'nested',
    includedRoutes: () => buildRoutes(),
  },
})
