# 网站结构与二次开发指南

这份文档回答一个问题：**以后想改什么、加什么功能，应该动哪些文件。**

本站是纯 Vue 3 静态站点，没有 Hexo、EJS/Pug 模板、Stylus 预处理，也没有隐藏的生成魔法；所有页面都是 `src/pages/` 和 `src/components/` 里的 `.vue` 文件，样式是普通 CSS（带 CSS 变量）。文章仍以 Markdown 存放在 `content/posts/`，构建时由脚本生成索引并预渲染成 HTML。

---

## 1. 技术栈分工

| 部分 | 用到的技术 | 位置 |
| --- | --- | --- |
| 页面框架 | Vue 3 `<script setup lang="ts">` + vue-router | `src/pages/`、`src/components/` |
| 预渲染 | vite-ssg（每页输出独立 HTML） | `src/main.ts`、`vite.config.ts` |
| 构建 | Vite 8 | `vite.config.ts`、`package.json` |
| 文章渲染 | markdown-it + markdown-it-footnote + KaTeX 插件 | `src/utils/markdown.ts` |
| 代码高亮 | highlight.js（按需注册语言） | `src/utils/highlight.ts` |
| 搜索 | FlexSearch + pinyin-pro | `src/composables/useSearch.ts`、`SearchModal.vue` |
| 样式 | 原生 CSS + CSS 变量 | `src/styles/` |
| 内容管线 | Node 脚本 | `scripts/` |

---

## 2. 一次构建发生了什么

```
content/posts/*.md
        │  scripts/build-content.mjs（npm run dev / build 前自动执行）
        ├──► src/generated/posts-meta.json   文章元数据、分类/标签计数、归档分组
        └──► public/search-index.json        搜索索引（纯文本 + 拼音全拼 + 首字母）
                    │
                    ├─ vite.config.ts  buildRoutes()  根据元数据生成全部预渲染路由
                    ├─ 页面组件通过 src/utils/posts.ts 读取元数据（列表、统计、相关文章…）
                    └─ 文章正文：进入文章页时才按 slug 懒加载对应 md 并渲染（markdown.ts）
                    ▼
        vite-ssg build ──► dist/**/index.html（每篇文章、每个分类/标签、每个分页都是独立 HTML）
                    │  scripts/postbuild.mjs
                    ├──► dist/404.html    （复制自预渲染的 /404 页面）
                    ├──► dist/rss.xml     （由元数据 + site.json + VITE_BASE 生成）
                    └──► dist/sitemap.xml
                    │  npm run verify → scripts/verify-dist.mjs 校验产物
                    ▼
                  部署 dist/
```

要点：

- 文章数量、分类、标签、归档、分页路由**全部自动生成**，不需要手动维护路由表；新增文章只加 `.md` 文件。
- `src/generated/posts-meta.json`、`public/search-index.json`、`dist/` 是构建产物，已在 `.gitignore` 中，**不要手改**。
- 文章正文不进入首页/列表的 JS 包，只有打开某篇文章时才加载那一个 md 文件（`markdown.ts` 里的 `import.meta.glob`）。

---

## 3. 目录与文件职责

### 3.1 内容与配置

| 路径 | 作用 |
| --- | --- |
| `content/posts/*.md` | 所有文章（唯一源头），格式见 README |
| `content/POST-TEMPLATE.md` | 新文章统一格式模板（不在 posts 下，不参与构建） |
| `content/categories.json` | 固定分类表（`name` + `description`），发布技能只从表里选 1 个分类；可直接增改 |
| `content/drafts/` | 草稿暂存目录，不参与构建，整理后会被移入 `content/posts/` |
| `content/pages/nav.md` | 导航页（`/about/`）的正文 |
| `public/images/` | 头像、文章配图等静态图片 |
| `public/search-index.json` | 生成产物，勿改 |
| `src/config/site.json` | 站点名、简介、siteUrl、头像、每页篇数、资料卡信息、导航、社交链接、许可、页脚 |
| `src/config/site.ts` | `site.json` 的类型定义与 `isExternal` 辅助函数 |

