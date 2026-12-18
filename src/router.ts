import type { RouteRecordRaw } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomePage },
  { path: '/page/:page(\\d+)/', name: 'home-page', component: HomePage },
  // 以下栏目页按路由懒加载，首页 bundle 只包含首页与导航、页脚
  {
    path: '/archives/',
    name: 'archives',
    component: () => import('@/pages/ArchivesPage.vue'),
    meta: { title: '归档' },
  },
  {
    path: '/categories/',
    name: 'categories',
    component: () => import('@/pages/CategoriesPage.vue'),
    meta: { title: '分类' },
  },
  {
    path: '/categories/:name/',
    name: 'category',
    component: () => import('@/pages/CategoryPage.vue'),
    meta: { title: '分类' },
  },
  {
    path: '/categories/:name/page/:page(\\d+)/',
    name: 'category-page',
    component: () => import('@/pages/CategoryPage.vue'),
    meta: { title: '分类' },
  },
  {
    path: '/tags/',
    name: 'tags',
    component: () => import('@/pages/TagsPage.vue'),
    meta: { title: '标签' },
  },
  {
    path: '/tags/:name/',
    name: 'tag',
    component: () => import('@/pages/TagPage.vue'),
    meta: { title: '标签' },
  },
  {
    path: '/tags/:name/page/:page(\\d+)/',
    name: 'tag-page',
    component: () => import('@/pages/TagPage.vue'),
    meta: { title: '标签' },
  },
  {
    path: '/about/',
    name: 'about',
    component: () => import('@/pages/NavPage.vue'),
    meta: { title: '导航' },
  },
  // 文章详情页按路由懒加载（Markdown 管线 / 代码高亮 / KaTeX 只在进入文章时加载）
  {
    path: '/posts/:slug/',
    name: 'post',
    component: () => import('@/pages/PostPage.vue'),
    meta: { title: '文章' },
  },
  // 独立的 /404 路由用于 SSG 预渲染（通配路由会被 includedRoutes 过滤），构建后复制为 dist/404.html
  { path: '/404', name: 'not-found-static', component: NotFoundPage, meta: { title: '页面未找到' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage, meta: { title: '页面未找到' } },
]
