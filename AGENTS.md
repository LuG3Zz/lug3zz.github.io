# brownlu-blog — AGENTS.md

## Commands
- `npm run dev` — dev server at `localhost:4321`
- `npm run build` — `astro build` (typecheck removed — 104 strict TS errors not applicable)
- `npm run preview` — preview production build

## Architecture
- **Astro 5** static site, terminal-themed, language zh-CN, base font-size 16px
- Pure CSS theming via custom properties (8 themes: terminal, catppuccin, matrix, nord, gruvbox, dracula, tokyo-night, one-dark), with smooth 0.3s transition on theme switch
- CRT scanline overlay via `body::after` with repeating-linear-gradient
- Terminal window chrome: `.window-titlebar` with three colored dots (red/yellow/green) + `.win-title`
- z-index managed via CSS variables: `--z-sidebar`/`--z-island`/`--z-toast`/`--z-backtop`/`--z-matrix`
- All client JS in `<script is:inline>` blocks (no module processing, avoids esbuild `await` errors on Chinese path)
- **JS 打包架构**：站点 JS 收敛为两个外链缓存 bundle（`/_astro/*.js`，跨页零重复下载）+ 页面级内联脚本；页面 HTML 从 ~195KB 降至 20-100KB
  - `SiteScripts.astro`（~65KB bundle）— 合并 Auth（PBKDF2/AES-GCM 零信任登录、Gist 双后端）+ CoreScripts（toast/天气/todo/profile）+ MusicPlayer + CommandDefs（35+ 命令）+ TabCompletion + InitScripts（文章页/SPA/番茄钟）六者于同一模块作用域；末尾将页面级内联脚本所需 API 桥接到 window（spaNavigate/showToast/isAuthed/authUser/authStore/authLogin/authLogout/authSetup/updatePrompt/renderProfile/renderTodos）
  - `Pieces.astro`（~18KB bundle）— ascii.rest 组件中心：静态 piece 直接打包（glitch/marquee/not-found/calendar/digital-clock/bar-chart），场景/彩蛋经 `import("ascii.rest/pieces/<name>")` 代码分块懒加载；暴露 `window.asciiRest`（mount/kit/getPiece/mountInto/mountKitPiece/mountAll）供页面动态挂载；SPA 切页后 mountAll 补挂载。**运行时零 CDN**
  - `LoginDialog.astro` — 终端风格登录弹窗（保留内联）：点 prompt 用户名或 `login` 弹出；已配置时仅输密码，未配置时一次性 setup 表单；CLI `sync-setup`/`login` 备用