### 3.2 逻辑与工具

| 路径 | 作用 |
| --- | --- |
| `src/utils/url.ts` | 路径助手：`withBase`（补部署子路径）、`absoluteUrl`、`postPath`、`categoryPath`、`tagPath`、`paginatedPath`、`pageSize` |
| `src/utils/posts.ts` | 读取文章元数据并提供查询：`posts`、`categories`、`tags`、`archives`、`stats`、`findPostBySlug`、`getPostsByCategory`、`getPostsByTag`、`getRelatedPosts`（相关文章评分）、`getPostNeighbors`（上一篇/下一篇） |
| `src/utils/markdown.ts` | Markdown 管线：去 frontmatter、兼容 Hexo 公式与 `>folded` 写法、生成标题 id、拆分「HTML 片段 / 顶层代码块」、链接和图片补 base、标题锚点按钮 |
| `src/utils/highlight.ts` | 代码高亮；注册了哪些语言、`jsx` 别名、无语言时自动检测范围 |
| `src/utils/clipboard.ts` | 复制到剪贴板（代码复制、标题锚点复制） |
| `src/composables/useTheme.ts` | 深浅主题状态、localStorage 记忆、跟随系统 |
| `src/composables/useSearchState.ts` | 搜索弹层开关状态（`openSearch` / `toggleSearch` / `searchOpen`） |
| `src/composables/useSearch.ts` | 搜索索引加载、FlexSearch 查询、结果分组与命中片段、拼音与首字母匹配 |

### 3.3 入口与路由

| 路径 | 作用 |
| --- | --- |
| `index.html` | HTML 外壳：默认 `<title>`、`<meta description>`、favicon、字体、首屏前应用主题的内联脚本 |
| `src/main.ts` | ViteSSG 入口：注册路由、部署 `base`、`scrollBehavior`（含归档页锚点）、文章路由守卫（进入文章前渲染正文） |
| `src/App.vue` | 全局骨架：导航栏、`RouterView` 页面过渡、页脚、回到顶部、搜索弹层、全局快捷键 `Ctrl/⌘+K` 与 `/` |
| `src/router.ts` | 路由表（静态栏目 + 文章/分类/标签/分页动态路由 + 404 通配） |
| `vite.config.ts` | Vite 配置、`@` 别名、`VITE_BASE`、`ssgOptions.includedRoutes` 的 `buildRoutes()`（决定哪些页面被预渲染） |
| `src/layouts/DefaultLayout.vue` | 三栏骨架、左右栏默认内容、响应式断点 |

### 3.4 页面（`src/pages/`）

| 文件 | 路由 | 说明 |
| --- | --- | --- |
| `HomePage.vue` | `/`、`/page/:page/` | 首页文章列表、分页、空状态 |
| `ArchivesPage.vue` | `/archives/` | 按年月分组的归档，月份带 `id="archive-YYYY-MM"` 供侧栏定位 |
| `CategoriesPage.vue` | `/categories/` | 全部分类及计数 |
| `CategoryPage.vue` | `/categories/:name/`、`.../page/:page/` | 某分类下的文章与分页 |
| `TagsPage.vue` | `/tags/` | 全部标签及计数 |
| `TagPage.vue` | `/tags/:name/`、`.../page/:page/` | 某标签下的文章与分页 |
| `NavPage.vue` | `/about/` | 导航页，正文来自 `content/pages/nav.md` |
| `PostPage.vue` | `/posts/:slug/` | 文章详情：标题/meta/分类、正文与代码块、许可、文末标签、上下篇、右栏目录、相关文章、灯箱、阅读进度条、Toast |
| `NotFoundPage.vue` | `/404` 及未匹配路径 | 404 页面 |

### 3.5 组件（`src/components/`）

