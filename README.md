# MyAiBlogManage · 个人技术博客

Changhua 的个人技术博客。页面与交互仿照原来的 Hexo + Icarus 主题，但**实现方式不是 Hexo**：这是用 Vue 3 + Vite + TypeScript + vite-ssg 重新写的纯静态站点，没有 Hexo、EJS/Pug、Stylus 或主题配置文件，改版式、加功能只需要改对应的 `.vue` / `.css` 文件。

文章仍然是纯 Markdown 文件（放 `content/posts/`），顶部用 `---` 包起来的 YAML frontmatter 写标题、日期、分类、标签，格式兼容原来的 Hexo 文章，旧文章可以直接复制进来。

> 想看「整个网站怎么搭的、以后想加功能该改哪个文件」，见 [`docs/MAINTENANCE.md`](docs/MAINTENANCE.md)。

## 已实现的功能

- 首页文章列表与分页（每页篇数可配）、归档、分类总览/详情、标签总览/详情（均自动生成并支持分页）
- 文章页：代码块高亮 / 折叠 / 一键复制、KaTeX 数学公式、脚注、表格、目录（TOC）、阅读进度条、图片灯箱、上一篇 / 下一篇、相关文章、文末标签
- 站内搜索：中文、英文、拼音全拼、首字母都能搜；`Ctrl / ⌘ + K` 或 `/` 打开
- 深色 / 浅色主题（默认跟随系统，可手动切换并记住）
- 响应式：桌面三栏，平板两栏，手机单栏 + 右上角汉堡导航抽屉
- 自动生成 `rss.xml`、`sitemap.xml`、`404.html`
- 推送到 GitHub 后由 GitHub Actions 自动构建并发布到 <https://nlbsxbs.github.io/>

## 环境要求

- Node.js ≥ 22.22（本机使用 v22.23.4）
- npm 10+

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发，自动打开热更新（默认 http://localhost:5173/）
npm run build        # 生成静态站点到 dist/
npm run preview      # 本地预览构建产物（默认 http://localhost:4173/）
npm run typecheck    # 类型检查
npm run verify       # 校验 dist/ 产物（构建后运行）
npm run posts:check  # 检查文章是否符合统一格式（不改文件）
npm run posts:fix    # 把文章整理成统一格式（会重命名不规范文件）
```

> 不要直接双击打开 `dist/index.html`（`file://` 下脚本和站内路径无法正常工作），用 `npm run preview` 或任意静态服务器查看。

---

## 一、以后怎么写文章

### 1. 放哪里

在 `content/posts/` 目录下直接新建一个 `.md` 文件即可，**不要建子目录**：

```
content/posts/my-new-post.md
```

- 文件名（去掉 `.md`）**就是这篇文章的链接地址**：`content/posts/my-new-post.md` → `/posts/my-new-post/`，所以统一用小写英文、数字、短横线，例如 `vue3-pinia-notes.md`
- frontmatter 里**不需要再写 `slug`**（文件名即链接），也**不需要再照搬 Hexo / Icarus 那套写法**（`toc:`、`cover:` 这些本站不读，会被整理脚本清掉）
- 以后新文章会自动进入首页、归档、分类/标签页、搜索索引和分页，**不需要改任何代码或配置**
- `content/posts/` 以外的位置不会被当成文章（`content/POST-TEMPLATE.md` 是模板，不参与构建）

### 2. 开头怎么写（统一格式）

本站在原来的 Hexo 字段里**实际只读这几个**：`title`、`date`、`updated`、`categories`、`tags`、`description`、`draft`。统一模板见 `content/POST-TEMPLATE.md`，也可以直接复制下面这段改内容：

