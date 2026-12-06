# 共享控件说明（home-pantry）

每个控件 = 一段生成 HTML 的小函数（或一个固定的 class + `data-*` 属性）+ 一块 CSS + 可选的全局行为。
这张表就是以后迁到 Vue / Svelte 时的**映射表**：

| 这里的写法 | Vue / Svelte 里对应 |
|---|---|
| 函数参数 / `data-*` 属性 | 组件 props |
| `${…}` 拼进来的子内容 | slot / children |
| 挂在 `document` 上的行为（事件委托） | composable / action（`use:`） |
| `:root` 里的语义变量（`--ok`、`--surface-2`…） | 主题变量，原样保留 |

**约定**：变体用 `data-*` 属性（不用拼类名）；状态用 `is-*` 类或 `aria-*`；类名前缀 `ui-` 的是共享控件；
新页面优先用这里的控件，不要再各写各的。改了控件，要在 390px 和 1280px 下各看一遍。

## 位置

| 文件 | 内容 |
|---|---|
| `shared/ui.css`（母版，姊妹站各留副本） | 徽标、铃铛、提示、箭头、行、选项、弹窗变量、数字框、按钮、按钮条 |
| `shared/ui-form.css` + `shared/ui-form.js`（母版；姊妹站接入时各留副本，并加进 `check-shared.mjs`） | 表单操作条 `ui-formbar`（edit / wizard / dialog / inline）、页头 ⋯ 菜单 `ui-more` |
| `shared/ui-acts.js`（母版，姊妹站各留副本） | 按钮条排序：取消类排前、主按钮排后（`arrangeActs` / `isCancelBtn` / `watchActs`） |
| `styles.css`（home-pantry 自己） | 各页面自己的样式（搜索框、日期框的统一样式也在这里） |
| `js/core/*.js` | 生成 HTML 的函数和全局行为 |

## 控件清单

### 数字 / 金额框 · `numAttrs(kind, over)` · `js/core/ui-num.js`
`<input name="x" ${numAttrs("money")} value="…">`

| 参数 | 取值 | 说明 |
|---|---|---|
| `kind` | `money` · `qty` · `int` · `rate` | 金额（两位小数）· 数量（不限小数）· 整数 · 百分比 |
| `over` | `{ min, max, step, inputmode }` | 覆盖预设；值为 `null` = 去掉该属性 |

输出 `type="number" data-num="…" inputmode min step max`。样式：`input[data-num]`（等宽数字）。
**聚焦整段选中**由 `js/core/num-focus.js` 全局处理（`type=number`、`inputmode=decimal|numeric`），不用在控件上配置。
动态 `min` / `max` 的框（出厂年份、搜索半径等）仍写原生属性。

### 箭头 · `ui-chev` · `shared/ui.css`
`<span class="ui-chev" aria-hidden="true">›</span>`

| 属性 | 取值 | 说明 |
|---|---|---|
| `data-dir` | 省略（›，进入 / 展开）· `down`（▾，收起时转 -90°） | |

父级 `[open]` 时转 90° 的规则写在各容器下（`.xxx[open] > summary .ui-chev`）。`rl-badge-go`（发布日志）在共享文件里，暂未并入。

### 行 · `ui-row` · `shared/ui.css`
`<li class="ui-row 自己的类名" data-variant="…">`，列的排法（grid / flex）写在自己的类名下。

| `data-variant` | 说明 | 最小高 |
|---|---|---|
| 省略 / `record` | 记录行、菜单行：实线分隔，最后一行不画线 | 56px |
| `detail` | "名称：内容"行 | 44px |
| `card` | 自带一圈边框的卡片行，最后一个也有边框 | — |

已换：`inv-row`、`bill-row`、`all-row`、`mrow`、`fa-row`（含债务行 `dd-row` / `dr-row`）、`task-row`、`tpl-row`、`dt-row`、`scan-row`、`as-row`，以及宽屏表格行 `dv-row` / `deal-row`、`ssr-row`、`ask-item`（2026-11-24.54，这几种手机上本来就折叠成两三行）。
不是记录行所以不换：`dl-row`（带圆点的时间线条目）和表单里的控件排版行（`bk-row`、`ai-row`、`amt-row`、`unit-row`、`pick-row`…）。
行为钩子：长按菜单 `data-lp`（`lpAttr(items, title)` 生成）、滑动 `.swipe-src` / `.swipe-alt-src`。