| 分组 | 文件 | 说明 |
| --- | --- | --- |
| 全局 | `AppNavbar.vue` | 顶部导航：桌面菜单、搜索/主题/GitHub 按钮；≤768px 的汉堡按钮与右侧抽屉（焦点陷阱、滚动锁、各类关闭、路由变化自动关闭） |
| 全局 | `AppFooter.vue` | 页脚 |
| 全局 | `BackToTop.vue` | 滚动超过 400px 出现的回到顶部按钮 |
| 全局 | `SearchModal.vue` | 搜索弹层 UI、输入防抖、键盘上下选择/回车跳转/Esc 关闭、结果分组高亮 |
| 全局 | `AppIcon.vue` | 内置 SVG 图标（`github`、`search`、`moon`、`sun`、`location`、`mail`、`x`、`rss`、`globe`、`menu`、`archive`、`folder`、`tag`、`compass`、`home`、`arrow-up`、`check` 等） |
| 侧栏 | `SidebarWidget.vue` | 侧栏卡片外壳（标题 + 内容插槽） |
| 侧栏 | `ProfileCard.vue` | 个人资料卡（桌面竖排 / ≤768px 横向紧凑布局） |
| 侧栏 | `CategoriesCard.vue` | 分类列表卡片 |
| 侧栏 | `ArchivesCard.vue` | 归档列表卡片（链接到 `/archives/#archive-YYYY-MM`） |
| 侧栏 | `TagsCard.vue` | 标签云卡片 |
| 侧栏 | `RecentPostsCard.vue` | 最新 5 篇文章 |
| 文章 | `PostCard.vue` | 首页/分类/标签/相关文章共用的文章卡片 |
| 文章 | `Pagination.vue` | 分页条 |
| 文章 | `CodeBlock.vue` | 代码块：语言标签、标题、折叠/展开、复制按钮、行号与横向滚动 |
| 文章 | `TableOfContents.vue` | 目录：桌面右栏卡片（`variant="card"`）与移动端悬浮按钮/面板（`variant="floating"`），滚动高亮当前标题 |
| 文章 | `ReadingProgress.vue` | 顶部阅读进度条 |
| 文章 | `ImageLightbox.vue` | 图片灯箱（Esc / 点击遮罩关闭） |
| 文章 | `PostNav.vue` | 上一篇 / 下一篇 |
| 文章 | `RelatedPosts.vue` | 相关文章（0 篇时不渲染） |

### 3.6 样式（`src/styles/`）

| 文件 | 作用 |
| --- | --- |
| `tokens.css` | 全站设计变量：浅色/深色两套 `--bg`、`--card`、`--text`、`--brand`、`--pink`、`--border`、`--shadow-*`、`--radius`、`--z-modal` 等。**改配色、圆角、阴影只改这里** |
| `base.css` | reset、全局排版、卡片/按钮/徽章/表单、容器与栅格、通用工具类、页面过渡 |
| `markdown.css` | 文章正文排版：标题、段落、列表、引用、表格横向滚动、行内代码、图片、脚注、KaTeX 间距、代码块样式、标题锚点按钮等 |

### 3.7 脚本（`scripts/`）

| 文件 | 作用 |
| --- | --- |
| `build-content.mjs` | 扫描 `content/posts/*.md`（`gray-matter` 解析 frontmatter）→ 生成 `posts-meta.json` 与 `search-index.json`；同时负责去重、摘要、字数、阅读时长、拼音字段；`posts[].file` 记录源文件名，供 `markdown.ts` 在 slug 与文件名不一致时找源文件 |
| `normalize-post.mjs` | 文章格式统一工具（`npm run posts:check` / `npm run posts:fix`）：补 title/date/updated、清 Hexo 遗留字段与 GFM-TOC、分类标签转列表、按 slug 规范并重命名文件 |
| `postbuild.mjs` | 构建后：复制 `dist/404.html`、生成 `dist/rss.xml`、`dist/sitemap.xml` |
| `verify-dist.mjs` | 校验 `dist/`：基础文件、文章页、分类/标签页、RSS、sitemap、站内链接与资源等；失败退出码非 0（`npm run verify`） |
| `screenshot.mjs` | 本地截图辅助脚本（开发期用） |

