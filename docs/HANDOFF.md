# HANDOFF —— 阶段 1 已完成，新对话从这里接手

> 本文件由上一会话（DailyChat 工作区）写下：按 `docs/kickoff-prompt.md` 的约定，在 `MyAiBlogManage` 里完成了阶段 1（工程骨架 + 内容管线 + 三栏静态首页 + 主题切换 + vite-ssg 预渲染验证）。新对话请先读本文件与 `docs/prompt/blog-rebuild-prompt.md`，再决定下一步。

## 1. 环境与版本（已实测并锁定在 package.json / package-lock.json）

- Node `v22.23.4`（满足 vite-ssg 29 的 engines `^22.22.2 || ^24.15.0 || >=26.0.0`），npm `10.9.9`
- `vite 8.4.4` / `vue 3.5.47` / `vue-router 4.6.5` / `vite-ssg 29.1.0` / `@unhead/vue 3.5.5`
- `markdown-it 14.x`、`highlight.js 11.13.0`、`katex 0.16.x`、`flexsearch 0.8.212`、`pinyin-pro 3.29.5`：已安装，阶段 2/3 使用
- 开发依赖：`typescript 5.9.3`、`vue-tsc 3.4.3`、`@types/node`、`gray-matter`、`playwright-core`
- 依赖已安装（`node_modules/` 就绪），`package-lock.json` 已生成

## 2. 已实现（阶段 1 范围）

```
MyAiBlogManage/
├─ content/posts/                 3 篇示例文章（中文，frontmatter 完整）
├─ public/images/avatar.png       头像（取自旧站主题）
├─ public/search-index.json       构建产物（gitignore）
├─ scripts/build-content.mjs      扫描 md → src/generated/posts-meta.json + public/search-index.json
├─ scripts/postbuild.mjs          dist/404/index.html → dist/404.html
├─ scripts/screenshot.mjs         playwright-core + 本机 Chrome，浅色/深色 1440×900 截图
├─ src/config/site.ts             站点名/导航/资料卡/社交图标/头像/github/license（默认关闭）
├─ src/styles/tokens.css          按 docs/reference/tokens.json 实测值写的 light / dark 变量
├─ src/styles/base.css            container（960/1152/1344）、card、widget 行、badge、tag 云、btn-light
├─ src/composables/useTheme.ts    localStorage + prefers-color-scheme + html[data-theme]
├─ src/utils/posts.ts             只读 posts-meta.json（无 md import）
├─ src/utils/url.ts               withBase()
├─ src/components/                AppNavbar / AppFooter / AppIcon（内联 SVG）/ SidebarWidget /
│                                 ProfileCard / CategoriesCard / ArchivesCard / TagsCard /
│                                 RecentPostsCard / PostCard
├─ src/pages/                     HomePage（三栏 grid 25/50/25，≤1287 4/8，≤768 单栏 main→left）/
│                                 PlaceholderPage / NotFoundPage / PostPlaceholderPage（阶段 2 替换）
├─ src/router.ts                  各栏目用 /xxx/ 结尾；/404 独立路由 + 通配 404；文章占位路由
├─ vite.config.ts                 base=process.env.VITE_BASE||'/'; ssgOptions.dirStyle='nested';
│                                 includedRoutes=('/', '/archives/', '/categories/', '/tags/', '/about/', '/404')
├─ index.html                     首屏前内联脚本设置 data-theme，无闪烁
└─ docs/                          HANDOFF.md + prompt/ + reference/ + START-HERE.md 等
```

**验证结果（2026-12-17 本次会话实测）**

- `npm run build` 通过：client + server 构建，vite-ssg 渲染 6 页 →
  `dist/index.html`、`dist/archives/index.html`、`dist/categories/index.html`、`dist/tags/index.html`、`dist/about/index.html`、`dist/404/index.html`，postbuild 复制出 `dist/404.html`
- `npm run typecheck`（vue-tsc）0 error
- `npm run preview -- --port 4173` 实测：`/` 200、`/about/` 200、`/404.html` 200
- 截图（已存 `docs/screenshots/stage1/`）：
  - `home-light-1440x900.png`、`home-dark-1440x900.png`、`full-light.png`（整页，含标签云与页脚）、`mobile-light.png`（390×844）
  - 390 宽与 1440 宽均检查 `scrollWidth > innerWidth === false`（无横向溢出）
- 首屏浅色/深色对照 `docs/reference/screenshots/home-light.png`、`home-dark.png`：三栏比例、卡片 4px 圆角、极轻阴影、导航 52px、蓝色 #3273dc（夜间 #5299e0）、深色底 #0e1225 + 半透明卡均已还原

## 3. 本阶段有意留下的占位（阶段 2/3 要替换）