### 可选的一行 · `ui-opt` · `shared/ui.css`
`<… class="ui-opt 自己的类名">`，用在下拉选项、目录项、底部弹窗选项。

| 状态 | 写法 |
|---|---|
| 当前项 | `is-cur` 或 `aria-current="page"` |
| 键盘高亮 | `is-hl` |
| 禁用 | `is-off` 或 `disabled` |

点按区不低于 44px。字号、内边距、边框各用处自己定（弹窗选项加 `fam-sheet-row` 带边框）。

### 底部弹窗 · `sheetHtml({…})` · `js/core/ui-sheet.js`

| 参数 | 说明 |
|---|---|
| `title` | 标题 HTML（调用方转义），可空 |
| `label` | 读屏名字（纯文字） |
| `list` | 选项清单 HTML（选项用 `ui-opt fam-sheet-row`） |
| `closeAttr` | 遮罩和取消按钮都带的属性（如 `data-lp-close`），由调用方的点击处理去关 |
| `cancelText` | 取消按钮文字 |

外观变量：`--sheet-r`、`--sheet-shade`、`--sheet-shadow`（`ask-dlg` 手机端共用）。
键盘与焦点（2026-11-24.33 起，`ui-sheet.js` 里自动生效，调用方不用接线）：出现时焦点移进面板、消失后回到原处；Tab 只在面板里转圈；Esc 点「取消」（长按菜单自己处理 Esc）。背后的页面不会被设成 `inert`，和原生 `<dialog>` 比还差这一点。

### 按钮 · `ui-btn` · `shared/ui.css`
`<button class="ui-btn" data-size="sm" data-tone="primary">保存</button>`（全站按钮已在 2026-11-24.52 全部换成 `ui-btn`，旧的 `btn` 类已删除）

| 属性 | 取值 | 说明 |
|---|---|---|
| `data-size` | 省略（40px，字 15px）· `sm`（34px，字 13px） | 高度算上边框 |
| `data-tone` | 省略 · `primary` · `ghost` · `danger` · `danger-solid` · `dark` · `soft` | 中性 · 主操作 · 描边 · 危险（描边）· 危险（实心红）· 深色 · 浅芥末底 |

手机 / 触屏上小号的视觉高度不变，点按区域靠 `::after` 向外延伸到 ≥44px。上下内边距只给折行留空，高度由 `--btn-h` / `--btn-h-sm` 决定。

### 按钮条 · `ui-acts` · `shared/ui.css`
一组按钮的容器：一个靠右；两个 = 第一个（取消）靠左、第二个（保存）靠右；三个及以上全靠右（删除放最左）；手机（≤480px）两个并排等宽、一个占满一行。
所有表单底部、对话框、税务小表单的按钮条已换成 `ui-acts`（2026-11-24.53）；`ask-acts`、`tax-item-actions`、`deal-confirm-actions`、`sticky-actions`（贴底）是叠在 `ui-acts` 上的修饰类；三个以上按钮的表单条由 `core/form-actions.js` 加上 `ui-acts-split`（等宽平分）。

### 表单操作条 · `ui-formbar` 和 ⋯ 菜单 · `ui-more` · `shared/ui-form.css` + `shared/ui-form.js`
表单底部的按钮条按"表单类型"分 variant（2026-11-25 新增，姊妹站按 ② ~ ⑤ 逐个接入；爱家小助手自己的整页表单底栏 `.sticky-actions` 从 2026-11-25.6 起由 `core/form-actions.js` 统一升级成 `ui-formbar`：按钮上自动补 `data-role`，有上一步 / 下一步的是 wizard，其余是 edit；各页面脚本用的 data-wz / data-action 不变）：