发布文章技能：`.workbuddy/skills/publish-blog-post/SKILL.md`（读 `content/categories.json` 选 1 个分类、提炼 1–3 个标签和摘要、轻量排版 → 调用 `normalize-post.mjs --write` 写入并校验）；辅助脚本 `scripts/list-taxonomy.mjs` 打印分类表与已有标签。

---

## 4. 常见改动速查表

| 我想改…… | 改哪里 |
| --- | --- |
| 站点名、标题、简介、头像、`siteUrl`、每页文章数、资料卡、导航菜单、社交链接、许可、页脚 | `src/config/site.json`（类型见 `src/config/site.ts`）；默认 `<title>`/`<meta>`/favicon 同步改 `index.html` |
| 配色、字体、圆角、阴影、深色模式颜色 | `src/styles/tokens.css`（浅色在 `:root`，深色在 `html[data-theme='dark']`） |
| 全站基础排版、卡片、按钮、容器宽度、页面过渡 | `src/styles/base.css` |
| 文章正文排版、引用、表格、脚注、公式、代码块外观 | `src/styles/markdown.css`（代码块结构样式在 `CodeBlock.vue`） |
| 三栏比例、左右栏卡片顺序、响应式断点（1288px / 768px） | `src/layouts/DefaultLayout.vue`（全站页面间距与移动端断点在 `App.vue`、`base.css`） |
| 顶部导航、移动端汉堡抽屉、主题切换按钮、GitHub 按钮 | `src/components/AppNavbar.vue` |
| 导航栏/侧栏用到的图标 | `src/components/AppIcon.vue` |
| 首页文章卡片样式 | `src/components/PostCard.vue` |
| 首页列表与分页逻辑 | `src/pages/HomePage.vue`、`src/components/Pagination.vue` |
| 文章页结构（标题、meta、正文、许可、标签、上下篇、右栏目录、相关文章） | `src/pages/PostPage.vue` 及对应子组件 |
| 文章底部「版权许可」开关与名称 | `site.json` 的 `license`；显示逻辑在 `PostPage.vue` |
| 文末标签区 | `PostPage.vue` 的 `.article-tags` 区块 |
| 归档页分组 / 侧栏归档跳转 | `src/pages/ArchivesPage.vue`、`src/components/ArchivesCard.vue`（月份 `id` 规则 `archive-YYYY-MM`） |
| 分类 / 标签总览与详情页 | `CategoriesPage.vue`、`CategoryPage.vue`、`TagsPage.vue`、`TagPage.vue`、`CategoriesCard.vue`、`TagsCard.vue` |
| 导航页内容 / 版式 | 内容 `content/pages/nav.md`；版式 `src/pages/NavPage.vue` |
| 相关文章的推荐规则 | `src/utils/posts.ts` 的 `getRelatedPosts`（默认同标签 +2、同分类 +1，取前 3，同分日期新的优先） |
| 上一篇 / 下一篇文章方向 | `src/utils/posts.ts` 的 `getPostNeighbors`（上一篇=更早、下一篇=更晚） |
| 搜索匹配规则、结果条数、分组、摘要片段 | `src/composables/useSearch.ts`、`src/components/SearchModal.vue` |
| 搜索索引里放哪些字段 / 拼音 | `scripts/build-content.mjs` 末尾 `searchIndex` 部分（同时更新 `useSearch.ts` 的 `SearchDoc`） |
| 代码高亮支持的语言 | `src/utils/highlight.ts`（见 5.6） |
| Markdown 支持的语法、标题 id 规则、锚点按钮 | `src/utils/markdown.ts` |
| 首屏主题判断、默认字体、favicon | `index.html` |
| 主题切换与记忆逻辑 | `src/composables/useTheme.ts` |
| 页面路由 | `src/router.ts`；新增独立页面还要加到 `vite.config.ts` 的 `staticRoutes`（见 5.1） |
| 预渲染包含哪些页面 | `vite.config.ts` 的 `buildRoutes()` |
| RSS / sitemap 内容 | `scripts/postbuild.mjs` |
| 构建产物校验项 | `scripts/verify-dist.mjs` |
| 部署相关（`VITE_BASE`、`siteUrl`） | `vite.config.ts`、`src/config/site.json`、`scripts/postbuild.mjs`、README 第三节 |