- 导航搜索按钮：图标在，暂无点击行为（阶段 3 做 SearchModal）
- 导航「归档 / 分类 / 标签 / 导航」及侧栏分类/标签/归档行、卡片分类名：都指向栏目总览占位页（`PlaceholderPage`），阶段 3 换成真实列表 / 详情页
- 文章卡片标题 / 阅读更多 / 最新文章标题 → `/posts/<slug>/`，目前是 `PostPlaceholderPage`，阶段 2 换成文章详情页；届时把 `/posts/<slug>/` 加入 `includedRoutes`（从 posts-meta.json 生成）
- 移动端 ≤768px 目前只是隐藏菜单文字（无汉堡抽屉）与单栏重排；`ProfileCard` 移动端横向紧凑排列留到阶段 4
- `build-content.mjs` 生成的 search-index 暂无 pinyin / initials 字段（阶段 3 补）
- 尚无：TOC、阅读进度、锚点复制、代码块、KaTeX、灯箱、RSS/sitemap、分页、GitHub Actions、verify-dist、README 定稿

## 4. 与旧站参考的已知差异（需要用户确认是否接受）

1. **分类名颜色**：按提示词用粉色 `--pink: #f14668`（旧站是灰色 `.link-muted`）
2. **卡片 meta**：用 `YYYY-MM-DD 发表 / YYYY-MM-DD 更新 / 分类 / N 分钟阅读`（旧站是「4 年前发表…9 MINUTES读完(大约1411个字)」）
3. **文章标题**：2rem / 600（旧 CSS 是 400，按提示词取 600）
4. **社交图标**：换成 GitHub / Email / X / RSS / 友链（内联 SVG），旧站是 GitHub/Facebook/Twitter/Dribbble/RSS（Font Awesome）
5. **标签云**：浅蓝底 + 蓝字 + 计数（提示词要求蓝色小圆角），旧站是 Bulma tags 灰底
6. 站点名 / 昵称 / 位置 / 社交链接 / GitHub 链接都是 `src/config/site.ts` 里的默认占位值，需要用户提供真实信息后替换

## 5. 下一步（等用户确认阶段 1 视觉后进入阶段 2）

按 `docs/prompt/blog-rebuild-prompt.md`「执行要求」推进：
1. `src/utils/markdown.ts`：`import.meta.glob('../../content/posts/*.md', { query: '?raw', import: 'default' })` 懒加载 + markdown-it（GFM、表格、脚注）+ highlight.js 按需注册语言 + KaTeX
2. `PostPage.vue` 替换 `PostPlaceholderPage.vue`：标题、meta（发表/更新/字数/阅读时长）、正文、版权位（受 `site.license.enabled` 控制）
3. `ReadingProgress.vue` 顶部 2px 进度条；标题锚点复制（h2/h3 稳定 id、hover 链环、clipboard 降级、replaceState）
4. `CodeBlock`（语言标识、行号、复制、`>folded`/`>unfolded` 折叠、深浅配色、长代码内部滚动、>30 行滚动）
5. `TableOfContents.vue`（自右侧 sticky，IntersectionObserver 高亮）+ 图片灯箱（ImageLightbox.vue）
6. 把文章路由加入 `includedRoutes`（由 `src/generated/posts-meta.json` 读取），`vite.config.ts` 与构建期生成保持一致；验收 `dist/posts/<slug>/index.html`

阶段 3/4 见提示词。阶段 2 结束时同样按提示词「每完成一个阶段停下汇报」执行。

## 6. 常用命令

```bash
npm run dev          # 先跑 build-content，再启动 vite（默认 5173）
npm run build        # build-content → vite-ssg build → postbuild（404.html）
npm run preview -- --port 4173 --strictPort
npm run typecheck
SCREEN_URL=http://localhost:4173/ node scripts/screenshot.mjs   # 截图到 docs/screenshots/stage1/
```

> 注意：`docs/reference/` 与 `docs/prompt/` 只读，禁止修改；`src/generated/posts-meta.json`、`public/search-index.json`、`dist/` 是构建产物，已进 `.gitignore`。

---

## 7. 阶段 2 已完成（2026-12-17，继续阶段 3 时先读这里）