| `data-variant` | 用在哪 | 按钮（从左到右） | 位置 |
|---|---|---|---|
| `edit` | 整页新建 / 编辑一条记录 | 取消 · 保存 | 贴视口底部；页头没有"关闭"，退出靠取消 / 返回键 |
| `wizard` | 分步流程 | 取消 · 上一步 · 下一步（最后一步 保存 / 确认） | 同 edit |
| `dialog` | 弹窗里的小表单 | 取消 · 确认 | 不贴底，弹窗自己定位置 |
| `inline` | 设置页 / 详情页里的一块小表单 | 保存 · 取消 | 不贴底，电脑上靠右 |

- 用 `formBar(variant, [{ role, label, attrs }])` 生成：顺序由它保证（取消 → 上一步 → 其他 → 下一步 → 保存），`role` = cancel / back / extra / next / save；保存 / 下一步自动是主按钮。手机上按钮等宽并排；电脑上取消靠左、其余靠右，按钮不拉满。
- **删除不放在操作条里**：不常用，放页头右上角的 `⋯` 菜单（`formMenu([{ label, attrs, tone }])`，`tone: "danger"` 显示红字）；"加到…"之类的额外操作也收进去。没有菜单项时 `formMenu` 返回空串。
- `--fb-pad`：贴底条要抵消页面左右内边距才能铺满整宽，默认 16px，页面不是 16px 就在容器上设。
- 入口调一次 `watchFormMenus()`：点外面 / Esc / 点了菜单项会把 ⋯ 菜单关上。
- 样式读 `ui-btn` / `ui-opt` 和各站 `:root` 的 `--surface` / `--line` / `--out` / `--sheet-shadow`（都有兜底）。图鉴页 `styleguide.html` 有四种 variant 和 ⋯ 菜单的样例。

### 对话框 · `ask-dlg` / `ask-form` / `ask-acts`
原生 `<dialog>.showModal()`；手机上贴底、电脑上居中。浏览器负责 Esc、焦点、背景不可点。

### 可搜索下拉 · `shared/ui-select.js`
给 `<select>` 加属性即可，不用换标签：

| 属性 | 说明 |
|---|---|
| `data-search` | 不管几个选项都要搜索 |
| `data-nosearch` | 不要搜索 |
| `data-search-min="N"` | 这一个 select 改成 N 个及以上才搜索（默认 9） |

电脑：原位打字筛选的 combobox；手机：只有带 `data-search` 的长下拉才变成弹窗里的搜索 + 清单，其余用原生下拉（刻意的，防止手指落下时选项被换）。

### 多选下拉 · `shared/ui-select-multi.js`
`<select multiple>` 自动换成和单选可搜索下拉同一个外壳（原框 + 小箭头，已选项显示在框里、右边带个数）。真实控件还是那个 `<select multiple>`：读值用 `form.elements.name.selectedOptions`，未保存草稿（`unsaved.js`、`formDraft`）已支持。

| 属性 | 说明 |
|---|---|
| `data-empty` | 一项都没选时框里显示的字 |
| `data-summary` | 页面自己算好的摘要（如「2 期 · $300」）；改完调 `sel._msRefresh()` |
| `data-label`（option 上） | 摘要里用的短名（默认是选项文字） |
| `data-clear` | 「清除」按钮的字 |
| `data-search` / `data-nosearch` / `data-search-min` | 同单选，默认 ≥9 项才能打字筛选 |
| `data-native` | 不要换（保留原生多选框） |

- **收起规则**：单选选完就收；多选不自动收（可能还要继续选），点外面 / Esc / Tab / 「完成」才收，面板底部还有「清除」。
- **电脑**：面板按最长选项加宽（最多约 480px），选项一行，放不下才省略（悬停看全名）。**手机**：从底部弹出面板，搜索框在面板里，长名字最多折两行（没有悬停）。
- 图鉴页 `styleguide.html` 有样例；加 `?touch=1` 可在电脑上看手机的底部面板。

