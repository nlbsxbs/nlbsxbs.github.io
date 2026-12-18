import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import { routes } from './router'
import './styles/tokens.css'
import './styles/base.css'

export const createApp = ViteSSG(
  App,
  {
    routes,
    // 让 SSR（memory history）与客户端（web history）共用同一个部署 base，
    // 否则子路径部署时预渲染 HTML 里的 RouterLink href 会缺少 /repo/ 前缀
    base: import.meta.env.BASE_URL,
    // 带 hash 时跳到对应区块（如归档页月份锚点），预留 64px 避开 sticky 导航。
    // 页面切换有 out-in 淡入淡出，目标元素可能晚于路由确认出现，故轮询等待挂载。
    scrollBehavior: (to, _from, savedPosition) => {
      if (savedPosition) return savedPosition
      if (!to.hash) return { top: 0 }
      const id = decodeURIComponent(to.hash.slice(1))
      return new Promise((resolve) => {
        let tries = 0
        const find = () => {
          const el = document.getElementById(id)
          if (el) {
            resolve({ el: `#${CSS.escape(id)}`, top: 64 })
          } else if (tries++ < 20) {
            setTimeout(find, 25)
          } else {
            resolve({ top: 0 })
          }
        }
        find()
      })
    },
  },
  ({ router }) => {
    // 进入文章路由前按 slug 懒加载原文并渲染，保证 SSG 预渲染与客户端首屏同步 hydrated
    router.beforeEach(async (to) => {
      if (to.name !== 'post' || typeof to.params.slug !== 'string') return
      const { ensurePostRendered } = await import('@/utils/markdown')
      await ensurePostRendered(to.params.slug)
    })
  },
)
