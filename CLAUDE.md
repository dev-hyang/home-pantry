# 爱家小助手 home-pantry · 项目规则

这份文件提交在仓库里：换电脑、换 Claude 账号、记忆被清空，规则都还在。更细的跨应用规则在上一级 `homeworks/CLAUDE.md`（本机文件，不在 git 里）。

## 版本号与发布日志
- 版本号格式 `YYYY-MM-DD.N`：**N 是当天第几次发布，新的一天从 1 重新开始**；同一天再发就 +1。
- 不要手改版本号：运行 `node scripts/bump-version.mjs`，它算出下一个版本号，并把 `js/core/version.js`、`index.html`、`sw.js` 里的旧版本号一起换掉。
- **提交标题以版本号开头**：每次发布（升了版本号的提交）的 git 标题写成 `v2026-12-03.30 一句话说清这次变了什么`；同一个版本号拆成多个提交时，写成 `v2026-12-03.30 #1 …`、`v2026-12-03.30 #2 …`（#n 是这个版本的第几个提交）。标题里的版本号必须和这次 `bump-version` 算出的一致。不升版本号的提交（只改文档、CLAUDE.md 等）用 `docs: …` / `chore: …` 前缀，不写版本号。
- 每次升版本号，都要在 `js/releases/YYYY-MM.js`（当月文件）最上面加一条**同版本号**的发布日志（新的一月先新建文件，并在 `js/releases/index.js` 的 `MONTHS` 最前面加一行）（标题 + 1–4 条要点，中英文，写给家里人看，不写技术词；k = new 新功能 / better 改进 / fix 修复）。
- `npm run check:dist` 会同时检查 `dist/` 是不是最新、版本号规则（同一天序号连续、换天从 1 开始、发布日志最上面一条 = 当前版本号），推送前必须通过。

## 每次推送前
1. `node scripts/bump-version.mjs` → 写发布日志 → `npm run build` → `npm run check:dist` → `node --test tests/*.test.mjs`，并对改过的 JS 文件 `node --check`。
2. 改了或新加了页面：在约 390px（手机）和约 1280px（电脑）下都看一遍——间距、大小、对齐一致，不溢出、不重叠、点按区域 ≥ 44px；表单要量整张（控件一样高、不超出所在列）。
   **每次发布（推送 / 部署）一律用「已登录标签页 + 本地 CORS 服务」的办法加载本地版本来验证，验证通过再推送**：`npm run build` 后在 `home-pantry/` 里 `python ~/.claude/cors-server.py 8766`（先确认端口空闲）→ 用户已登录的浏览器里打开 `https://dev-hyang.github.io/home-pantry/` → 把本地 `index.html` 加上 `<base href="http://localhost:8766/">` 后 `document.open/write` 进当前页（登录态在 github.io 源，localhost 不用登录）→ 设 `location.hash` 去要看的页面。390px 用同样的办法写进 iframe。**连的是线上真数据库：只看、只量，不保存 / 不删除 / 不新增**。看完停掉服务、关掉标签页。不要为了方便跳过验证，也不要在 localhost 上替用户登录。
3. 在 homeworks 根目录运行 `node check-shared.mjs`（共享文件的各份副本必须一致；这个脚本在本机根目录，不在仓库里）。
4. 源码、`dist/`、`index.html` 一起提交推送；推送前确认远端没有新提交，不提交别的会话的半成品。

## 其他约定
- 保持模块化：单个文件控制在 300 行以内，超出时拆成独立的组件 / Hook / 工具函数；函数 30–50 行以内。
- 数据库：迁移 SQL 放 `supabase/migrations/`（沿用本文件夹自己的编号），总脚本是 `supabase/schema.sql`；连的是**自己的库**（project ref `pjpbnjjhfuyrxqidwcbn`），配置在 `config.js`。迁移文件夹被 `.gitignore` 忽略（只在本机，不提交、不推送）；新增表还要接入备份 / 还原（`js/core/backup.js` 的 `TABLES`）；每个迁移也要合并进 `supabase/schema.sql`。执行方式见下一节。

## SQL 执行规范（用户已授权：非破坏性的自己直接执行）
- **自己直接执行，不用问**：建表、改表、加列、建索引 / 策略 / 触发器 / 函数、insert、update、select、回填、执行迁移文件。
- **只有这几类要先让用户审核**：`DROP TABLE`、`DROP COLUMN`、`DROP DATABASE`、`DROP SCHEMA`、`DELETE`、`TRUNCATE`。审核时贴出原语句、会动哪些表 / 多少条、怎么撤回，等用户明确说「执行」再跑。
- **怎么执行**：`~/.supabase-cli/node_modules/.bin/supabase db query --linked --project-ref pjpbnjjhfuyrxqidwcbn --file supabase/migrations/NNN_x.sql`。**永远不要用 `db push`**（`supabase/.temp` 链接的是 baby-log 的项目，会把所有迁移重放一遍）。只动 home-pantry 自己的库，不碰 baby-log 那一个。
- **能先看再改**：update / 回填类语句先用 select 看会动多少条；大批量改已有数据先说清楚条数和撤回办法。迁移尽量写成可重复执行（`if not exists`）。
- **每条执行过的 SQL 都在对话里留日志**：语句（长迁移写文件名 + 一句话说明）、在哪个项目 / 数据库、结果（成功 / 影响行数 / 报错）。日志里不写密码、密钥、连接串。
- 代码要能容忍「迁移还没执行」：新列只在有值时才写，写失败时退回不带这一列（参考 `deal_id` 的做法），这样先发代码、后执行迁移也不会出错。
- 后台刷新（同步、定时器）不能冲掉表单里还没保存的输入。
- 页面加载的是打包后的 `dist/`，忘了 `npm run build` 线上跑的就是旧代码。

## 位置只认 place_id（2026-12-06）
- 物品 / 设备的位置以 `place_id`（房间 / 点位）为准：显示、筛选、搜索一律用 `core/place-text.js` 的 `placeText(it)` / `locKey(it)` / `locRoom(it)`，**不要直接读 `it.location` 文字**（改名、换楼层、换语言都不会更新它）。
- 2026-12-06.8 起代码不再读写 `items.location` / `assets.location`（`ITEM_FIELDS` / `ASSET_FIELDS` 已去掉，没有文字兜底）；没选房间就是没有位置。新建 / 导入的物品要位置就带 `place_id`。两列已在 2026-12-06 删除（迁移 130）；撤回快照在本机 supabase/migrations/snapshot_location_2026-12-06.json。
- 体检：`supabase/queries_location_audit.sql`（text_only 应为 0）；要把旧快照对齐成现在的名字，用 `scripts/gen-data-location-sync.mjs` 生成迁移（参考 `data_2026-12-06_location_sync.sql`）。