### 可输入的下拉 · `shared/ui-suggest.js`
`<input list="…">` + `<datalist>`（商店、单位、收款方、医疗机构、物品名等）自动换成统一的建议面板，页面不用改。
- 外观：还是那个输入框，右边一个小箭头；点进去 / 聚焦就列出 datalist 里所有选项（当前值高亮，能看到以前的选择），打字按文字筛选，点一项填进框里并收起（派发 `input` + `change`）。**可以填列表以外的值**（和 `<select>` 的区别）。
- 键盘：↑↓ 移动、Enter 选中（没有高亮就照常提交表单）、Esc / Tab 收起。
- **触屏不换**：用浏览器自带的建议条（贴着键盘，不会因为页面滚动点错）。不想换的加 `data-native`。
- 面板是全局唯一的 `position: fixed` 列表；输入框在 `<dialog>` 里时放进该 dialog（否则被压在弹窗下面）。选项来自 datalist，页面重画时 datalist 一起重画即可。

### 下拉控件怎么选（四种，共用同一个外壳）
| 要选什么 | 用什么 | 手机 | 选完 |
|---|---|---|---|
| 只能选一个，选项 < 9 | 原生 `<select>` | 原生 | 浏览器收起 |
| 只能选一个，选项 ≥ 9 | `<select>`（自动变可搜索，`ui-select.js`） | `data-search` 的长下拉 → 底部弹窗 + 搜索框 | 选一项就收 |
| 可以选多个 | `<select multiple>`（`ui-select-multi.js`） | 底部弹窗 + 搜索框 | 不自动收：「完成」/ Esc / 点外面 |
| 可输入、也有以前的选择 | `<input list>` + `<datalist>`（`ui-suggest.js`） | 浏览器自带建议条 | 选一项就收 |

### 筛选 / 目录面板 · `filterPop` / `navPop` / `treePop` · `js/core/filter-pop.js`、`tree-pop.js`

| 函数 | 参数 |
|---|---|
| `filterPop(inner, { id, count, clear, cls, eye })` | 筛选按钮 + 面板；`count` = 已改动的筛选数 |
| `navPop(items, { id, label })` | `items = [{ href, icon, label, current }]` |
| `treePop(nodes, { id, label, actions })` | `nodes = [{ label, icon, href, badge, current, open, children }]` |

### 宽屏筛选条（≥ 1100px，2026-12-04.24 / 12-05.1 起）· `filters-wide.css`、`js/core/filters-wide.js`、`js/core/toolbar-eye.js`
列表页的 `.toolbar`（搜索框 + 下拉）在电脑宽屏上用同一套排法；手机和窄屏照旧（收成「筛选」按钮 + 面板），脚本在窄屏会把改动还原。
- **尺寸**：搜索框、下拉、日期 / 金额框、按钮一律 40px 高、圆角 12px、15px 字；下拉统一 `--fc-w`（196px）宽，换行后一列一列对齐。
- **搜索框**：排在最前面，至少 280px、最宽 640px。
- **常用的 3 个筛选留在行上，其余收进「更多筛选 (n)」**：`filters-wide.js` 在运行时处理，下拉仍是原来的 `<select>`（各页的 id、change 事件不用改）。排序 / 周期这类显示方式（id 含 sort / order，或带 `data-nocount`）不算筛选，留在行上。页面想把某个筛选留在行上，把它排在前面；想改留几个，改 `filters-wide.js` 的 `PIN`。
- **当前筛选标签行**：搜索词、每个改过的下拉各一个标签（带 `aria-label`），点标签去掉那一项；「清除全部」点的是页面原来的 `.clear-filters` 按钮（没有就逐个重置）。下拉的「改过」判定和手机一致：不是第一项，或和 `data-default` 不同。
- **自定义日期 / 金额**（`.tb-field` / `.tb-dates`）：紧跟它的下拉、同一行展开；收进「更多筛选」时跟着它的下拉一起走。
- **眼睛**：页头右上角一只图标（`toolbar-eye.js` 在页头 `.head-acts` 里补的 `.tb-eye-head`，窄屏隐藏）；筛选条里不再有眼睛和小字。
- **页头右边摊开的筛选**（`filterPop`，shell-wide.css 摊开的那批）：下拉 / 搜索框同样 40px 高，底边对齐，眼睛只留图标。
- **新页面**：用 `.toolbar` + `input[type=search]` + `select` 就自动套用，不用写页面自己的 CSS。不要再写 `.xxx-toolbar` 各自的宽度；确实要特殊处理的，写在 `filters-wide.css` 里。
- **注意**：`filters-wide.js` 的 MutationObserver 里，任何会改 DOM 的更新都要「内容没变就不写」，否则会自己触发自己，页面卡死（2026-12-05 踩过）。