---

## 5. 实战：加一个新东西

改完后统一执行：

```bash
npm run typecheck && npm run build && npm run verify
```

### 5.1 加一个独立页面（例：友链页 `/friends/`）

1. 新建 `src/pages/FriendsPage.vue`，套用现有页面结构：

```vue
<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { absoluteUrl } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

useHead({
  title: `友链 · ${site.name}`,
  meta: [
    { name: 'description', content: '友情链接' },
    { property: 'og:title', content: `友链 · ${site.name}` },
    { property: 'og:description', content: '友情链接' },
    { property: 'og:url', content: absoluteUrl('/friends/') },
  ],
  link: [{ rel: 'canonical', href: absoluteUrl('/friends/') }],
})
</script>

<template>
  <DefaultLayout>
    <article class="card page-card">
      <h1 class="page-title">友链</h1>
      <!-- 页面内容 -->
    </article>
  </DefaultLayout>
</template>
```

2. 在 `src/router.ts` 的 `routes` 里加一条（栏目页都懒加载）：

```ts
{
  path: '/friends/',
  name: 'friends',
  component: () => import('@/pages/FriendsPage.vue'),
  meta: { title: '友链' },
},
```

3. 在 `vite.config.ts` 的 `staticRoutes` 里加上 `'/friends/'`。**这一步不做的话，构建产物里没有这个页面，静态托管直接访问会 404。**
4. 想出现在顶部导航：在 `src/config/site.json` 的 `nav` 里加 `{ "label": "友链", "to": "/friends/" }`。
5. 如果只是纯 Markdown 内容，可以不写 Vue 页面：仿照 `NavPage.vue` 读取一个 `content/pages/xxx.md`，或者直接用现有 `NavPage.vue` 的写法新建一个通用 Markdown 页面组件。步骤 2、3 仍然需要。

### 5.2 在侧栏加一张卡片

1. 新建组件（外层用 `SidebarWidget` 统一标题样式）：

```vue
<script setup lang="ts">
import SidebarWidget from './SidebarWidget.vue'
</script>

<template>
  <SidebarWidget title="我的卡片">
    <p>内容</p>
  </SidebarWidget>
</template>
```

2. 放进侧栏：
   - 全站都显示：在 `src/layouts/DefaultLayout.vue` 的默认 `#left` 或 `#right` 插槽里加；
   - 只在某些页面显示：在对应页面的 `<DefaultLayout>` 里用 `<template #left>` 自己排列卡片（参考 `PostPage.vue` 的 `#right`）。

### 5.3 文章页加一个区块，或新增 frontmatter 字段

- 只展示已有数据：在 `src/components/` 新建组件，挂到 `PostPage.vue` 里；数据从 `post`（`PostMeta`）取。
- 新增 frontmatter 字段（例如 `sticky: true`）需要三处配合：
  1. `scripts/build-content.mjs` 的 `posts.push({ ... })` 里把字段放进元数据；
  2. `src/utils/posts.ts` 的 `PostMeta` 接口补上类型；
  3. 在页面/组件里使用；若也要被搜索，更新 `searchIndex` 与 `useSearch.ts`。
- 新增查询/排序逻辑（例如置顶排序）写在 `src/utils/posts.ts`，页面只消费结果。

### 5.4 新增图标

`src/components/AppIcon.vue` 里，除了 `github` 是 `fill="currentColor"` 的 16×16 实心图标外，其余都是 24×24、`stroke="currentColor"` 的线性图标（`stroke-width="1.8"`，圆角端点）。加一个 `<template v-else-if="name === 'xxx'">` 填 `path` / `circle` 等即可，用法：`<AppIcon name="xxx" />`。社交图标的名字在 `site.json` 的 `social[].icon` 里引用。