**实现内容**
- `src/utils/markdown.ts`：`import.meta.glob('../../content/posts/*.md', { query: '?raw', import: 'default' })` 按 slug 懒加载；markdown-it + markdown-it-footnote + `@vscode/markdown-it-katex`；h2/h3 生成稳定 id（中文 `encodeURIComponent`、重复标题 `-2` 递增）并注入锚点按钮；围栏闭合行下一行的 `>folded` / `>unfolded` 合并进 fence info；顶层 fence 切成 `code` 块交给 CodeBlock，其余按 HTML 片段渲染；外链自动 `target="_blank" rel="noopener"`，站内链接/图片自动 `withBase`，表格包 `.table-scroll`；`ensurePostRendered(slug)` + reactive cache
- `src/utils/highlight.ts`：highlight.js core 按需注册 19 种常用语言；仅未标注语言的围栏在 11 种常用语言子集内 `highlightAuto`；跨行 span 平衡拆分
- `src/utils/clipboard.ts`；`src/utils/url.ts` 新增 `absoluteUrl`（兼容 siteUrl 是否含子路径）
- 组件：`CodeBlock.vue`（语言标签、行号、复制 1.5s、折叠/展开、>30 行内部滚动）、`ReadingProgress.vue`、`TableOfContents.vue`（card + floating 两形态，IntersectionObserver 触发 + 几何位置计算高亮）、`ImageLightbox.vue`
- `src/pages/PostPage.vue` 替换并删除 `PostPlaceholderPage.vue`；新增 `src/styles/markdown.css`；PostPage 直接 import `katex/dist/katex.min.css`（保证预渲染文章 HTML 首屏即带 KaTeX 样式）
- `src/router.ts`：PostPage 路由懒加载；`src/main.ts` 的 `beforeEach` 守卫按 slug `await ensurePostRendered`（SSG 与客户端首屏/切换一致，首页 bundle 不含 markdown/正文）
- `vite.config.ts`：`includedRoutes` 从 `src/generated/posts-meta.json` 生成 `/posts/<slug>/`
- `src/App.vue`：`useHead({ htmlAttrs: { lang: 'zh-CN' } })` 修复预渲染 HTML `lang="en"`
- `index.html`：favicon 用 `%BASE_URL%images/avatar.png`，消除 `/favicon.ico` 404
- 内容：扩充 `content/posts/markdown-code-math-table.md` 覆盖代码块/折叠/长代码/公式/表格/图片/脚注/多级标题；新增 `public/images/2026/content-pipeline.svg`
- 依赖：`@vscode/markdown-it-katex`；devDeps `@types/markdown-it`、`@types/markdown-it-footnote`

**验证结果**：`npm run build` 渲染 9 页（含 3 篇 `dist/posts/<slug>/index.html`）+ `dist/404.html`；`npm run typecheck` 0 error；preview + Playwright 34 项全过（代码复制/折叠、锚点复制与 toast、TOC 高亮与顶部复位、阅读进度、灯箱与 Esc、移动端 390 无溢出与悬浮 TOC、无控制台/资源错误、无 hydration 告警）；文章页 HTML 含独立 title/description/og/canonical；首页 bundle 不含正文与 markdown/KaTeX 代码。截图见 `docs/screenshots/stage2/`。

**约定**：`>folded` = 可折叠且默认折叠；`>unfolded` = 可折叠默认展开；无标记 = 不可折叠。表格单元格 `white-space: nowrap`，超宽时 `.table-scroll` 内部横向滚动。

**尚未做（阶段 3/4）**：上一篇/下一篇 PostNav、相关文章 RelatedPosts、搜索弹层 + 拼音索引、归档/分类/标签真实页、分类/标签详情路由与侧栏链接（目前分类仍指向 `/categories/` 占位）、分页、BackToTop、RSS/sitemap、verify-dist、GitHub Actions、README 定稿、双 VITE_BASE 验证、阶段 1 遗留的视觉微调（标题字重/meta 11px/摘要 15px/页脚 padding 等已由用户确认保持现状）。

---

## 8. 阶段 3 已完成（2026-12-17，继续阶段 4 时先读这里）

**配置与路由**
- `src/config/site.json` 成为纯数据源（含 `pageSize: 5`、siteUrl、nav、social、license、footer 等），`src/config/site.ts` 只导入 JSON 并导出 `site` / 类型 / `isExternal`，方便 Node 脚本（postbuild、verify-dist）共用。
- `src/utils/url.ts` 新增 `postPath()`、`categoryPath()`、`tagPath()`、`paginatedPath()`、`pageSize()`；`src/utils/posts.ts` 新增 `getPostsByCategory()`、`getPostsByTag()`、`getRelatedPosts()`、`getPostNeighbors()`。
- `src/router.ts`：新增 `/page/:page(\d+)/`、`/archives/`、`/categories/`、`/categories/:name/`、`/categories/:name/page/:page(\d+)/`、`/tags/`、`/tags/:name/`、`/tags/:name/page/:page(\d+)/`、`/about/`（全部栏目页懒加载）；删除 `src/pages/PlaceholderPage.vue`。
- `vite.config.ts`：`includedRoutes` 由 `posts-meta.json` 生成全部文章、分类/标签详情与分页路由（第 2 页起 `/page/<n>/`）。**分类/标签传给 vite-ssg 的路径必须用未编码中文名**，产物是 `dist/categories/前端/index.html`；若写成 `%E5%89%8D%E7%AB%AF` 字面量目录，Web 服务器按解码后的中文目录找不到文件会 404（已实测踩坑并修复）。链接与 sitemap 仍用 `encodeURIComponent`。
- `src/main.ts`：ViteSSG 选项增加 `base: import.meta.env.BASE_URL`，修复子路径部署（`VITE_BASE=/repo/`）时预渲染 HTML 里 RouterLink `href` 缺少 `/repo/` 前缀的问题（SSR memory history 之前默认 base `/`）。