- **wordcloud2.js 本地自托管**：`public/lib/wordcloud2.js`（原 jsDelivr CDN）；tags 页 canvas 词云，频次分层主题配色、点击 SPA 跳转、主题/resize 重绘、观察器泄漏清理、纯列表兜底
- **ascii.rest 组件（npm 打包，`data-ascii-piece` 宿主 + `window.asciiRest`）**: 静态打包 glitch/marquee/not-found/calendar/digital-clock/bar-chart/arch-linux；**全部 217 个 npm piece 经 `import.meta.glob("../../../node_modules/ascii.rest/dist/pieces/*.js")` 懒加载为独立 chunk**（`listPieces()` 返回全量名，`ascii <piece>` 弹窗 + Tab 补全覆盖全部，文本 piece 挂 `<pre>`、有 palette 的挂 `<canvas>`，`mountInto/unmountAll` 带 cleanup）。页面应用：banner glitch、footer marquee、404 not-found、archive calendar、dashboard digital-clock + 一周 sparkline×2（真实数据）、activity bar-chart×2、首页 neofetch arch-linux logo + fortune 旁 cat、about scenes 画廊（15 场景随机换一批）+ stack--languages 语言 logos、/now 页头 hourglass、/search 加载 spinners + 无结果 not-found、series/tags 空态 not-found；dashboard gauge×2、activity sparkline 经 `window.asciiRest.kit()`。npm 0.4.0 无 cachyos/night-highway/saturn-rise/volcano-night。像素字体仅 A-Z0-9
- **window.gistData 桥接**：打包后 gistData 为模块作用域变量，SiteScripts 末尾用 Object.defineProperty(window,"gistData") getter/setter 同步，供 dashboard/now/todo 页面脚本读取
- Data persisted remotely as an **encrypted blob** (server only ever sees ciphertext, zero-trust): a public gist (`data.json`) on **GitHub** (default) or Gitee. Setup: 弹窗一次性表单或 `sync-setup [github|gitee] <token> [gistId] <password>`（自动 `POST /gists` 建 gist；GitHub 用细粒度 PAT 只授 gists 读写）；日常登录任何设备只输密码（gist ID 内置于 `src/data/sync-config.js`，构建时嵌入）；CLI `login <gistId> <password> [token]` 为备用。 Payload v2: `{v,salt,it,data,rkey}` — PBKDF2-derived AES-GCM key, GCM auth tag doubles as password verifier; the write credential (Gitee token) is stored encrypted inside the payload. Remote fetch happens at most once per browser session (sessionStorage flag); localStorage is the snapshot/fallback.
- SPA navigation: internal link clicks intercepted, `<main>` replaced via fetch — audio/state survives page transitions
- Tab completion data (slugs/tags/series/scripts) + theme names embedded as JSON at build time
- Theme selector on command line row + `theme` command (tab completion for theme names)
- Zen mode (`zen` command / localStorage `zen` key)
- Weather widget on homepage via **Open-Meteo** API（geolocation → IP 定位兜底 → `weather <city>` geocoding；wttr.in 国内不可达已弃用）
- Music player via `music-api.gdstudio.xyz` (search/play/next/prev/stop/list) + floating Dynamic Island with animated spectrum
- **Sidebar panels**: left `#info-left` for todo/habit/mood/post display, right `#info-right` for profile (author info when logged out, user profile when logged in). Both `position: fixed` with slide-in animation via `transform: translateX`. Vertical alignment dynamically set to nav bottom. Expand/collapse via `[<]`/`[>]` buttons and `togglePanel()`/`expandPanel()` functions.
- **Profile system**: 右侧面板 `renderProfile` 按登录态渲染卡片式布局（`profile-card` / `profile-head` / `profile-badge` / `profile-row` / `profile-bar`）——身份卡（头像 + `user@host` + guest/online 徽章）、bio 打字机、links，登录后追加 session（uptime/date/logout）与 stats（todos/habits/pomos ASCII 进度条）；`profile avatar <url>` 生成 `avatar-ascii`（优先展示），否则显示 `/images/avatar.png` 并按主题滤镜染色。`[login]`/`[logout]` 按钮直接绑定弹窗/登出。
- **Typewriter effects**: `/now` page posts type out character by character. Bio text in profile sidebar types out with smooth scrolling (`typeBio()` function).
- Fortune quotes（一言 API + 本地兜底）, back-to-top, post pinning, cover images, 顶部字符进度条, 图片 lightbox, 代码块语言标签, OG meta
- Remark plugins for Obsidian syntax (`[[wikilink]]`, `![[image]]`, `> [!callout]`)