### 5.5 修改 Markdown 渲染

- 通用 Markdown 行为集中在 `src/utils/markdown.ts`：`md.renderer.rules.*` 控制链接、图片、表格包裹、标题锚点；`renderMarkdown()` 负责把 token 拆成「HTML 片段 / 代码块」。
- 正文元素样式在 `src/styles/markdown.css`，代码块组件在 `src/components/CodeBlock.vue`。
- KaTeX 样式只在 `PostPage.vue` 里引入（不要挪到全局，否则首页 CSS 会白白变大）。
- 标题 id 规则（`createHeadingIdGenerator`）同时被目录（`headings`）和锚点按钮使用，改动时两边要一致。

### 5.6 新增代码高亮语言

`src/utils/highlight.ts` 按需注册，不引入全量语言包。以 `kotlin` 为例：

```ts
import kotlin from 'highlight.js/lib/languages/kotlin'
// 加到 registered 对象：
const registered = {
  // ...
  kotlin,
}
```

然后重新构建；`json`、`bash` 等别名由 highlight.js 语言定义自带。如果新语言希望参与「未标注语言时的自动检测」，还要加进 `AUTO_DETECT_SUBSET`。

### 5.7 链接、路径与部署子路径

- 组件模板里跳站内页面用 `<RouterLink to="/archives/">`（`to` 写路由路径，**不要**自己加仓库前缀，路由会自动处理 base）。
- 原生 `href` / `src` 等硬编码站内绝对路径时，用 `withBase('/images/a.png')`（`src/utils/url.ts`）；Markdown 正文里的 `/images/...` 和站内链接在渲染时已自动补 base。
- 生成类型文章/标签链接用 `postPath(slug)`、`categoryPath(name)`、`tagPath(name)`、`paginatedPath(base, page)`。
- canonical、og:url、RSS、sitemap 用 `absoluteUrl(path)`（或 `postbuild.mjs` 里的 `absUrl`）。
- 预渲染路由里的中文分类/标签名在 `vite.config.ts` 中保持**未编码**（如 `/categories/前端/`），否则输出目录会变成 `%E5%89%8D%E7%AB%AF` 导致直接访问 404；文章 slug 建议只用英文数字短横线。

### 5.8 分页相关

每页篇数由 `site.json` 的 `pageSize` 决定，以下位置都会自动跟随：

- 页面：`src/utils/url.ts` 的 `pageSize()`
- 预渲染路由：`vite.config.ts` 的 `buildRoutes()`
- RSS/sitemap 与校验：`scripts/postbuild.mjs`、`verify-dist.mjs`

如果改分页 URL 规则，要同时改 `paginatedPath`、`router.ts` 里的 `page/:page(\d+)/` 路由、`vite.config.ts` 的 `addPaginated`、`postbuild.mjs` 的分页 URL 生成，以及 `verify-dist.mjs` 的对应断言。

---

## 6. 约定与常见坑