```markdown
---
title: 文章标题
date: 2026-12-18 10:00:00
updated: 2026-12-18 10:00:00
categories:
  - 前端
tags:
  - Vue 3
  - Vite
description: 一句话摘要，用于首页摘要和搜索引擎描述
---

**正文从这里开始，直接写 `##` 小节标题，不要再写 `#` 一级标题**（文章页会自动显示上面的 title，重复的一级标题会被整理脚本去掉）……
```

字段说明：

| 字段 | 是否必填 | 作用与写法 |
| --- | --- | --- |
| `title` | 建议必填 | 文章标题；不写会用文首 H1 或文件名 |
| `date` | 建议必填 | 发布时间，格式 `2026-12-18` 或 `2026-12-18 10:00:00`；用于排序、归档分组、文章卡片日期 |
| `updated` | 可选 | 更新时间；不写等于 `date` |
| `categories` | 可选 | 分类，统一写成列表（见下面写法） |
| `tags` | 可选 | 标签，统一写成列表（见下面写法） |
| `description` | 可选 | 一句话摘要 / SEO 描述；不写会自动从正文截取 |
| `draft` | 可选 | 写 `draft: true` 时这篇文章不参与构建，不会显示在任何页面 |

原来的 Hexo 字段 `toc: true`、`cover:` 等留着不会报错，但本站不读取（`cover` 会被记进元数据但不展示）；统一格式里不写它们，整理脚本会直接清掉。

### 3. 格式整理（在别处写好、或格式不一的文章）

不管文章是在哪写的（Typora、Obsidian、从 Hexo 旧文复制、AI 生成……），放进 `content/posts/` 之后跑一遍整理工具，就会统一成上面的格式：

```bash
npm run posts:check                    # 检查哪些文章不符合统一格式（只报告，不改文件）
npm run posts:fix                      # 把不符合的文章全部整理成统一格式
node scripts/normalize-post.mjs <文件>  # 整理指定文件（默认只预览结果）
node scripts/normalize-post.mjs <文件> --write   # 整理并写回（不在 content/posts/ 下的文件会被放进该目录）
```

整理脚本会做的事（对应「统一格式」）：

- **补全 frontmatter**：缺 `title` 用文首 H1 / 文件名补；缺 `date` 取文件修改时间；缺 `updated` 等于 `date`
- **统一文件名 = 链接 slug**：文件名不是小写英文/数字/短横线的，自动转拼音 slug 并重命名（如 `算法 - 栈和队列.md` → `algorithm-stack-queue.md`），`/posts/` 链接随之变化
- **去掉冗余和遗留字段**：`slug`（文件名就是链接）、`toc`、`thumbnails` 等 Hexo 字段；`excerpt`/`summary` 统一成 `description`
- **分类/标签统一成列表**：字符串写法改成 `- ` 一项一行
- **清理正文**：去掉与页面标题重复的文首 `#` 一级标题；去掉老文章的 `<!-- GFM-TOC -->…<!-- GFM-TOC -->` 手动目录块（站点会按 `##`/`###` 自动生成目录）
- 正文其余内容、代码块、公式、`<!-- more -->` 都不会动

单篇临时指定字段（可选）：`--title= --slug= --date= --categories=a,b --tags=x,y --description=`，例如
`node scripts/normalize-post.mjs content/posts/设计模式.md --title=设计模式 --slug=design-patterns --categories=设计模式 --tags=Java,面向对象 --write`。

> 新文章也可以直接复制 `content/POST-TEMPLATE.md` 开始写，写完再 `npm run posts:check` 确认一下；删除文章直接删对应 `.md` 文件即可。

### 4. 分类和标签的写法

统一写成列表（每个 `- ` 一项），只有一个也这么写：

```yaml
categories:
  - 博客
tags:
  - markdown
```

**多个分类 / 多个标签（同样一行一项）：**

```yaml
categories:
  - 前端
  - Vue
tags:
  - Vue 3
  - Vite
  - 静态站点
```

也可以写行内数组 `tags: [Vue 3, Vite]`，整理脚本会改成列表写法。

注意：

- **分类统一从 `content/categories.json` 里选**（发布技能只会用表里的 `name`）；标签不建表，直接写，但优先复用已有标签。
- 多个名字必须用「列表」或 `[a, b]` 分开；写成 `tags: Vue, Vite` 或 `tags: Vue Vite` 会被当成**一个**标签名叫 `Vue, Vite`。
- 直接写字符串（`tags: markdown`）也能识别，只是和统一格式不一致，整理脚本会改成列表。
- 分类/标签名可以带空格、中文、符号。例如 `categories: '-test3 -test4'` 就是一个分类名叫 `-test3 -test4`；想拆成两个分类，就写成两行 `- -test3`、`- -test4`。
- 分类没有层级，写几个分类这篇文章就同时属于几个分类，每个分类页都会出现；标签也一样。
- 没写 `categories` 的文章不会进任何分类页，但照常出现在首页、归档、标签页（如果有标签）和搜索结果里；没写 `tags` 的文章不会显示标签区和进入标签页。