**搜索（弹层 + 拼音）**
- `scripts/build-content.mjs`：搜索索引增加 `pinyin`（标题/分类/标签/摘要/正文的无声调全拼，去分隔符）与 `initials`（同时保留“逐字首字母+英文整词”与“按词首字母”两种写法，空格分隔）；`search-index.json` 仍只在首次打开搜索弹层时 fetch。
- `src/composables/useSearchState.ts`：很小的开关状态模块（App/Navbar 引入它不会把 flexsearch 带进首屏 bundle）。
- `src/composables/useSearch.ts`：`loadSearchIndex()` 首次 fetch 并用 flexsearch `Document`（`encoder: 'CJK'`, `tokenize: 'forward'`）建索引；查询把 flexsearch 结果当候选集，再用字段精确校验并评分（命中权重：标题 12、标签 6、分类 5、摘要 4、正文 2；全拼 7、首字母 5；多词逐项命中兜底），避免 CJK 字符级召回误命中；支持中文 / 拼音全拼（如 `boke`、`jingtai`）/ 首字母（如 `yv3yvs`）；页面与分类/标签用 pinyin-pro 现场匹配；`splitHighlight()` 输出高亮分段；`EMPTY_GROUPS`、`countResults()`。
- `src/components/SearchModal.vue`（`App.vue` 里 `defineAsyncComponent` 懒加载，首次打开才下载 chunk 并请求索引）：遮罩 `var(--overlay)`、面板 `min(640px, 92vw)` 圆角 8px；输入框自动聚焦；右侧「拼音检索」复选框（默认勾选，取消后不再命中拼音/首字母）、关闭 ×；分组：文章 / 页面 / 分类 / 标签；每条：图标 + 标题 + 一行摘要（命中词 `<mark>` 高亮）；`↑↓` 选择、`Enter` 跳转、`Esc` 关闭、点击遮罩关闭；加载中 / 加载失败 / 无结果 / 空查询提示；打开时锁定 body 滚动并补偿滚动条宽度，关闭恢复原 overflow 与焦点。
- 全局快捷键在 `App.vue`：`Ctrl/⌘ + K` 开关，`/` 打开（输入框/可编辑区域聚焦时不触发）；`Navbar` 搜索按钮改为 `@click="openSearch"`。

**页面与组件**
- 新增 `src/layouts/DefaultLayout.vue`（三栏骨架 + 默认侧栏，`rightSticky` 用于文章页）；`HomePage`、`PostPage` 改为使用它。新增 `src/components/Pagination.vue`（上一页/下一页 + 页码 + 省略号，`aria-current`，链接用 `paginatedPath`）。
- 新增 `ArchivesPage.vue`（按年月时间线，含分类名与计数）、`CategoriesPage.vue`、`CategoryPage.vue`、`TagsPage.vue`、`TagPage.vue`（分类/标签详情 + 分页 + 不存在分类/标签的空态）；`NavPage.vue` 渲染 `content/pages/nav.md`（新增示例导航页文件，使用 `renderSimpleMarkdown()` → `markdown.ts` 新增导出，沿用 base/外链规则但不注入标题锚点）。
- `PostPage.vue` 接入 `PostNav.vue`（**上一篇 = 更早发布、下一篇 = 更晚发布**，只渲染存在方向，两列等宽，标题 2 行截断）与 `RelatedPosts.vue`（同标签 +2 / 同分类 +1，得分 >0 才入选，取前 3，同分日期新的优先，0 篇不渲染，横排、≤900px 竖排）；分类名链接改为真实详情页。
- 侧栏 `CategoriesCard.vue`、`TagsCard.vue`、`RecentPostsCard.vue` 与 `PostCard.vue` 的分类/标签/文章链接全部改为真实路由（`categoryPath` / `tagPath` / `postPath`）。
- 新增 `BackToTop.vue`（滚动 >400px 出现，右下角圆形，平滑回顶，尊重 reduced-motion；`App.vue` 全局挂载）；`App.vue` 加入 `<Transition name="page-fade" mode="out-in">` 150ms 页面淡入；`TableOfContents` 移动端悬浮按钮改 `bottom: 72px` 避免与回到顶部重叠。
- 样式：`tokens.css` 新增 `--overlay` / `--modal-bg` / `--mark-bg` / `--mark-text`（深浅两套）；`base.css` 新增 `.page-card/.page-head/.page-title/.page-desc/.page-empty/.back-link/.taxonomy-*/.archive-*/.page-tag-cloud`；`AppIcon.vue` 新增 doc/folder/tag/home/archive/compass/arrow-up/arrow-left/arrow-right/chevron-left/chevron-right/close/check 图标。
- 首页列表按 `pageSize=5` 分页（`/`、`/page/2/`…），分类/标签详情同样分页；标题与 canonical 随页码变化；分类/标签页有独立 title/description/og/canonical。

