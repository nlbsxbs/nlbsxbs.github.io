---
name: publish-blog-post
description: 把文章整理并发布到本博客（MyAiBlogManage 项目）：从 content/categories.json 选 1 个分类、提炼 1-3 个标签和一句话摘要、补 frontmatter、轻量排版并写入 content/posts/。仅在用户明确表达「把这篇发布到博客 / 整理发布 / 按博客格式整理这篇文章」等发布或整理入库意图时使用；用户只是讨论、修改文章内容、查项目问题或改代码时不使用。只整理格式，不润色不改写正文。
agent_created: true
---

# 博客文章发布（整理 + 分类 + 标签 + 排版）

## 目标与边界

把只写了正文的 Markdown 草稿，整理成本站统一格式并发布到 `content/posts/<slug>.md`。

做：
- 提取元数据：`title`、`date`、`updated`、`categories`（1 个）、`tags`（1–3 个）、`description`
- 轻量排版：标题层级、必要的格式修复
- 调用 `scripts/normalize-post.mjs` 生成统一 frontmatter、清理旧字段与机械排版、写入并命名文件

不做（省 token，也避免改坏作者原意）：
- 不润色、不改写、不扩写、不总结正文、不续写
- 不编造文章里没有的信息（分类、标签、摘要必须基于原文实际内容）
- 不改动项目代码和站点配置
- 不贴出整篇整理后的正文

站点固定规则：
- 文件名（去 `.md`）= 链接 slug，只用小写英文、数字、短横线，如 `vue3-pinia-notes.md`
- frontmatter 字段只有：`title`、`date`、`updated`、`categories`、`tags`、`description`（`draft` 可选），不写 `slug`、`toc`、`cover`
- `categories` 只能有 1 个，且必须在 `content/categories.json` 里
- `tags` 最少 1 个、最多 3 个
- 正文从 `##` 开始，不再写 `#` 一级标题

## 流程

### 1. 拿到原文

- 用户给了文件路径：直接用它，文件在项目外也可以（脚本 `--write` 会放进 `content/posts/`）。
- 用户把正文贴在对话里：原样保存到 `content/drafts/<临时名>.md`，一个字都不要先改。
- 文章已经在 `content/posts/` 里（只是补元数据）：直接处理原文件，不要复制第二份；若它已符合统一格式，告诉用户即可。

### 2. 读取分类表和已有标签

在项目根目录执行一次：

```bash
node .workbuddy/skills/publish-blog-post/scripts/list-taxonomy.mjs
```

输出 `content/categories.json` 的全部分类（含说明）和现有文章用过的标签。分类和标签只从这里给的信息 + 文章内容判断。

### 3. 选分类（单选）

- 只选 1 个，且必须取自 `content/categories.json` 里的 `name`，不要自造、不要写多个。
- 看「文章主轴」而不是顺带提到的词：讲怎么写 Vue 组件 → 前端；讲服务端鉴权设计 → 后端；两样都重就看标题和篇幅主次。
- 都不合适时：给用户一个新增建议 `{ name, description }`，问是否加入 `content/categories.json`；用户不想打断时选最接近的，并在回复里说明。

### 4. 选标签（1–3 个，宁少勿多）

- 最少 1 个，最多 3 个；1 个能说清就只写 1 个，不要为凑数贴标签。
- 优先复用第 2 步输出里的现有标签（大小写、写法保持一致）；没有合适的才新建。
- 标签写具体主题或技术名词（如 `Vue 3`、`Docker`、`Redis`、`性能优化`），不写句子、不带 `#`、不与分类名重复。
- 按重要性排序，最重要的在前。

### 5. 确定 title / slug / 日期 / description

- `title`：原文有标题（文首 `#` 标题或已有 frontmatter）就用它；没有才根据内容起一个简短标题（尽量 ≤40 字，直接陈述主题，不加「浅谈/详解/指南」之类套话）。
- `slug`：把标题意译成 2–6 个英文小写单词，用短横线连接（如「Docker 网络模式详解」→ `docker-network-modes`）。先看 `content/posts/` 有没有同名文件，重名就加 `-2` 之类后缀。
- `date` / `updated`：取当前时间，执行 `date "+%Y-%m-%d %H:%M:%S"`（原文 frontmatter 已有 `date` 时保留原 `date`，只更新 `updated`）。
- `description`：一句话摘要，尽量 ≤60 字，说清文章讲了什么 / 解决什么问题，从原文提炼，不夸大。

### 6. 轻量排版（只整格式，不改内容）

- 一级小节统一用 `##`，子节用 `###`；原文层级混乱（全用 `#`、跳级）时按内容层级调整，不重排段落、不增删内容。
- 代码块在能明确判断语言时补语言名（`js`、`python`、`bash`、`sql`、`java` 等），判断不了就不写；代码内容保持原样。
- 标题/代码块前后空行、列表符号、连续空行这类机械排版**不要手工改**，由第 7 步的脚本统一处理。
- 明显的笔误可以修（重复的一行、坏掉的列表缩进），不确定就不动。
- 公式、图片、HTML 片段、`<!-- more -->` 等原样保留。
- 长文省 token 技巧：先 `grep -n "^#" <文件>` 看标题结构判断主题，只读开头和各节首段，不要逐行通读全文。

### 7. 写入并校验

在项目根目录执行（参数按实际替换，统一用 `--key=value`）：

```bash
node scripts/normalize-post.mjs <源文件> \
  --title="文章标题" --slug=blog-post-slug --date="2026-12-18 10:00:00" \
  --categories=前端 --tags="Vue 3,性能优化" --description="一句话摘要" \
  --write
```

- 脚本负责：生成统一 frontmatter、清掉 Hexo 遗留字段 / 重复 H1 / GFM-TOC 目录块、机械排版、把文件写入或移动到 `content/posts/<slug>.md`。
- `--write` 会把源文件从原位置移走（项目外的文件是复制，`content/posts/` 内的原名文件会被重命名）；用户要保留原稿就先提醒或先复制一份。
- 写入后执行 `npm run posts:check` 确认该篇为 `✓`（只处理本篇，不管其它文章）。
- 若本地 `npm run dev` 正在运行，提醒用户新增文章后需重启一次。

### 8. 回复用户

简短输出，不要贴全文：
- 标题、分类、标签、摘要
- 文件 `content/posts/<slug>.md`、链接 `/posts/<slug>/`
- 新建的分类建议或需要确认的点（如有）
- 预览方式（`npm run dev` 或 `npm run build && npm run preview`）

## 边界情况

- 用户说「只选分类/标签，先别写入」：只做第 2–5 步，给出结果，不执行 `--write`。
- 用户说「不要改标题」：`--title` 用原文标题，不改写。
- 用户要把已有文章换分类/补标签：同样走第 2–7 步，对原文件执行，保留原 `date` 和正文。
- 正文引用了本地图片：提醒把图片放到 `public/images/` 并用 `/images/...` 站内路径引用，不要擅自搬文件。

## 分类表维护

- 位置 `content/categories.json`，结构 `{ "categories": [{ "name": "...", "description": "..." }] }`。
- `name` 不要带英文逗号（会被当成分隔符）；保持描述能区分与其它分类的边界。
- 用户要求新增/调整分类时直接编辑该文件，保持 JSON 合法；已有文章不会自动改分类，除非用户要求重新发布那一篇。

## 附带资源

- `scripts/list-taxonomy.mjs`：打印 `content/categories.json` 的分类和现有文章标签。
- `content/POST-TEMPLATE.md`：统一格式模板。
- `scripts/normalize-post.mjs`（项目根目录下）：格式整理与写入。