### 窄屏筛选条（< 1100px，2026-12-05.4 起）· `filters-narrow.css`、`js/core/filters-sheet.js`、`js/core/filters-wide.js`
和宽屏那一节配成一对：同一个 `.toolbar`、同一份 DOM，宽屏摊开、窄屏收起。
- **一行**：搜索框（撑满）+「筛选 (n)」按钮 + 眼睛图标（最右端，只留图标，不再进面板）。页面有 ≥ 2 个下拉才收（`shared/compact-filters.js`；≥ 441px 的收法写在 `styles.css`「搜索框 + 筛选按钮统一」一节）。
- **当前筛选标签行**：筛选改过的条件显示成标签，一行放不下就左右滑，点标签去掉那一项，末尾「清除全部」；窄屏不放搜索词标签（它就写在搜索框里）。和宽屏共用 `filters-wide.js` 的 `chipsOf` / `refresh`，视觉 34px、点按区域靠 `::after` 延伸到 ≥ 44px。
- **面板**：手机（≤ 640px）是**底部弹窗**——遮罩（`.fs-back`）、圆角顶、底部「完成」按钮（工具条面板的 `.tb-foot` 由 `filters-sheet.js` 补，页头筛选的 `.fpop-foot` 由 `filterPop()` 直接生成）；点遮罩 / 完成 / Esc 收起。平板（641–1099px）仍是贴着按钮的下拉。目录面板（`navPop` / `treePop`）不变。
- **层级**：弹窗出现时，外面带层级的祖先（粘性工具条、页头）会被临时加上 `.fs-lift`（抬到 `--z-sheet`），否则弹窗被关在祖先的层级里，会被底部导航和顶栏盖住。
- **从标签行点「清除全部」**：`filters-wide.js` 的 `clearAll` 点页面原来的 `.clear-filters`，点之前先摘掉 `.tb-head` 类——否则共享的 `compact-filters.js` 会让重画后的面板保持打开，窄屏就弹出底部弹窗。
- **还没并进来**：`filterPop` 页面（页头右边的筛选）只统一了弹窗外观，没有标签行；手写的搜索条（`.tax-fbar`、`.st-tools`、`.bank-acct-bar`、`.inv-filters`、`.debt-pf`、`.src-dd`）还没迁到 `.toolbar`。

### 点按区域 · `touch-targets.css`（2026-12-05.5 起，手机 ≤ 640px 和触屏）
小控件视觉大小不变，点按区域一律 ≥ 44px；新写的小控件照这个做，不要自己再量一遍：
- 药丸选择 `.chip` / `.chip-check` / `.fchip`、数量步进 `.qty` / `.shop-qty` 的 +/−、编辑铅笔 `.task-edit`、链接按钮 `.link-btn` / `.linkbtn` / `.link-name`：用 `::after { position: absolute; inset: -Npx }` 向外延伸（和 `ui-btn`、`.qdel` 同一个做法；元素要 `position: relative`，且父级没有 `overflow: hidden` 裁掉它）。
- **例外：滚动行里的药丸**。`.chips` 是 `overflow-x: auto`，浏览器会把 `overflow-y` 一并算成 `auto`，里面的 `::after` 会被裁掉，所以 `.chips .chip` / `.chips .chip-check span` 直接 `min-height: 44px`（视觉就是 44px）。以后凡是带 `overflow: auto / hidden` 的容器里的小控件都一样，不能靠 `::after`。
- 勾选 / 开关一行 `.check` / `.check-inline` / `.switch`：整行 `min-height: 44px`。
- 输入框：手机上一律不低于 `--control-h`（44px）；`.shop-qty` 里和 +/− 并排的两个框 40px。
- 已经达标、不用再加的：`.qdel`（× 删除，自带 `::after`）、`.act-more` 的 ⋯（44px 圆形）、`ui-btn`。
- 三个链接按钮类（`.link-btn` 松针绿带下划线、`.linkbtn` 粗体墨色、`.link-name` 粗体名字）外观有意不同，只统一了点按区域。