**构建产物与校验**
- `scripts/postbuild.mjs`：复制 404 后，基于 `site.json` + `posts-meta.json` 生成 `dist/sitemap.xml`（首页、固定页、文章、分类/标签详情与分页、首页分页，URL 以 `siteUrl + base` 开头）与 `dist/rss.xml`（RSS 2.0，含 `atom:link`、全部文章条目、pubDate、categories/tags）。
- 新增 `scripts/verify-dist.mjs`（`npm run verify` / `npm run verify:dist`）：检查 `dist/index.html`、`dist/404.html`、每篇文章独立 HTML 且 title/og:title 含标题（实体解码）、分类/标签详情与分页及首页分页产物、子路径下所有站内根相对 href/src 带 base 且无未带 base 的 `/search-index.json`、search-index.json 可解析且含全部文章与 pinyin/initials、sitemap/rss 存在且全部 URL 以 `siteUrl + base` 开头、sitemap 覆盖全部文章、rss 条目数与 URL、无 `//` 开头双斜杠资源路径。

**验证结果（2026-12-17）**
- `npm run typecheck` ✅ 0 error；`npm run build` ✅ 20 页（3 篇 posts + 分类/标签总览与 11 个详情页 + 固定页 + 404）；`npm run verify` ✅ 21/21。
- Playwright（preview 4173）**71/71 通过**：归档/分类/标签/导航页、侧栏与卡片真实链接、搜索（首屏不请求索引、首次打开才 fetch、中文/全拼 `boke`/`jingtai`/首字母 `yv3yvs`、取消拼音后不命中、分组、高亮、键盘 ↑↓/Enter/Esc/Ctrl+K/`/`/遮罩关闭、body 滚动锁恢复）、PostNav 三篇方向、相关文章 0 篇不渲染、BackToTop 出现/点击/不与目录按钮重叠、390px 各页无横向溢出、移动端搜索弹层、无控制台 error/warning、直接访问编码后的 `/categories/前端/` 与 `/tags/Vue/` 返回 200 且 SSR 含真实标题。
- 临时用 6 篇测试文章（之后已删除并重建）验证：首页 `/page/2/`、分类 `/categories/测试分类/page/2/`、标签 `/tags/测试标签/page/2/` 的预渲染与直接访问 200、上一页/下一页切换、相关文章评分（目标文章得分 7/5/5/3/3，取前 3 并按同分日期新的优先）；`verify-dist` 27/27 通过。
- 子路径构建：`MSYS_NO_PATHCONV=1 VITE_BASE=/repo/ npm run build` + 同 env `npm run verify` ✅ 23/23（**Git Bash 下必须加 `MSYS_NO_PATHCONV=1`**，否则 `/repo/` 会被 MSYS 转成 Windows 路径）。浏览器运行时的子路径验证留到阶段 4 用 preview 补测。
- 截图：`docs/screenshots/stage3/`（首页、归档浅/深色、分类总览、分类详情、标签总览、标签详情、导航、搜索弹层浅色/移动端、文章页 PostNav、移动端归档）。

**尚未做（阶段 4）**：移动端 ≤768 汉堡导航抽屉（当前仅隐藏菜单文字）、`ProfileCard` 移动端横向紧凑排列、可访问性复查（搜索弹层焦点陷阱 / skip link 等）、`.github/workflows/deploy.yml`、README 定稿（Node 版本、新增文章、改配色与个人信息、许可开关、两种 `VITE_BASE`、Pages Source 设为 GitHub Actions、verify-dist、部署步骤）、子路径浏览器运行时验证、最终自检清单。用户原有 Hexo 文章已于阶段 4 前导入（见第 9 节）。

---

## 9. 导入用户原始 Hexo 文章（2026-12-17，阶段 4 之前完成）

**来源**：`D:/CodeChanghua/Hexo_icarus/source/_posts` 的 4 篇原始 md（原目录未改动，只读导入）。日期/updated 以原 Hexo `db.json` 记录为准补进 frontmatter。