**只有标签、没有分类：**

```yaml
tags:
  - Hexo
```

**只有分类、没有标签：**

```yaml
categories:
  - 随笔
```

### 5. 摘要

- 写了 `description` 就用它；
- 没写时，自动取正文纯文本前约 120 个字符；
- 也可以在正文里写一行 `<!-- more -->`，它之前的内容会作为摘要（Hexo 的写法继续有效）。

### 6. 正文支持的写法

- 标准 Markdown：标题（`#`～`######`，其中 `##`/`###` 会进文章目录）、列表、粗体/斜体/删除线、引用、表格、分隔线、链接、图片、脚注（`[^1]`）
- 允许直接内嵌 HTML（与原来的 Hexo 文章一致）
- 数学公式：`$...$` 行内、`$$...$$` 独立成块；原来 Hexo 里的 `\(...\)`、`\[...\]` 以及双反斜杠转义的写法也能正常渲染
- 图片：放到 `public/images/` 下（可以再建子目录），正文里用站内绝对路径引用：

  ```markdown
  ![图片说明](/images/2026/demo.png)
  ```

  路径不用自己加仓库子路径，部署到子路径时会自动补上。文章页里点击图片可以放大查看。
- 链接：外部链接自动新窗口打开；站内链接直接写 `/archives/`、`/posts/xxx/` 这类路径，不用带部署子路径。
- 代码块：三个反引号加语言名，例如 ```` ```ts ````。站点内置高亮的语言：

  `bash`、`c`、`cpp`、`csharp`、`css`、`diff`、`go`、`java`、`javascript`（`js`）、`json`、`markdown`（`md`）、`python`（`py`）、`rust`、`scss`、`shell`、`sql`、`typescript`（`ts`）、`xml`（`html`）、`yaml`（`yml`），以及兼容旧文章的 `jsx`。没写语言时会自动在常用语言里检测；其他语言会按纯文本显示。
- 代码块标题与折叠（兼容 Hexo / Icarus 写法）：

  标题直接跟在语言名后面：

  ````markdown
  ```js 示例：读取配置
  console.log('hello')
  ```
  ````

  折叠可以写在语言名后面，或写在围栏结束后的下一行；默认折叠写 `>folded`，默认展开写 `>unfolded`：

  ````markdown
  ```js 很长的代码 >folded
  // 默认收起，点标题栏展开
  ```

  ```js
  // 也可以这样写
  ```
  >folded
  ````

### 7. 写完怎么看效果

- 本地正在 `npm run dev`：保存文件后刷新页面即可。**如果 dev 服务已经开着，新增或删除文章后需要重启一次 `npm run dev`**（构建索引在启动时生成），或者先执行一次 `node scripts/build-content.mjs`。
- 更接近线上效果：`npm run build && npm run preview`，打开 http://localhost:4173/ 查看。
- 修改或删除文章：直接改/删对应的 `.md` 文件后重新构建即可；删掉文章，它的分类/标签计数、归档、分页、RSS 会自动更新。

### 8. 一键发布：`publish-blog-post` 技能（推荐）

平时随手写的文章只写正文就行，不用管 frontmatter 和排版。写好保存（或直接把内容发给 AI），说一句「**把这篇发布到博客**」（给出文件路径或贴正文），项目里的 `publish-blog-post` 技能会自动完成：

1. 读 `content/categories.json` 的固定分类表，**从里面选 1 个最合适的分类**
2. 提炼 **1–3 个标签**（能一个说清就只给 1 个，优先复用已有标签）
3. 起标题、生成英文 slug、写一句话摘要（`description`）、取当前时间
4. 轻量排版：正文统一从 `##` 开始、代码块补语言名、空行/列表符号/间距整理
5. 调用 `scripts/normalize-post.mjs` 写入 `content/posts/<slug>.md` 并校验