- **不要手改生成文件**：`src/generated/posts-meta.json`、`public/search-index.json`、`dist/` 均由脚本生成。
- **颜色不要写死**：组件样式里一律用 `var(--brand)`、`var(--card)`、`var(--border)` 这类变量；新增颜色先在 `tokens.css` 的浅色和深色两块都定义，否则深色模式会出错。
- **新增文章目录层级**：只扫描 `content/posts/` 顶层 `.md`，子目录里的不会被识别。
- **dev 运行中新增/删除文章**：索引只在 `predev` / `prebuild` 时生成；重启 `npm run dev`，或先执行一次 `node scripts/build-content.mjs`。
- **slug 不要重复**：多篇文章同 slug 会互相覆盖页面；改 slug 等于改文章链接。统一规范是「文件名 = slug」，`markdown.ts` 通过元数据 `file` 字段兜底，frontmatter 写了不同 slug 也能加载正文，但会出现文件名与链接不一致，建议 `npm run posts:check` 检查。
- **根路径与子路径**：任何站内链接都不要硬编码仓库名；部署子路径只通过环境变量 `VITE_BASE` 控制，`siteUrl` 配成带子路径的完整地址。切换 `VITE_BASE` 后要重新 `build` 并 `verify`。
- **预渲染路由**：新增固定页面忘记加到 `vite.config.ts` 的 `staticRoutes` 是最常见的疏漏；`npm run verify` 会检查部分页面与链接，但新页面自己的 URL 最好手动确认一下 `dist/` 下有对应 `index.html`。
- **无障碍与移动端**：弹层/抽屉类新组件要处理 `role="dialog"`、`aria-modal`、Esc 关闭、焦点归还、打开时锁 body 滚动；样式遵循 `prefers-reduced-motion`（base.css 已有全局兜底，自定义过渡需自行处理）。
- **组件写法**：统一 `<script setup lang="ts">`，组件 PascalCase，页面以 `Page.vue` 结尾；`@/` 指向 `src/`；样式用 `<style scoped>`，全局样式才放 `src/styles/`。
- **不要新增未使用的依赖**：项目保持静态输出，不引入需要服务端的框架或运行时。

---

## 7. 修改后的检查清单

```bash
npm run typecheck   # 类型 0 错误
npm run build       # 构建并生成 404 / rss / sitemap
npm run verify      # 产物校验通过
npm run preview     # http://localhost:4173/ 人工点一遍
```

改了路由、分页、分类/标签、链接或部署相关时，再额外检查：

1. `dist/` 下对应路径存在 `index.html`；
2. 页面里的站内链接没有 404、没有缺少 base 前缀；
3. 深色模式下新增样式颜色正常；
4. 手机宽度（如 390×844）无横向滚动，抽屉/弹层可正常开合；
5. 若改了 `siteUrl` / `VITE_BASE`，抽查 `dist/rss.xml`、`dist/sitemap.xml` 和页面 `canonical` 里的域名与路径是否正确。

---

## 8. 以后让 AI 改功能时

把这份文档和 `README.md` 一起提供给 AI 即可。常见的需求可以直接指明范围，例如：

- 「在右栏加一个标签云卡片」→ 说清放 `DefaultLayout.vue` 的 `#right` 还是某页面
- 「文章页加一个阅读数」→ 需要说明数据来源（本项目是纯静态，没有后端）
- 「换一套配色」→ 只改 `src/styles/tokens.css`
- 「加一个留言板」→ 静态站本身没有后端，需要先决定用第三方评论系统还是云服务，再决定动 `PostPage.vue` 与部署方式


---

## 9. 日常发文章固定流程（快路径）

**只改文章内容（`content/posts/*.md`、`public/images/*`）时**：不跑本地构建，一次 push 上线。

```bash
git add content/posts public/images
git commit -m "post: 文章标题"
git push
```

- 推送到 `master` 后由 `.github/workflows/deploy.yml` 在 GitHub Actions 云端执行 `npm ci` → `npm run build`（含 `build-content` 重新生成元数据/搜索索引与 vite-ssg 预渲染）→ `npm run verify` → 上传并发布，通常 1–3 分钟。
- 已在仓库 Settings → Pages 将 Source 设为 **GitHub Actions**（`build_type: workflow`），不会再出现旧的分支 Jekyll 构建。
- 不要为同一次改动做多次文档提交/重复 push；推送后看一次 Actions 结果即可。
- 需要看本地效果时才运行 `npm run dev` 或 `npm run build && npm run preview`。
- 推送凭据已由本机 Git Credential Manager 保存，免登录。

**改了代码或配置（`src/`、`scripts/`、`vite.config.ts`、`src/config/site.json` 等）时**：推送前先本地自检，再提交推送。

```bash
npm run typecheck && npm run build && npm run verify
git add -A
git commit -m "feat/fix: ..."
git push
```