| 新文件（`content/posts/`） | slug | 标题 | date / updated | 分类 / 标签 |
| --- | --- | --- | --- | --- |
| `hello-world.md` | `hello-world` | 搜索插件Hello World | 2022-07-22 15:04:52 / 2022-07-24 | 无 |
| `icarus-markdown-advanced-usage.md` | `icarus-markdown-advanced-usage` | Hexo icarus主题写Markdown高级用法 | 2022-07-24 13:40:32 / 2022-07-24 | 分类 `博客`；标签 `hexo, markdown, icarus` |
| `icarus-insight-pinyin-search.md` | `icarus-insight-pinyin-search` | icarus Insight 搜索插件支持拼音检索文章 | 2022-07-23 17:45:44 / 2023-03-30 | 无 |
| `woddfs-md.md` | `woddfs-md` | woddfs.md | 2023-03-31 02:09:10 / 2023-03-31 02:09:44 | 分类 `-test3 -test4`；标签 `-test1 -test2`（保持原文 frontmatter） |

- 已删除 3 篇阶段 1/2 示例文章（`markdown-code-math-table` / `rebuild-blog-with-vue3-ssg` / `why-i-love-icarus-design`）及测试配图 `public/images/2026/content-pipeline.svg`。
- 原文正文未改，只对 `hello-world.md` 的 `bmatrix` 公式补了缺失的 `\end{bmatrix}`（原站就漏写，KaTeX 会报错）。

**为兼容 Hexo / Icarus 写法做的渲染器改动**
- `src/utils/markdown.ts`：
  - `markdown-it` 开启 `html: true`，保留原文内嵌 HTML（如 `<p style="text-align:center">`、`<!-- more -->`）。
  - 新增 `normalizeHexoMath()`：跳过围栏/行内代码，把 `\\(...\\)`、`\(...\)` 转为 `$...$`，把 `\\[...\\]`、`\[...\]` 转为 `$$...$$`（独占行保持独占），并把 Hexo 双反斜杠转义的 `$$...$$` 内容还原（`\\frac`→`\frac`、`\\\\` 行换行→`\\`）；同时兼容现代单反斜杠 `$...$` / `$$...$$` 写法。
  - 代码围栏 info 支持 Icarus 写法 ` ```js 折叠代码块 >folded `：第一个词是语言，`>folded`/`>unfolded` 控制默认折叠，其余文字作为代码块标题（`MarkdownBlock` 增加 `title`），`CodeBlock.vue` 工具条在语言名旁显示标题。
- `src/utils/highlight.ts`：新增 `jsx` 别名（按 JavaScript 语法高亮），标签显示 `JSX`。
- `scripts/build-content.mjs`：摘要支持 Hexo 的 `<!-- more -->`（只取分隔符之前内容）；`stripMarkdown` 不再删除下划线，避免 `_config.icarus.yml` 这类标识符被截坏。
- 验证：`npm run typecheck` ✅、`npm run build` ✅ 16 页（4 篇 `dist/posts/<slug>/index.html`，归档 2 个月份、分类 2 个、标签 4 个）、`npm run verify` ✅ 22/22；Playwright **38/38 通过**（首页 4 篇排序与摘要、hello-world 3 个块级公式无 katex-error + 行内公式 + 内嵌 HTML、高级用法折叠块标题/展开/折叠/复制、拼音文章 3 个折叠块 88 行长代码内部滚动与 JSX 高亮、woddfs 的 `<!-- more -->` 不可见与重复标题 id、分类/标签含空格路径直接访问 200、搜索中文/全拼 `sousuo`/`icarus`、390px 无整页横向溢出且代码块内部横纵滚动、无控制台错误）。截图在 `docs/screenshots/import/`。

---

## 10. 阶段 4 进行中（2026-12-17：移动端响应式已做，其余待继续）

**已完成：移动端导航抽屉 + 资料卡紧凑布局**
- `src/components/AppNavbar.vue`：≤768px 隐藏桌面菜单、显示汉堡按钮（`v-if` 控制 `Teleport to="body"` 的右侧抽屉）。抽屉 = 遮罩（`--overlay`，z-index 95）+ 面板（`min(300px, 82vw)`，`--modal-bg` 实底，z-index 96）；含站点名 + 关闭按钮、搜索入口（点击先关抽屉再调用 `openSearch()`）、5 个导航项（当前路由左侧 3px 品牌色边 + `--brand-soft` 底，与桌面 active 类规则一致）。打开时锁定 `body.style.overflow`、聚焦关闭按钮；Tab/Shift+Tab 在抽屉内循环；Esc / 点击遮罩 / 关闭按钮 / 点击导航 / 路由变化 / 视口 ≥769px 均关闭并恢复滚动，Esc 与关闭按钮归还焦点到汉堡按钮；汉堡按钮有 `aria-expanded` / `aria-controls`，面板 `role="dialog" aria-modal="true"`；进入与关闭带 0.2s/0.22s 过渡（reduced-motion 由 base.css 兜底）。移动端导航图标点击区放大到 36px。
- `src/components/AppIcon.vue`：新增 `menu` 三横线图标。
- `src/components/ProfileCard.vue`：≤768px 用 CSS grid 改为横向紧凑卡——64px 头像在左，昵称 / 定位并排在右，其下依次为三列统计、全宽胶囊关注按钮（文字居中）、5 个社交图标；卡片高度约 243px（原居中竖排约 430px）。
- 验证：`npm run typecheck` 0 error、`npm run build` 16 页、`npm run verify` 22/22；临时 Playwright **162/162** 通过（抽屉开合、焦点陷阱/归还、滚动锁、各关闭路径、抽屉内跳转 `/archives/` 后 active 与关闭、抽屉搜索联动 SearchModal、resize 自动关闭、深色抽屉背景 `rgb(27, 32, 41)`、320/360/414/768/769/1024/1287/1288/1440 × 6 路由无横向溢出、资料卡布局断言）；截图 `docs/screenshots/stage4/`（`mobile-home-top-light.png`、`mobile-profile-card.png`、`mobile-drawer-light.png`、`mobile-drawer-dark.png`、`post-drawer-360.png`）；临时测试脚本已删除。

**阶段 4 剩余**：可访问性复查（skip link、SearchModal 焦点陷阱等在抽屉中的共存、对比度等）、`.github/workflows/deploy.yml`（Node 22 / `VITE_BASE` 由 Pages `base_path` 推导 / verify-dist / upload-pages-artifact / deploy-pages / permissions）、README 定稿、子路径构建的浏览器运行时验证（`VITE_BASE=/repo/` + preview）、最终自检清单逐条回答。

---

## 11. 逻辑复查与修复（2026-12-17，分类/标签/归档链路）

**复查结论**：数据与原始 Hexo `db.json` 一致——2 个分类（`博客`=1、`-test3 -test4`=1）、4 个标签（`hexo`/`markdown`/`icarus`/`-test1 -test2` 各 1）、4 篇文章、2 个归档月份；`hello-world` 与 `icarus-insight-pinyin-search` 无分类无标签（后者原文就是空的 `tags:`），`icarus-markdown-advanced-usage` 分类 `博客` + 标签 `hexo, markdown, icarus`，`woddfs-md` 分类 `-test3 -test4` + 标签 `-test1 -test2`（原样保留单个字符串）。分类总览/详情、标签总览/详情、侧栏计数与链接、卡片分类、归档分组、搜索索引、RSS category、sitemap 均一致。

**修复的问题**
1. `src/pages/PostPage.vue`：左栏原只渲染 `ProfileCard`，缺少分类/归档/标签卡（原 Icarus 文章页参考截图有这三块）→ 去掉 `#left` 覆盖，沿用 `DefaultLayout` 默认左栏（资料卡 → 分类 → 归档 → 标签）。
2. `src/pages/PostPage.vue`：文章页此前完全不显示本文标签（原 Icarus 在正文/许可后显示 `# tag1 tag2`）→ 新增 `.article-tags` 区块，标签链接到 `tagPath()`，无标签不渲染。
3. `scripts/build-content.mjs`：`toArray()` 对同一篇里重复的分类/标签去重，避免计数翻倍。
4. `src/components/ArchivesCard.vue` + `src/pages/ArchivesPage.vue` + `src/main.ts`：侧栏归档原本全部链到 `/archives/` 不定位月份 → 链接改为 `/archives/#archive-YYYY-MM`、月份分组加 `id`；`scrollBehavior` 支持 hash（顶距 64px 避开 sticky 导航，轮询等待 `mode="out-in"` 页面过渡把目标挂载后再定位）。