### 设计刻度 · `styles.css` 的 `:root`（2026-12-05.3 起）
新样式只许用这些，不要再写字面值（`styles.css` 里原来的字面值已全部换过）：

| 类别 | 变量 | 说明 |
|---|---|---|
| 内容宽度 | `--page-w` | 920px，内容列和悬浮按钮的位置都读它 |
| 圆角 | `--r-lg` / `--r-md` / `--r-sm`、`--r-pill` | 14 / 10 / 8px；药丸和圆形徽标用 `--r-pill`（不再写 99px / 999px） |
| 字号 | `--fs-xs` 12 · `--fs-sm` 13 · `--fs-md` 14 · `--fs-base` 15 · `--fs-lg` 16 | 不用半像素（12.5 / 13.5 / 11.5 已全部收成整数） |
| 阴影 | `--shadow-float` / `--shadow-pop` / `--shadow-modal` | 悬浮按钮、菜单和下拉面板、对话框和提示条；弹窗外观另见 `--sheet-shadow` |
| 层级 | `--z-filter` 14 · `--z-pop` 15 · `--z-crumb` 16 · `--z-topbar` 20 · `--z-minibar` 22 · `--z-fab` 25 · `--z-selbar` 26 · `--z-totop` 28 · `--z-menu` / `--z-nav` 30 · `--z-toast` 50 · `--z-sheet-back` 60 · `--z-sheet` 61 · `--z-scan` 400 | 数值大的盖在上面；卡片内部的局部叠放（1 / 2 / 3）不用变量 |
| 固定色 | `--del-bg` / `--del-bg-ready`（滑动删除）、`--gold`、`--series-1/2/3`（已发 / 待收 / 已收这类三色系列） | 深浅模式都不变；其余颜色一律读语义变量（`--ok`、`--out`…） |

### 上一个 / 下一个 · `ui-seq` · `shared/ui-seq.js`（2026-12-01.18 起）
- 用在「清单 → 详情页」：在详情页里接着看清单的前一条 / 后一条，不用退回清单再找；顺序就是进来时清单的筛选和排序。
- 用法：进详情的那一刻 `seqSave(key, 清单完整的 id 列表)`（要存**完整**结果，不是「继续加载」截断后画出来的；顺序要和清单画出来的一致）；详情页 `seqNav(seqLoad(key), id)` → `seqHTML(nav, {prev, next, group}, "card" | "bar", hashOf)`；全站只绑一次 `seqBind(网址 => go(网址, {replace:true}))`（在 `js/app/route.js`）。
- `card` = 名称卡 / 页头 `head-acts` 里的小条（电脑，小号按钮，和旁边的 ⋯ 同高）；`bar` = 手机底部悬浮条（手机上 card 隐藏、bar 显示，位置同 `.inv-selbar`，让开底部导航）。快照里没有当前这条（不是从清单进来的）就不画。用 replace 跳转，历史不增加，退出一次回到清单。键盘 ← → 也可以（输入框里不触发）。
- 服务器分页的清单（花费、收入）：`seqSave(key, ids, 还有下一页吗)`；翻到已读的最后一条，「下一个」带 `labels.moreHash`（`#seq-more:<种类>`），由 `js/app/seq-lists.js` 的 `listSeqMore` 先读下一页再跳，计数显示成 `30 / 30+`。
- 已接入：物品（`js/pantry/inv-seq.js` 按清单顺序算）、设备（`house/asset-list.js` 每次画清单时存）、花费明细、收入明细（`app/seq-lists.js`）、账单明细 → 周期性账单枢纽页 / 一次性账单页（`bills/bill-seq.js`，按账单去重，条目写成 `b:<id>` / `ot:<id>`）。账单缴费记录、一次性账单缴费记录、设备保养记录（子清单：清单每次画时存 `billpay` / `medpay` / `maint`，详情页用 `js/core/seq-row.js` 的 `seqPair`，离开那一块由 `route.js` 清掉）。姊妹站：牧羊人（shepherd）的就诊详情已接入（2026-12-02.1；`shepherd/js/shared/ui-seq.js` 是逐字副本，已在 check-shared.mjs 登记；样式放它自己的 app.css，带「【待搬】」；另配 `scroll-restore.js`：从就诊 / 化验详情返回清单恢复位置）。小月亮、家庭学堂、种子账本的记录都是弹窗 / 行内编辑，没有按记录的详情页，不需要。
- 样式暂放 `styles.css` 末尾（带「【待搬】」注释）；姊妹站接入时连同 `shared/ui-seq.js` 一起搬进 `shared/ui.css`（母版）并同步四份副本，再在 `check-shared.mjs` 登记。