它**只整理格式、不润色不改写**正文，节省 token。技能文件和流程在 `.workbuddy/skills/publish-blog-post/SKILL.md`；看不惯 AI 起的标题/分类/标签，直接改文件里的 frontmatter 或跟它说一声重来即可。

**分类表 `content/categories.json`**：站点所有分类的固定清单（`name` + `description`），内置了常见技术博客分类。想新增/改名直接编辑这个 JSON（`name` 不要带英文逗号），新文章发布时就会从更新后的表里选。草稿可以先放在 `content/drafts/`（不参与构建，整理后会放进 `content/posts/`）。

> 没有 AI 时也可手动：把文章放进 `content/posts/`，复制 `content/POST-TEMPLATE.md` 的 frontmatter 改好，再 `npm run posts:fix` 统一格式。

---

## 二、站点配置改哪里

日常配置集中在 `src/config/site.json`：

```json
{
  "name": "Changhua",
  "title": "Changhua · 个人技术博客",
  "description": "……",
  "siteUrl": "https://nlbsxbs.github.io",
  "avatar": "/images/avatar.png",
  "pageSize": 5,
  "profile": {
    "name": "Changhua",
    "location": "Shenzhen, China",
    "followText": "关注我",
    "followUrl": "https://github.com/nlbsxbs"
  },
  "nav": [
    {
      "label": "首页",
      "to": "/"
    },
    {
      "label": "归档",
      "to": "/archives/"
    },
    {
      "label": "分类",
      "to": "/categories/"
    },
    {
      "label": "标签",
      "to": "/tags/"
    },
    {
      "label": "导航",
      "to": "/about/"
    }
  ],
  "github": "https://github.com/nlbsxbs",
  "social": [
    {
      "name": "GitHub",
      "icon": "github",
      "url": "https://github.com/nlbsxbs"
    },
    {
      "name": "RSS",
      "icon": "rss",
      "url": "/rss.xml"
    }
  ],
  "license": {
    "enabled": false,
    "name": "CC BY-NC-SA 4.0",
    "url": ""
  },
  "footer": {
    "copyright": "© 2026 Changhua",
    "poweredBy": "Powered by Vue & Vite"
  }
}
```

- `name` / `title` / `description`：站点名、浏览器标题、简介
- `siteUrl`：站点上线后的完整地址，用于 canonical、RSS、sitemap
- `avatar`：头像，可填站内路径（当前为 `/images/avatar.png`，文件在 `public/images/avatar.png`）或完整 URL
- `pageSize`：首页、分类页、标签页每页显示的文章数
- `profile`：左栏资料卡里的昵称、所在地、按钮文字与链接
- `nav`：顶部导航菜单（`label` 文字，`to` 站内路径）
- `social`：左栏社交图标；`icon` 可选 `github`、`mail`、`x`、`rss`、`globe`（新增图标见 `docs/MAINTENANCE.md`）
- `license.enabled`：是否在文章页底部显示版权许可
- `footer`：页脚版权文字与「Powered by」文字

导航页（`/about/`）的内容在 `content/pages/nav.md`，直接编辑 Markdown 即可。
浏览器标签页默认标题、描述、favicon 在 `index.html` 的 `<head>` 里（静态常量，改 `site.json` 时顺手保持一致）。

---

## 三、发布到 GitHub Pages

本站已配置为发布到 **用户站点根地址** <https://nlbsxbs.github.io/>：GitHub 仓库 `nlbsxbs/nlbsxbs.github.io`，默认分支 `master`；`siteUrl` 为 `https://nlbsxbs.github.io`，根路径部署不需要 `VITE_BASE`。

### 自动发布流程

仓库里的 `.github/workflows/deploy.yml` 会在推送到 `master`（或在 GitHub Actions 页面手动 Run workflow）时执行：