**验证**
- `npm run typecheck` 0 error、`npm run build` 16 页、`npm run verify` 22/22。
- 临时逻辑审计脚本 **307/307** 通过：meta 与 frontmatter 逐篇一致、统计/分类/标签/归档计数自洽、4 篇归属集合互查、首页/归档/分类总览/标签总览/每个分类页/每个标签页/每篇文章页 DOM 与数据逐项对照（卡片、分类链接、标签区、前后篇方向、相关文章 0 篇不渲染、canonical/title/description）、归档锚点点击滚动、未知分类/标签/文章/路径、全站站内链接与图片映射到 `dist` 产物存在且无未编码空格、RSS 4 条 category 与 sitemap 15 条 URL 及产物逐一对应、无控制台错误与 4xx/5xx。
- 临时 8 篇 fixture 测试 **44/44** 通过：多分类（2 个）、仅标签、仅分类、重复标签去重、分类/标签/首页分页第 2 页、相关文章评分（同标签 +2 / 同分类 +1、同分日期新优先、取前 3）后已删除 fixture 并重建恢复为 4 篇文章；临时脚本已删。
- 截图：`docs/screenshots/stage4/post-taxonomy-light.png`（文章页左栏分类/归档/标签 + 正文后标签区）。

---

## 12. 使用文档与二次开发文档（2026-12-18）