### 徽标 / 铃铛 / 提示 · `shared/ui.css`

| 控件 | 类名 | 属性 |
|---|---|---|
| 徽标 | `ui-badge` | `data-tone`（ok · warn · caution · danger · accent）、`data-size`（sm · lg）、`data-shape`（dot · count）、`data-soft`、`data-outline` |
| 铃铛 | `ui-bell` | `data-size`、`data-anchor="top-left"` |
| 提示 | `ui-hint` | `data-tip`（文字）、`data-mode`（sup · inline）、`data-size`（sm · md · lg） |

### 其他全局行为

| 行为 | 怎么用 |
|---|---|
| 文字框自动长高 | `<textarea data-autosize>`（`js/core/autosize.js`） |
| 日期 / 月份框 | 直接写原生 `type="date"` / `"month"`；全站统一样式（宽度 100%、和文字框一样高、`appearance: none`），不需要控件函数 |
| 搜索框 | 直接写原生 `type="search"`；`appearance: none`，高度跟旁边的下拉对齐 |

## 还没做的

- `rl-badge-go` 并入 `ui-chev`（要和姊妹站一起改共享文件）。
- 选人面板、长按菜单换成原生 `<dialog>`（现在只补了焦点和 Esc，背后页面不是 `inert`）：选人面板跟着页面重画，换成 `<dialog>` 要在每次重画后补一次 `showModal()`，暂不做。
- 姊妹站还没用上这些控件：样式已随 2026-11-24.41 同步进各自的 `shared/ui.css`，要用时直接写 `ui-chev` / `ui-row` / `ui-opt`（姊妹站没有 `--r-md` / `--r-sm`，用了兜底值）。
- 死代码清理（2026-11-24.32 / .46）：`purchase-row`、`tl-item`、`tatt-row`、`med-li`、`ks-row`、`hb-row`，以及时间线 `.tl` 的 `tl-mark` / `tl-dot` / `tl-today` / `tl-undated`、`hb-list` 的样式都已删除（JS 里没有使用）。

## 按钮高度的例外（2026-11-24.45 起）
标准是默认 40px / 小号 34px；下面这些有意保持原样：
- 图标小按钮（× 删除、⋯、月份切换）：32px 左右的方形。
- 和输入框并排的按钮（净资产表单、「关联设备」那一行的按钮）：跟输入框一样高（44px）。
- 分段控件 `seg-btn`、筛选面板触发键 `fpop-btn`、向导里的 `sd-grp` 大选择按钮（48px）。
- 里面有两行字的按钮（例如「用 Closing Disclosure 自动填」）：被文字撑高。

## 姊妹站推广情况（2026-11-24）
按钮 `ui-btn`、按钮条 `ui-acts`（含 `ui-acts.js`）、箭头 `ui-chev`、菜单行 `ui-row`（baby-log / homeschool / shepherd 的 `mrow`）已在四个姊妹站换完，旧类名已删。
姊妹站的主按钮色 / 圆角在各自 `app.css` 的 `:root` 里用 `--btn-primary-bg` / `--btn-primary-ink` / `--btn-r` 设置。
没换的：seed-ledger 的左右两栏 `row`、homeschool 的时间线 `tl-item`、各站行内操作区 `acts` / `sec-acts`、页头操作条 `actions` / `page-acts`（结构不同，不是同一种控件）。姊妹站没有自制下拉面板，所以没有 `ui-opt` 要换。