1. 检出代码，安装 Node 22 与依赖（`npm ci`）
2. `npm run build`：先由 `scripts/build-content.mjs` 重新扫描全部文章生成元数据与搜索索引，再用 vite-ssg 预渲染所有页面，最后由 `scripts/postbuild.mjs` 生成 `404.html`、`rss.xml`、`sitemap.xml`
3. `npm run verify` 校验产物，校验不通过则不会发布
4. 上传整个 `dist/` 并由 `actions/deploy-pages` 发布到 GitHub Pages

一次性设置（已配置好，如以后重建仓库需要再做）：仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**；免费账户下仓库需为 Public。`dist/`、`src/generated/posts-meta.json`、`public/search-index.json` 均由构建生成，不提交到仓库（已在 `.gitignore`）。

### 以后更新文章（固定快流程）

日常只改文章时，**不需要本地构建、不需要手动上传文件，跑完下面三步即可**，GitHub Actions 会在云端构建、校验并发布（通常 1–3 分钟生效）：

```bash
git add content/posts public/images
git commit -m "post: 文章标题"
git push
```

- 只用把改动提交到 `master`；CI 会重新扫描全部文章、重建全部页面，并整体切换 `dist/`。归档计数、分类/标签页、分页、相关文章、搜索索引、RSS、sitemap 都由 CI 自动更新。
- **避免多余耗时**：内容更新只推 `master` 一次，不要为同一个改动反复提交/重复 push，也不要每次都在本地跑 `build` + `verify`。本地可选看一眼效果：`npm run dev` 或 `npm run build && npm run preview`（http://localhost:4173/）。
- 只有**改了项目代码/配置**（`src/`、`scripts/`、`vite.config.ts`、`site.json` 等）时，推送前先本地跑 `npm run typecheck && npm run build && npm run verify`；文章改动交给 CI 即可。
- 推送凭据已保存在本机 Git 凭据管理器，后续 `git push` 不再要求登录 GitHub。
- 每次发布都是**全量重新构建、整体切换**（不是只上传某几个 HTML），这是静态博客最稳的方式；Git 传输层仍然只发送改动文件。

### 如果以后改用项目站点或自定义域名

- 项目站点（`https://用户名.github.io/仓库名/`）：`siteUrl` 改为带仓库名的地址；在 `.github/workflows/deploy.yml` 的 Build 与 Verify 两步加 `env: { VITE_BASE: '/仓库名/' }`（或在 workflow 顶层设置环境变量 `VITE_BASE`），再推送到 `master`。
- 自定义域名：仓库 Settings → Pages → Custom domain 添加域名，`siteUrl` 改成自定义域名；根路径部署同样不需要 `VITE_BASE`。

---

## 四、项目目录速览

```
content/posts/*.md      文章唯一源头（Markdown + 顶部 frontmatter）
content/POST-TEMPLATE.md 新文章模板（不在 posts 下，不参与构建）
content/categories.json 固定分类表（发布技能只从这里面选分类）
content/drafts/         草稿暂存目录（不参与构建）
content/pages/nav.md    导航页内容
public/images/          静态图片（头像、文章配图）
src/config/site.json    站点配置（名称、导航、社交链接、每页篇数等）
src/pages/              页面级组件（首页、归档、分类、标签、文章、导航、404）
src/components/         可复用组件（导航栏、侧栏卡片、搜索弹层、代码块、目录、灯箱等）
src/layouts/            三栏布局骨架
src/styles/             tokens.css（配色/圆角/阴影）、base.css（全局与响应式）、markdown.css（正文排版）
src/utils/              文章查询、Markdown 渲染、代码高亮、URL 与 base 处理
src/composables/        主题切换、搜索状态与搜索逻辑
src/router.ts           路由表
vite.config.ts          构建配置与预渲染路由生成
scripts/                内容索引、格式整理（normalize-post.mjs）、构建后处理、产物校验脚本
.workbuddy/skills/publish-blog-post/  文章发布技能（选分类/标签、排版、校验）
docs/MAINTENANCE.md     网站结构与「加功能改哪里」指南
docs/HANDOFF.md         开发过程交接记录
```

构建产物（`dist/`、`src/generated/posts-meta.json`、`public/search-index.json`）都由脚本生成，不要手改，已在 `.gitignore` 中。