用户确认文章格式沿用 Markdown + 顶部 YAML frontmatter（不照抄 Hexo 的实现方式，仅文章写法兼容），要求把「以后怎么写文章/分类标签/本地命令/发布到 GitHub 的步骤」和「整个网站结构、加功能改哪个文件」分别写进文档。仅文档改动，未改代码。

- 重写 `README.md`（原内容停留在阶段 1）：项目定位（Vue 3 + Vite + TypeScript + vite-ssg，非 Hexo）、已实现功能、环境与常用命令、写文章完整指引（`content/posts/` 顶层 `.md`、frontmatter 全字段表、分类/标签三种写法与注意事项、单分类/单标签/无分类/无标签示例、`description` 与 `<!-- more -->` 摘要、支持的 Markdown/公式/图片/代码块/语言列表/标题与折叠、写完如何看效果）、`site.json` 配置字段、GitHub Pages 发布步骤（明确当前尚未创建 `.github/workflows/deploy.yml`，只写步骤不执行发布，含 `VITE_BASE` 子路径与 `verify`）、目录速览。
- 新建 `docs/MAINTENANCE.md`：技术栈分工、构建流水线（build-content → posts-meta/search-index → vite-ssg → postbuild → verify）、目录与每个文件的职责表（内容/工具/入口/页面/组件/样式/脚本）、常见改动速查表、实战步骤（新增独立页面 6 步含 `router.ts` + `vite.config.ts` 的 `staticRoutes`、侧栏加卡片、文章页加区块/新增 frontmatter 字段、新增图标、改 Markdown 渲染、新增高亮语言、链接与子路径/base 约定、分页联动）、约定与坑（生成产物勿手改、颜色走 tokens、dev 中新增文章需重启、slug 唯一、中文路由不 encode 等）、修改后自检清单、以后让 AI 改功能的沟通方式。
- 未运行构建（文档改动不影响产物，现有 dist 仍为 4 篇文章、16 页）。

---

## 13. 正式发布到 GitHub Pages（2026-12-18）

- 仓库：`nlbsxbs/nlbsxbs.github.io`（用户站点根地址 https://nlbsxbs.github.io/ ，分支 `master`）；旧 Hexo 输出已被新站源码整体替换（强制推送，原提交 `44f9457` → 新提交 `dc8cc38`）。
- 发布前配置：`src/config/site.json`（siteUrl/avatar `/images/avatar.png`/GitHub 链接/RSS 社交项）、`public/favicon.svg` + `index.html` favicon、`.github/workflows/deploy.yml`（Node 22、`npm ci`、`build`、`verify`、`upload-pages-artifact`、`deploy-pages`，push master / workflow_dispatch 触发）、`.gitignore` 排除生成物与内部文档（`docs/reference/`、`docs/prompt/`、`.workbuddy/memory/` 等；`.workbuddy/skills/` 保留）。本地提交含 76 个站点源码文件，`dist/`、`node_modules/`、`posts-meta.json`、`search-index.json` 不入库。
- GitHub Actions 运行 #1「Rebuild blog with Vue 3 + Vite + vite-ssg」（run 50241551217）：build 24s、deploy 27s，**Success**，部署环境 github-pages，URL https://nlbsxbs.github.io/ 。同时旧 Pages 的 `pages-build-deployment`（Jekyll）运行一次失败（run 50241541210），不影响新站；之后以 GitHub Actions 为发布源。
- 线上验证（2026-12-18 06:44 UTC 起）：首页 `zh-CN`、标题 `Changhua · 个人技术博客`、5 张文章卡、导航 5 项、头像 `/images/avatar.png`；`/archives/`、`/categories/`、`/tags/`、`/about/`、`/posts/hello-world/`、`/posts/icarus-markdown-advanced-usage/`、`/categories/博客/`、`/tags/hexo/` 均 200；文章页标签 `hexo markdown icarus`、左栏「分类 归档 标签」卡、代码块正常；`/rss.xml`、`/sitemap.xml`、`/search-index.json`、`/favicon.svg` 200；未知路径返回 404 且显示「页面未找到 · Changhua」；浏览器冒烟：首页/文章页/搜索弹层（`Ctrl+K` 打开，placeholder「想要查找什么…」）/404 正常，唯一 console 404 来自刻意访问的未知路径。截图 `docs/screenshots/stage4/live-home-light.png`。
- 后续 docs-only 推送（`a13bd6e`，run 50243097361）再次成功：build 25s、deploy 9s，`deploy.yml` 的 push 自动构建发布链路可重复；推送凭据已由 Git Credential Manager 保存，无需再次登录。旧 `pages-build-deployment`（Jekyll）仍会随 push 触发一次并失败，属旧 Pages 分支构建残留，不参与站点发布。
- 发布源已通过 GitHub Pages API 从 `legacy`（master 分支）切换为 `workflow`（`build_type: workflow`），Pages 状态 `built`；此后 push 只触发 `deploy.yml`，不再出现失败的分支 Jekyll 构建。