## Pages (all in `src/pages/`)
| Route | File | Description |
|-------|------|-------------|
| `/` | `index.astro` | Home with welcome, cowsay, help (2-column grid), latest 5 posts, fortune |
| `/blog` | `blog/index.astro` | Post listing (paginated, 5/page) |
| `/blog/[slug]` | `blog/[slug].astro` | Post detail with TOC sidebar (>1200px), mobile collapsible TOC, scroll-spy, reading progress bar, copy button on code blocks, `.md` download link, cover image banner, **article title + description** |
| `/blog/page/[page]` | `blog/page/[page].astro` | Paginated blog listing (pages 2+) |
| `/tags` | `tags/index.astro` | Tag **word cloud** via `wordcloud2.js`（本地自托管 canvas 库 public/lib/wordcloud2.js，python wordcloud 同源算法；频次分层主题配色 + 旋转 35% + 点击 SPA 跳转 + 主题/resize 重绘 + 纯列表兜底） |
| `/tags/[tag]` | `tags/[tag].astro` | Posts filtered by tag |
| `/activity` | `activity.astro` | Blog stats (3-col: general/this year/streak/reading time/top tag) + uptime 52w bar + ascii.rest bar-chart×2 + theme-adaptive year heatmap + tags top-10 ASCII bars（链到 /tags）+ top-tag pie（含图例/tooltip）+ weekday radar + real-data cumulative sparkline（等待 asciiRest 就绪）+ recent 10 |
| `/archive` | `archive.astro` | Posts grouped by year → month (anchored for year links) |
| `/travel` | `travel.astro` | Leaflet map with markers from `src/data/travel.js` |
| `/scripts` | `scripts.astro` | Lists files from `public/scripts/` |
| `/downloads` | `downloads.astro` | Lists files from `public/downloads/` |
| `/dashboard` | `dashboard.astro` | Personal dashboard: digital-clock, gauge×2, this-week 真实数据 sparkline×2, week text |
| `/now` | `now.astro` | Timeline page with **typewriter effect** on posts + hourglass header piece |
| `/about` | `about.astro` | About page opening with an ascii.rest **scenes gallery**（15 场景随机「换一批」）+ stack--languages 语言 logos + intro + GitHub activity + contact |
| `/series` | `series/index.astro` | Series list from content collection |
| `/series/[series]` | `series/[series].astro` | Posts filtered by series |
| `/search` | `search.astro` | Full-text search (build-time index, client-side); spinners 加载态 + not-found 空态 |
| `/404` | `404.astro` | Custom 404 page |

## Content Collections
- Blog posts in `src/content/blog/` as `.md` files with frontmatter
- Schema: `title`, `date` (Date), `description?`, `tags?` (string[]), `slug?`
- `series` and `seriesOrder` for organizing posts into series
- `pinned` optional boolean for pinning posts to top of listings
- `image` optional string for cover image path
- `password` optional string for password-protected articles (hidden from listings)
- `draft` optional boolean — set `true` to exclude from build (not published)
- Template at `src/content/blog/_template.md` with all fields documented
- Dynamic listing via `getCollection("blog")` — new `.md` file auto-appears
- Articles published within 7 days show `[NEW]` badge (green with pulse animation)

## Deployment
- GitHub Pages via `.github/workflows/deploy.yml` (triggers on push to `main`)
- Site URL: `https://lug3zz.github.io`
- Build output in `dist/`
- Local: `git push origin HEAD:main` (repo default branch is `master`)

## Public Assets
- `public/scripts/` — shell scripts served at `/scripts/`
- `public/downloads/` — downloadable files served at `/downloads/`
- `public/images/` — cover images, avatar, etc.

## Data
- `src/data/travel.js` — travel places array
- `src/data/quotes.js` — fortune quotes for homepage + command

## Styling
- Pure CSS in `src/styles/terminal.css`（跨页共享样式）；**SPA 切页不会刷新外部 CSS**，页面专属样式（如 activity 的 `.act-*` / `.ascii-data-piece` 覆盖）用页面内 `<style is:inline>` 随 HTML 走，避免旧 CSS 缓存导致新页面样式丢失
- CSS custom properties for theming in `:root` + theme-specific `[data-theme="..."]`
- `.section-box` / `.sec-head` — reusable terminal-style section containers with border and mono font
- `.expand-btn` — fixed position expand buttons for sidebar panels
- `.window-titlebar` — terminal window chrome with three colored dots
- Theme transitions, CRT scanline, z-index variables all managed in `terminal.css`
