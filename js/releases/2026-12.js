/* 发布日志 2026-12 月的记录（最新在最上面）。新的一月：新建 js/releases/YYYY-MM.js，并在 js/releases/index.js 里加一行。
 * 每次推送：升 js/core/version.js 的 APP_VERSION，同时在当月文件最上面加一条同版本号的记录（没有这一条就不出提示）。
 * 写给家里人看：一句话标题 + 1–4 条短要点，k = new 新功能 / better 改进 / fix 修复，不写技术词。 */
export const RELEASES = [
  { v: "2026-12-21.8", title: { zh: "一次性账单：记电话和付款网址，同一家自动带出", en: "One-time bills: billing phone and payment site, filled in for the same provider" }, items: [
    { k: "new", zh: "一次性账单可以记 Billing 电话和付款网址；账单和「记一次沟通」页上点一下就能打电话或去网上付款，拍账单也会识别。", en: "One-time bills can store a billing phone and payment website; tap to call or pay online from the bill and the Log a call page. Scanning a bill picks them up too." },
    { k: "better", zh: "同一家机构的新账单，自动带出以前的电话和付款网址；担保人也一样时，带出 Guarantor ID。", en: "A new bill from the same provider fills in the earlier phone and payment site, and the Guarantor ID when the guarantor is the same." },
    { k: "better", zh: "Account # 可能每次就诊都换，所以只提示这家上次用的号，点「填上」才填。", en: "Account # can change with each visit, so the last one used is only suggested; tap Use to fill it in." },
  ] },
  { v: "2026-12-21.7", title: { zh: "一次性账单：Account #、Guarantor ID 等编号都能记", en: "One-time bills: keep Account #, Guarantor ID and other numbers" }, items: [
    { k: "new", zh: "医疗账单多了「账户号 Account #」，还能「加一个编号」：Guarantor ID、第二个理赔号、就诊号等；别的一次性账单也能加。", en: "Medical bills now have an Account # field, plus Add a number for Guarantor ID, extra claim numbers, visit numbers and more; other one-time bills can add numbers too." },
    { k: "new", zh: "表单里点「这些号有什么区别？」，看每种号是什么、什么时候用。", en: "Tap What's the difference between these numbers? on the form to see what each one is and when you need it." },
    { k: "better", zh: "账单和「记一次沟通」页上列出全部编号，点一下就复制，打电话时照着念。", en: "The bill and the Log a call page list every number; tap one to copy it or read it out on the phone." },
    { k: "fix", zh: "拍账单时 Account # 和账单号分开填，同一家的下一张账单不会再被误认成重复。", en: "Scanning now keeps Account # apart from the bill number, so the next bill from the same provider is no longer mistaken for a duplicate." },
  ] },
  { v: "2026-12-21.6", title: { zh: "账单概览：省下的钱", en: "Bills overview: money saved" }, items: [
    { k: "new", zh: "账单概览最下面多了「省下的钱」：今年和累计一共省了多少、涉及几张账单，按保险后来付了、医院减免、谈价折扣、经济援助分开列。", en: "The bills overview now ends with Money saved: how much was saved this year and in total, on how many bills, split by later insurance payments, provider reductions, negotiated discounts and financial assistance." },
  ] },
  { v: "2026-12-21.5", title: { zh: "一次性账单：分期付款", en: "One-time bills: payment plans" }, items: [
    { k: "new", zh: "和医院谈好分期后，点「分期付款」排出每期日期和金额（可以平均分，也可以逐期改）。", en: "After agreeing on installments, tap Payment plan to set each payment's date and amount (split evenly or edit each one)." },
    { k: "new", zh: "账单上列出各期：已付、付了一部分、待付；每期快到期时提醒，写明第几期、这期还差多少。", en: "The bill lists each installment as paid, partly paid or to pay, and reminds you before each one is due with how much is left on it." },
  ] },
  { v: "2026-12-21.4", title: { zh: "一次性账单：记一次沟通，到日子提醒跟进", en: "One-time bills: log calls and get follow-up reminders" }, items: [
    { k: "new", zh: "账单上多了「记一次沟通」：找的谁、参考号、说了什么，下次谁打电话都知道上次说到哪了。", en: "Bills now have Log a call: who you talked to, the reference number and what was said, so whoever calls next knows where things stand." },
    { k: "new", zh: "填了「哪天再跟进」，到那天提醒里会出现一条，点「已跟进」就收起。", en: "Add a follow-up date and a reminder shows up that day; tap Followed up to clear it." },
  ] },
  { v: "2026-12-21.3", title: { zh: "一次性账单：「不用付了」和「一次付清有折扣」", en: "One-time bills: Nothing to pay and Pay in full with a discount" }, items: [
    { k: "new", zh: "账单上多了「不用付了 / 减免」：保险后来付了、医院核销或减免、经济援助，记一条就从余额里减掉；全部减完，账单显示「不用付了」，不再提醒。", en: "Bills now have Nothing to pay / reduced: when insurance pays later, the provider writes it off or reduces it, or assistance is approved, record it and it comes off the balance; once it reaches zero the bill shows Nothing to pay and reminders stop." },
    { k: "new", zh: "「一次付清（有折扣）」：填实际付了多少，差额自动记成谈价折扣，账单上写「省了多少」。", en: "Pay in full (discount): enter what you actually paid and the difference is saved as a negotiated discount, with the savings shown on the bill." },
    { k: "better", zh: "减免和折扣不算花费，花费只算真正付出去的钱；填了自付金额的账单，后来的减免也能正确扣掉。", en: "Reductions and discounts aren't counted as spending; only money actually paid is. Later reductions now come off correctly even when a patient amount was entered." },
  ] },
  { v: "2026-12-21.2", title: { zh: "收款方：同一家店的不同写法合成一行", en: "Payees: different spellings of the same store shown as one" }, items: [
    { k: "better", zh: "花费 → 收款方里，COSTCO WHSE 各门店、WWW COSTCO COM 和 Costco 合成一行「Costco」，下面写门店、网购各花了多少；Amazon、Aldi、Jewel-Osco、Target、Walmart、Weee! 等也一样。", en: "In Spending → Payees, Costco warehouses, costco.com and Costco now show as one Costco row with in-store and online totals; Amazon, Aldi, Jewel-Osco, Target, Walmart, Weee! and others too." },
    { k: "better", zh: "展开这一行能看到合并了哪几种写法、各自金额和门店 / 网购；原来的名字不改，加油和会员费仍单独一行。", en: "Expand the row to see which names were combined, with amounts and in-store / online; original names are kept, and gas and memberships stay separate." },
  ] },
  { v: "2026-12-21.1", title: { zh: "商店洞察算全了：同一家店合成一家，分门店和网购", en: "Store insights now count everything, one entry per store, split in-store and online" }, items: [
    { k: "fix", zh: "刷卡记下的整笔购物（比如 Costco、Aldi、Jewel 的超市杂货）现在也算进商店洞察，花费和去了几趟不再偏少。", en: "Whole card purchases (like groceries at Costco, Aldi or Jewel) now count in Store insights, so spending and trips are no longer too low." },
    { k: "better", zh: "同一家店的不同写法合成一家：COSTCO WHSE 门店和 WWW COSTCO COM 网购都是 Costco，排行里分开写门店几趟、网购几单。", en: "Different spellings of the same store are combined: Costco warehouse and costco.com are both Costco, with in-store trips and online orders shown separately." },
    { k: "better", zh: "加油（Costco Gas）、会员费（Amazon Prime）和账单不算进商店。", en: "Gas (Costco Gas), memberships (Amazon Prime) and bills are not counted as store shopping." },
  ] },
  { v: "2026-12-20.4", title: { zh: "咩咩可以为每台设备写一份保养指南", en: "Mie Mie can write a care guide for each device" }, items: [
    { k: "new", zh: "保养指南里点「让咩咩写一份」：按这台设备的品牌、型号、年份和保养记录，写出定期保养清单、自己怎么做、什么时候叫人；有检查卡的设备只补卡上没写到的。", en: "In a device's care guide, tap Ask Mie Mie to write one: a maintenance checklist, DIY steps and when to call a pro, based on the brand, model, age and service log; for devices with a check card it only adds what the card doesn't cover." },
    { k: "new", zh: "写好的存在设备上，家里人打开都能看，不用每人各问一次；记保养的「这次要做什么？」也会提示去看。", en: "The guide is saved on the device so everyone in the family can read it without asking again; What should I do this time? on the service form points to it." },
  ] },
  { v: "2026-12-20.3", title: { zh: "每台设备都有「保养指南」", en: "Every device now has a care guide" }, items: [
    { k: "new", zh: "设备页多了「保养指南」：多久保养一次、上次和下次、用了几年，日常要点和检查卡（有的设备才有）；没写到的可以直接问咩咩要一份保养清单。", en: "Each device has a Care guide: how often to service it, last and next service, its age, key points and the check card where available; ask Mie Mie for a checklist on anything not covered." },
    { k: "better", zh: "记保养的表单上方多了「这次要做什么？」，点开看要点，不熟悉的设备也知道该做什么。", en: "The service form now starts with What should I do this time?, so you know what to do even on an unfamiliar device." },
  ] },
  { v: "2026-12-20.2", title: { zh: "提醒可以「稍后提醒」或「跳过这一次」", en: "Reminders can be snoozed or skipped this time" }, items: [
    { k: "new", zh: "今日页和注意事项里每条提醒的 ⋮ →「稍后提醒…」：明天、一周后、一个月后、三个月后再提醒；有到期日的（账单、保养、季节任务…）还能「跳过这一次」，下次到期再提醒。", en: "Each reminder's ⋮ menu now has Remind me later…: tomorrow, in a week, a month or 3 months; reminders with a due date (bills, maintenance, seasonal tasks…) can also be skipped this time and come back next time they're due." },
    { k: "new", zh: "全家共用：一个人延后了，家里其他人也不再看到；注意事项页底部「已延后」里可以随时恢复。", en: "Shared with the family: once someone snoozes a reminder, everyone stops seeing it; restore it any time under Snoozed at the bottom of the alerts page." },
  ] },
  { v: "2026-12-20.1", title: { zh: "登录提醒点进去就能处理；账单卡的 ⋮ 回到右上角", en: "Sign-in alerts open where you can act; bill card menu back in the corner" }, items: [
    { k: "fix", zh: "可疑登录的提醒以前点进去是家人列表，找不到要处理的那条；现在直接到那位家人的「登录记录」，待确认的排在最上面（不管多久以前）。", en: "Suspicious sign-in alerts used to open the family list; they now open that person's sign-in records with the ones to confirm at the top, however old." },
    { k: "new", zh: "可疑登录不止一条时，注意事项页和登录记录里都有「全部是家人」，一次确认完。", en: "When there are several suspicious sign-ins, the alerts page and sign-in records offer All are family to confirm them in one go." },
    { k: "fix", zh: "周期性账单卡片的 ⋮ 固定在卡片右上角，不再跟着标题落在中间。", en: "The ⋮ menu on recurring bill cards now sits in the top-right corner instead of floating beside the title." },
  ] },
  { v: "2026-12-19.7", title: { zh: "储藏概览多了「商店洞察」", en: "Pantry overview now has store insights" }, items: [
    { k: "new", zh: "最常去哪家店、在哪家花得最多（本月 / 本季 / 今年，默认今年），以及各店排行。", en: "Which store you visit most and where you spend most (this month, quarter or year; this year by default), plus a store ranking." },
    { k: "new", zh: "「哪家便宜」：同样的东西在两家以上买过时，哪家单价最低、便宜多少。", en: "Where it's cheaper: for things bought at two or more stores, which one has the lowest unit price and by how much." },
    { k: "new", zh: "「涨价提醒」：近一年常买的东西，最近一次明显比以前贵的。", en: "Price increases: things you buy often whose latest price is clearly higher than before." },
  ] },
  { v: "2026-12-19.6", title: { zh: "「钱 · 本月」改成和上月同一段日子比", en: "Spending this month is now compared with the same days last month" }, items: [
    { k: "fix", zh: "今日页「钱 · 本月」以前拿本月到今天和上月整月比，月初总显示「比上月少」；现在和上月 1 号到同一天比，例如 12 月 1–19 日比 11 月 1–19 日。", en: "Spending this month used to compare month-to-date with all of last month, so early in the month it always looked lower; it now compares with the same days last month, for example Dec 1–19 against Nov 1–19." },
  ] },
  { v: "2026-12-19.5", title: { zh: "今日页多了「此刻相关」", en: "Today now has a Right now section" }, items: [
    { k: "new", zh: "有内容时才出现：购物车里哪几样正在特价、今晚可以先吃快过期的、这个月还没做的季节任务，点一下直接去。", en: "Shows up only when relevant: cart items that are on sale, food to eat tonight before it expires, and seasonal tasks left this month; tap to go straight there." },
  ] },
  { v: "2026-12-19.4", title: { zh: "今日页直接列出今天要做的事", en: "Today now lists the actual things to do" }, items: [
    { k: "new", zh: "「今天要做」列出最要紧的 5 件具体的事（逾期账单、要补的东西、该保养的设备…），每件旁边就有按钮：看账单、加入购物车、勾掉，不用先点进别的页面。", en: "To do today lists the 5 most urgent items (overdue bills, things to restock, equipment due for upkeep…), each with its own button: view bill, add to cart, tick off, without opening another page first." },
    { k: "better", zh: "同一类最多列 2 件，不会被一种提醒刷屏；数字和「全部待办和提醒」一样。", en: "At most 2 of the same kind, so one type can't fill the list; the number matches All to-dos and reminders." },
  ] },
  { v: "2026-12-19.3", title: { zh: "今日页改版：不再左右轮播，一屏看完", en: "Today page redesigned: no more sliding cards, everything on one screen" }, items: [
    { k: "better", zh: "问候下面一句话说清今天有几件事要处理、购物车里有几项。", en: "A line under the greeting says how many things need handling today and how many items are in the cart." },
    { k: "better", zh: "快捷操作挪到最上面一排，手机上左右滑；点最后的「编辑」增删、排序。", en: "Shortcuts are now a row at the top (swipe on phones); tap Edit at the end to add, remove or reorder." },
    { k: "new", zh: "「家里状况」四个小格子：储藏、购物车、本月花了多少、待缴账单（最早逾期 / 下一笔是哪个），点哪格进哪页。", en: "At home shows four tiles: pantry, cart, spending this month and bills due (oldest overdue or next one); tap a tile to open it." },
    { k: "better", zh: "问咩咩缩成一行放在下面；房产、车辆的入口在「房屋」页里。", en: "Ask Baa Baa is now a single line at the bottom; properties and cars are under the Home tab." },
  ] },
  { v: "2026-12-19.2", title: { zh: "账单详情多了「缴费趋势」图", en: "Bill pages now show a payment trend chart" }, items: [
    { k: "new", zh: "打开一条周期性账单，缴费记录上面多了「缴费趋势」：月付的按月画近 12 个月，季付、年付的按每一笔画，虚线是平均。", en: "Each recurring bill now has a Payment trend card above its records: monthly bills show the last 12 months, quarterly and yearly bills show each payment, with a dashed average line." },
    { k: "new", zh: "上面四个数字：合计、平均、最高的一次、最近一次比之前平均高还是低（涨了标红，降了标绿）。", en: "Four numbers on top: total, average, the highest payment, and whether the latest one is above or below the earlier average (red if up, green if down)." },
  ] },
  { v: "2026-12-19.1", title: { zh: "今日页和储藏的「要补货」数字对得上了", en: "Restock numbers on Today and Pantry now match" }, items: [
    { k: "fix", zh: "今日页、储藏概览、注意事项、储藏目录上的「要补货」用同一个算法：缺货、少货、快用完都算，汽车房屋消耗品也算，设为不提醒的不算。", en: "Today, the pantry overview, attention items and the pantry menu now count items to restock the same way: out, low and running low, including car & home supplies, excluding muted items." },
    { k: "better", zh: "已经加进购物车的，只算在「购物车」里，不再在「要补货」里重复算；点「要补货」直接滚到「该补货了」，清单行数和数字一样。", en: "Items already in the cart only count under Cart, not again under To restock; tapping To restock jumps straight to the restock list, which has the same number of rows." },
    { k: "new", zh: "快到期的食材单独一行「临期食材」，点进去就是「先吃这些」，全部列出。", en: "Expiring food now has its own row; tapping it opens the full Eat these first list." },
    { k: "better", zh: "储藏概览卡片上的缺货 / 少货只算会提醒的；设为不提醒的另用灰色「🔕 n」标出来。", en: "Pantry cards count only items you get reminded about; muted ones show separately as a grey 🔕 n." },
  ] },
  { v: "2026-12-17.6", title: { zh: "买卖计划的步骤说明在大屏上更好读", en: "Buy / sell plan steps are easier to read on a big screen" }, items: [
    { k: "better", zh: "买房 / 买车 / 卖房 / 卖车的每一步：「怎么做」和「常见的坑」并排，不再一行拉满整屏；看房 / 看车清单的勾选项分两栏。手机上照旧。", en: "Each step of the buy / sell home and car plans shows How to and Common pitfalls side by side instead of one very long line; the viewing checklists use two columns. Phones are unchanged." },
  ] },
  { v: "2026-12-17.5", title: { zh: "电脑大屏上，长列表分两栏，不再一行拉满整屏", en: "On a computer, long lists use two columns instead of one stretched row" }, items: [
    { k: "better", zh: "注意事项、账单的缴费记录、银行 / 信用卡 / 钱包 / 投资账户、补货日志、家庭统计的「最常买」：够宽就分两栏，名字和金额 / 按钮离得近，一屏看到更多。", en: "Alerts, bill payment history, bank / card / wallet / investment accounts, the shopping log and Most bought in family stats now use two columns on a wide screen, keeping names close to amounts and buttons." },
    { k: "better", zh: "房产 / 车辆卡片里的资料、本月预算分两列；设置页的分块在很宽的屏幕上两栏排。", en: "Property and car cards, and this month's budget, use two columns; settings sections flow in two columns on very wide screens." },
    { k: "better", zh: "税务：家庭情况的勾选项铺成网格，账户与开户、事件指南两张一排；导出打印的选项和按钮排在一行。手机上都照旧。", en: "Taxes: household checkboxes form a grid, account and event guides sit two per row; export options and buttons share one line. Phones are unchanged." },
  ] },
  { v: "2026-12-17.4", title: { zh: "电脑大屏上，「切换视图」直接摊开成一排", en: "On a computer, view switches are laid out as one row" }, items: [
    { k: "better", zh: "库存（物品 / 分类）、花费概览（不含 / 含账单）、特价（按商品 / 列表 / 卡片）、账单概览（按资产 / 按周期）、注意事项（按模块 / 按优先级）：大屏上几种视图并排成一排按钮，一眼看到当前是哪种，点一下就换，不用先点开菜单。手机上照旧。", en: "Inventory (items / categories), Spending overview (without / with bills), Deals (by item / list / cards), Bills overview (by asset / by cycle) and Alerts (by area / by priority): on a big screen the views sit side by side as one row of buttons, no menu to open first. Phones are unchanged." },
  ] },
  { v: "2026-12-17.3", title: { zh: "电脑大屏上，借贷页铺满整个屏幕", en: "Loans use the whole screen on a computer" }, items: [
    { k: "better", zh: "贷款详情不再只占左边一块：「贷款概览」和「最近还款」并排，目录分两列；摊还表的说明放在表格右边。", en: "Loan details now use the full width: Loan overview and Recent payments sit side by side, the menu has two columns, and the amortization notes sit to the right of the table." },
    { k: "better", zh: "全部借贷 / 资产融资 / 个人借贷：「现在欠的钱」和「按对方」并排；大屏上「按对方」直接是可排序的表格（带进度条），不用再点「切换视图」。手机上照旧。", en: "All loans / Asset financing / Personal: Owed now and By person sit side by side; on a big screen By person is a sortable table with progress bars, no view switch needed. Phones are unchanged." },
    { k: "better", zh: "额外还本金、对账单校准、关联账单这几张表单不再拉满整屏；额外还本的表单和「其他流水」并排。", en: "The extra principal, statement check and link forms no longer stretch across the screen; the extra principal form sits next to Other transactions." },
  ] },
  { v: "2026-12-17.2", title: { zh: "摊还表显示实际还款，提前还本金后自动重排", en: "The amortization table shows what you actually paid and re-plans after extra principal" }, items: [
    { k: "new", zh: "贷款的摊还表默认是「实际 + 未来」：已还的期按真实拆分，额外还本金单独一行，往后按现在的余额重新排；月供不变，只是利息变少、本金变多、早几期还清。", en: "The loan's amortization table now defaults to Actual + ahead: paid installments use the real breakdown, extra principal gets its own row, and the rest is re-planned from today's balance. The monthly payment stays the same, with less interest, more principal and an earlier payoff." },
    { k: "new", zh: "表上方一句话和原计划比：少付多少利息、早几期还清；随时可以切回「原计划」。", en: "A line above the table compares with the original plan: how much interest you save and how many payments sooner; switch back to Original plan any time." },
    { k: "fix", zh: "「预计还清」从下一期还款日往后数，不再从今天数。", en: "Expected payoff now counts from the next due date instead of today." },
  ] },
  { v: "2026-12-17.1", title: { zh: "提前还本金后余额算对了；贷款详情直接看到最近几期还款", en: "Balance is right after paying extra principal; recent payments on the loan page" }, items: [
    { k: "fix", zh: "先交了下一期月供、隔天又额外还本金时，那一期的利息不再被少算；未还本金、剩余期数、预计还清跟着改对。", en: "Paying extra principal right after paying the next installment no longer lowers that installment's interest; balance, payments left and payoff date are corrected." },
    { k: "new", zh: "贷款详情的概览页多了「最近还款」：最近 3 笔月供（本金 / 利息 / Escrow）和额外还本金，点进去看这一期，底下一行看全部。", en: "The loan page now shows Recent payments: the last 3 installments (principal / interest / escrow) and extra principal; tap one for details, or see all." },
  ] },
  { v: "2026-12-11.1", title: { zh: "「找附近的商店」恢复可用，还能按店名找", en: "Find nearby stores works again, and you can search by store name" }, items: [
    { k: "fix", zh: "「找附近的商店」点搜索、用当前位置没反应的问题修好了；「一键加入常去的几家」和核对特价时「再加一行」也一起修好。", en: "Fixed Find nearby stores doing nothing on Search or Use my location; Add the usual stores and Add another row while reviewing deals work again." },
    { k: "new", zh: "新增「店名（可选）」：填上店名（比如 Mariano's、H Mart）就在范围内按名字找，不限分类；不填还是按分类找附近的店。", en: "New Store name (optional) field: type a name such as Mariano's or H Mart to search by name within the range, any category; leave it blank to search by category as before." },
  ] },
  { v: "2026-12-07.4", title: { zh: "墙面按方位拆分、外墙面归房屋外围；「n 件在用」点开看里面有什么", en: "Split walls by direction, exterior walls in one Exterior spot; tap \"n in use\" to see what's inside" }, items: [
    { k: "new", zh: "房间 / 点位旁的「3 件在用」可以点开：列出里面的物品和设备，能搜索、按类型 / 分类 / 点位筛选、换排序（默认最近创建在前），每页 5 / 10 / 15 条；默认每页几条会按屏幕大小自动选。点名字直接进详情。", en: "Tap \"3 in use\" next to a room or spot to list its items and equipment: search, filter by type, category and spot, sort (newest first by default), 5 / 10 / 15 per page chosen to fit your screen. Tap a name to open it." },
    { k: "new", zh: "「内墙面」「外墙面」「墙角」菜单里多了「按方位拆分」：一键拆成北 / 东 / 南 / 西（墙角是东北 / 东南 / 西南 / 西北）；大房间需要才拆，小房间保持一个。", en: "Interior wall, exterior wall and corner spots have Split by direction: North / East / South / West (corners NE / SE / SW / NW), only where you need it." },
    { k: "better", zh: "外墙面不再放在车库、阳台、院子里，改成整栋房子一个「房屋外围」（独栋 / 联排有）；点「更新房间清单」补上。", en: "Exterior walls now live in one house-wide Exterior spot (houses and townhomes) instead of garage, balcony and yard. Tap Update room list to add it." },
  ] },
  { v: "2026-12-07.3", title: { zh: "默认点位加上墙面、天花板；系统点位也能换房间", en: "Walls and ceilings are now default spots; built-in spots can move to another room" }, items: [
    { k: "new", zh: "各房间默认多了「内墙面、天花板、墙角」（房屋自带），车库、阳台、院子、露台还有「外墙面」，挂画、挂钩不用再一个个手动建。点「更新房间清单」就会补上；不需要的可以停用。", en: "Rooms now come with Interior walls, Ceiling and Corners (part of the house), and garage, balcony, yard and patio with Exterior walls. Tap Update room list to add them; disable any you don't need." },
    { k: "new", zh: "地下室的冷冻柜这类默认点位，现在也能「移到别的房间」（比如冷冻柜其实放在车库）；移走后更新房间清单不会在原房间再补一个。", en: "Built-in spots such as the basement chest freezer can now be moved to another room; updating the room list won't add a copy back in the original room." },
  ] },
  { v: "2026-12-07.2", title: { zh: "耐用品升级为设备后：原物品只读、设备能看关联花费", en: "After a durable becomes equipment: the item turns read-only and the equipment shows linked spending" }, items: [
    { k: "new", zh: "升级为设备后，原物品标成「已迁移到设备」：只能看详情和关联花费，不能再改，免得两边信息对不上；列表里有标签，点一下去设备页；想改可以「取消迁移」。", en: "After upgrading, the original item is marked Moved to equipment: view and linked spending only, so the two records can't drift apart. A tag in the list jumps to the equipment page; use Undo move to edit again." },
    { k: "new", zh: "设备页新增「关联花费」：买这台设备的那笔、保养花费、和关联到它的耗材（比如机器人的滤网）都汇总在这里，只读，不改花费记录。", en: "Equipment pages now have Linked spending: the original purchase, service costs and supplies linked to it (e.g. a robot vacuum's filters), read-only." },
    { k: "better", zh: "库存里选「全部组别」再搜索 / 筛选时，没有命中的组别整张卡不再显示，只留有结果的。", en: "Searching or filtering with All groups selected now hides groups with no matches." },
    { k: "better", zh: "需要先在数据库执行 134 号升级脚本；没执行之前，升级设备照常，只是原物品不会被标记。", en: "Database upgrade 134 must be run first; until then upgrading still works but the original item isn't marked." },
  ] },
  { v: "2026-12-07.1", title: { zh: "房间页分块编辑；耐用品升级为设备自动带信息", en: "Rooms page edits block by block; upgrading a durable to equipment fills in what it can" }, items: [
    { k: "better", zh: "「房间与位置」页：房间构成和每层的房间合成一张卡片，点它自己的「编辑」只改这一块，有自己的取消 / 保存；页面底部不再有整页的取消、保存。", en: "Rooms & places page: the layout and rooms-per-floor are one card with its own Edit, Cancel and Save; the page-wide bottom bar is gone." },
    { k: "better", zh: "家居耐用品「升级为设备档案」：带入名称、房间 / 点位、备注，并从最早一笔花费带入购买价格和购买日期。", en: "Upgrade to equipment record now carries over name, room / spot and notes, and fills purchase price and date from the earliest recorded purchase." },
    { k: "new", zh: "小家电新增「扫地 / 拖地机器人」类型，耗材换新提示写在说明里。", en: "New small-appliance type: robot vacuum / mop, with a consumables tip." },
  ] },
  { v: "2026-12-06.31", title: { zh: "「地下室 · 未指定」全站统一", en: "\"Basement · Not set\" is now shown the same everywhere" }, items: [
    { k: "better", zh: "物品只放在某个房间、没选具体点位时，到处都写成「地下室 · 未指定」：库存列表、详情、搜索、筛选，和添加物品时的「点位」下拉都是同一个说法。", en: "An item placed in a room without a specific spot now reads \"Basement · Not set\" everywhere: lists, details, search, filters and the Spot dropdown in forms." },
    { k: "better", zh: "房间里还没有点位时，仍然只写房间名。", en: "A room with no spots yet is still shown by its name only." },
  ] },
  { v: "2026-12-06.30", title: { zh: "设备的「位置与数量」改成记房间 / 点位本身", en: "Equipment Locations & quantity now point at the room / spot itself" }, items: [
    { k: "better", zh: "设备「位置与数量」每一行选的是房间或点位本身，不再存文字：以后房间改名、换语言，这些位置都会跟着变，不会对不上。", en: "Each Locations & quantity row now points at the room or spot itself, so renaming or switching language keeps it in sync." },
    { k: "better", zh: "房间和点位旁边的「n 件在用」把这些设备的位置也算准了（不再靠文字对）。", en: "The in-use count beside rooms and spots now counts these rows exactly." },
    { k: "fix", zh: "中央空调原来的 2 行位置已经换过来：室内盘管在地下室储物/设备间，室外机先放在院子（原来写的「外墙面」已拆成四面墙，可以改成具体哪一面）。", en: "The AC's 2 rows were converted: coil in the basement utility room, condenser under Yard (pick the exact wall if you like)." },
  ] },
  { v: "2026-12-06.29", title: { zh: "排水槽、烟雾报警器等设备也能记多个位置", en: "Gutters, alarms and more can now have several locations" }, items: [
    { k: "new", zh: "排水槽、烟雾 / CO 报警器、漏水传感器、浴室排风扇、安防摄像头，现在和空调一样有「位置与数量」：每个墙角、每个房间的点位可以分别记一行。", en: "Gutters, smoke & CO alarms, leak sensors, bathroom fans and cameras now have Locations & quantity, like the AC: one row per corner or room." },
  ] },
  { v: "2026-12-06.28", title: { zh: "录入确认页：没对上的商品，一点就能选相近的已有物品", en: "Receipt review: tap a similar existing item for unmatched lines" }, items: [
    { k: "better", zh: "订单 JSON / 小票识别后，没对上库存的商品会直接列出「相近的已有物品」，点一下就放进它的库存（以前要先改过名字才出现，而且只是文字）。", en: "Unmatched lines now list similar existing items as buttons; tap one to add to it." },
    { k: "better", zh: "名字里中英文混着的（如「Oridom橱柜收纳盒」）也能对上只写中文的物品（如「收纳盒」）。", en: "Mixed Chinese/English names can now match items named in Chinese only." },
    { k: "better", zh: "选了相近物品后，这个叫法会自动记成它的别名，下次直接对上。", en: "The name you used is remembered as an alias, so next time it matches." },
  ] },
  { v: "2026-12-06.27", title: { zh: "位置筛选和房间计数认「也放在」", en: "Place filter and room counts now include Also kept in" }, items: [
    { k: "better", zh: "库存按位置筛选时，放在多个位置的物品，在任何一个位置下都会出现；位置选项里也会列出「也放在」的位置。", en: "Filtering Inventory by place now finds an item in any of its places." },
    { k: "better", zh: "房间和点位旁边的「n 件在用」，把「也放在」的物品也算进去。", en: "The in-use count beside rooms and spots includes Also kept in items." },
  ] },
  { v: "2026-12-06.26", title: { zh: "物品可以放在多个位置", en: "Items can be kept in more than one place" }, items: [
    { k: "new", zh: "物品编辑页「放在哪里」下面多了「也放在」：卫生纸放在主卫柜，也放在客卫柜，可以多选；数量仍是总数。", en: "Item edit has a new Also kept in field: toilet paper in the main bathroom cabinet and the guest one. Quantity stays a single total." },
    { k: "better", zh: "物品详情和列表的位置会写出所有地方，搜索位置也能找到。", en: "Item pages and lists show every place, and searching by place finds them." },
  ] },
  { v: "2026-12-06.25", title: { zh: "找同名花费：名字中间的空格也不影响", en: "Find same-name spending: spaces inside names no longer matter" }, items: [
    { k: "fix", zh: "「找同名花费」查候选时，名字中间的空格不再要求一模一样：「牛 奶」「Whole  Milk」（多个空格）也能找到。", en: "Spaces inside a name no longer have to match exactly when looking for same-name spending." },
  ] },
  { v: "2026-12-06.24", title: { zh: "入库时间可自选日期，金额区间排在最后，找同名花费更宽松", en: "Pick dates for Stocked, amount range moves last, looser same-name search" }, items: [
    { k: "new", zh: "库存的「入库时间」多了「自选日期…」，可以填起止日（补货入库只记得最近 90 天，更早的只看得到新物品）。", en: "Stocked in Inventory now has Pick dates (restocks are only kept for 90 days)." },
    { k: "better", zh: "花费明细、收入明细选了「自定义金额」后，最低 / 最高两个框和日期框一样排在最后。", en: "The Min / Max amount boxes now sit last, like the date boxes." },
    { k: "fix", zh: "收入明细选了自选日期后，「当前筛选」不再出现两行。", en: "Income records no longer show two Current filters rows for a custom date." },
    { k: "better", zh: "「找同名花费」更宽松：大小写、空格、标点不同都算一样；名字里带中文的（如「Homedics加湿器」）也会找记成「加湿器」的花费。", en: "Find same-name spending ignores case, spaces and punctuation, and also finds the Chinese part of a mixed name." },
  ] },
  { v: "2026-12-06.23", title: { zh: "财务统计页去掉「近 3 年」「近 5 年」", en: "Finance charts drop Last 3 / 5 years" }, items: [
    { k: "better", zh: "概览、分类、收款方、收支等统计页的时间范围去掉了很少用的「近 3 年」「近 5 年」；要看更长就选「全部历史」或具体某一年。", en: "Finance chart pages no longer list Last 3 / 5 years; use All history or a specific year instead." },
    { k: "better", zh: "之前选过「近 3 / 5 年」的，会自动改成「全部历史」。", en: "If you had picked one of them, it now switches to All history." },
  ] },
  { v: "2026-12-06.22", title: { zh: "收入明细和对账单的时间选项也精简了", en: "Income records and Statements get the same shorter time list" }, items: [
    { k: "better", zh: "收入明细和对账单的「时间范围」换成和花费明细一样的常用几项：全部历史、自选日期、今日、近 7 天、近 30 天、本月、上月、近 3 个月、今年。", en: "Income records and Statements now share the same short time list as Spend records." },
    { k: "better", zh: "去掉了按月的「自定义…」；选「自选日期」直接填起止日，旁边有「今年」「去年」快捷按钮。", en: "The month-based Custom option is gone; Pick dates has This year / Last year shortcuts." },
  ] },
  { v: "2026-12-06.21", title: { zh: "花费明细的时间选项精简，新增「今日」", en: "Spend records: fewer time options, plus Today" }, items: [
    { k: "better", zh: "时间下拉只留常用的：全部历史、自选日期、今日、近 7 天、近 30 天、本月、上月、近 3 个月、今年。", en: "The time list keeps the common ones: All history, Pick dates, Today, Last 7 / 30 days, This / Last month, Last 3 months, This year." },
    { k: "new", zh: "选「自选日期」后，旁边有「今年」「去年」按钮，一点就填好整年的起止日。", en: "Pick dates now has This year / Last year buttons that fill in the whole year." },
    { k: "better", zh: "从图表点进来的往年、近 6 / 12 个月等，会自动填成对应的起止日期。", en: "Links from charts for past years or the last 6 / 12 months now fill in the matching start and end dates." },
  ] },
  { v: "2026-12-06.20", title: { zh: "花费明细的时间只留「自选日期」", en: "Spend records: only Pick dates remains" }, items: [
    { k: "better", zh: "去掉了按月的「自定义…」，想看某一段就选「自选日期…」直接填起止日；它现在排在「全部历史」后面。", en: "The month-based Custom option is gone; choose Pick dates to enter a start and end day. It now sits right after All history." },
    { k: "better", zh: "从图表点某个月进来时，会自动换成那个月的 1 日到月底。", en: "Opening a single month from a chart now fills in that month's first to last day." },
  ] },
  { v: "2026-12-06.19", title: { zh: "物品详情里可以找回同名的花费", en: "Find same-name spending from an item page" }, items: [
    { k: "new", zh: "物品详情的「关联花费」底部加了「找同名花费」：把名字一样、还没记在任何物品上的花费找出来，勾选后一键关联。", en: "Linked spending on an item page now has Find same-name spending: it lists unlinked spending with the same name so you can link it in one tap." },
    { k: "better", zh: "名字只是带这个词的（例如「有机牛奶」对「牛奶」）也会列出来，默认不勾，由你决定。", en: "Names that merely contain the word (e.g. organic milk for milk) are listed too, unchecked by default." },
    { k: "better", zh: "已经把历史上名字完全一致、但没关联上的 309 笔花费统一关联好了（有花费记录的物品从 80 件增加到 306 件）。", en: "309 older spending records whose names exactly matched an item are now linked (items with spending went from 80 to 306)." },
  ] },
  { v: "2026-12-06.18", title: { zh: "录入购物时，新买的东西也会关联上花费", en: "Receipt entry now links spending to newly added items" }, items: [
    { k: "fix", zh: "录入购物时新建的物品，以前在物品详情页的「关联花费」里看不到这笔钱；现在新建的物品会自动关联上。", en: "Items created while entering a receipt used to show no spending under Linked spending; they are now linked automatically." },
    { k: "better", zh: "录入购物时选了「只记花费」的行，如果库存里有同名物品，也会关联上（不会改库存数量）。", en: "Lines saved as Spending only are now linked to a same-name item if there is one (stock is not changed)." },
  ] },
  { v: "2026-12-06.17", title: { zh: "花费明细的「时间范围」和「日期」合成一个", en: "Spend records: Time range and Date merged into one" }, items: [
    { k: "better", zh: "花费明细里原来有「全部历史」和「日期：不限」两个筛选，意思重复；现在合成一个「时间范围」下拉：全部历史、本月、上月、近 7 天、近 30 天、近几个月、某一年，还可以自定义月份或自选日期。", en: "Spend records had two overlapping filters (All history and Date: any). They are now one Time range dropdown with presets, plus custom months or custom dates." },
    { k: "better", zh: "「更多筛选」里少了一项，筛选条更短。", en: "One less item under More filters, so the filter bar is shorter." },
  ] },
  { v: "2026-12-06.16", title: { zh: "电脑上「更多筛选」面板不再被左边栏盖住", en: "The More filters panel is no longer hidden behind the sidebar" }, items: [
    { k: "fix", zh: "花费明细等页面，点「更多筛选」时，如果按钮靠左，面板左边会被左侧导航栏盖住一截；现在面板会自动往右挪，完整显示。", en: "On Spend records and similar pages, the More filters panel used to be partly covered by the left sidebar when its button sat near the left; it now shifts right to stay fully visible." },
  ] },
  { v: "2026-12-06.15", title: { zh: "房屋资料加回「房间与存放位置」，宽屏卡片排得更齐", en: "Rooms & storage is back in House profile; wide-screen cards line up" }, items: [
    { k: "better", zh: "房屋资料页里加回「房间与存放位置」这一张卡，从它的编辑页点面包屑回来就能找到。", en: "House profile has a Rooms & storage card again, so the breadcrumb from its edit page leads back to it." },
    { k: "better", zh: "电脑宽屏下，房屋资料的卡片自上而下接着排，矮卡片旁边不再空一大块。", en: "On wide screens, profile cards now flow top to bottom, so short cards no longer leave big gaps." },
    { k: "better", zh: "每张卡的完成度进度条拉满卡片宽度，和标题、编辑按钮对齐。", en: "The progress bar on each card now spans the card width." },
  ] },
  { v: "2026-12-06.14", title: { zh: "库存「按分类」的物品卡片重新排版", en: "Inventory cards in the category view are redesigned" }, items: [
    { k: "better", zh: "标签跟在物品名后面，不再一个标签占一行；第二行放小类、位置和其他信息，后面接着完整的描述。", en: "Tags now follow the item name instead of one per line; the second line shows sub-category, location and other info, followed by the full description." },
    { k: "better", zh: "数量的 − / + 靠右对齐；手机上放在卡片下面一行。", en: "The − / + quantity buttons are right-aligned, and drop to their own row on phones." },
  ] },
  { v: "2026-12-06.13", title: { zh: "电脑上房屋、信用卡页面排得更满", en: "House and card pages use the wide screen better" }, items: [
    { k: "better", zh: "电脑宽屏下，房屋首页的房产卡和车辆卡各占一半宽，右边不再空一块；下面的目录分两列。", en: "On wide screens, the property and vehicle cards on the House page each take half the width, and the directory below uses two columns." },
    { k: "better", zh: "信用卡列表里每张卡的额度进度条不再拉满整行。", en: "The credit-limit bar in the card list is no longer stretched across the whole row." },
  ] },
  { v: "2026-12-06.12", title: { zh: "电脑上账单详情不再「一头一尾」", en: "Bill pages are tidier on wide screens" }, items: [
    { k: "better", zh: "电脑宽屏下，账单详情里「服务商」「付款」等分区并排放，「记已付」按钮不再拉满整行。", en: "On wide screens, the sections of a bill sit side by side and the Mark paid button is no longer full-width." },
    { k: "better", zh: "一次性账单（看病、旅行等）的明细，名称和内容紧挨着，不再一个在最左、一个在最右。", en: "On one-time bills, each label now sits next to its value instead of at the opposite edge." },
  ] },
  { v: "2026-12-06.11", title: { zh: "电脑上物品 / 信用卡详情不再留空，关联花费可点开", en: "Item and card pages fill the wide screen; spending rows open" }, items: [
    { k: "better", zh: "电脑宽屏下，物品详情和信用卡 / 账户详情改成「左边长内容、右边窄栏」：数量、备注、还款这些短卡放右边，不再一边高一边矮、空出一大块。手机不变。", en: "On wide screens, item and card pages now have a main column plus a side column for short cards, so there are no big empty gaps. Phones are unchanged." },
    { k: "new", zh: "物品详情的「关联花费」每一行都能点开，直接看到、修改那一笔花费。", en: "Each row in an item's Spending section opens that spending record." },
  ] },
  { v: "2026-12-06.10", title: { zh: "关掉提醒的物品，库存状态也如实显示", en: "Items with reminders off now show their real stock status" }, items: [
    { k: "fix", zh: "设成「不提醒」的物品，用完了就显示「缺货」，不会再显示「充足」；旁边多一个「🔕 不提醒」小标签。", en: "An item with reminders off now shows Out of stock when it runs out, not In stock, with a small 🔕 No reminders tag beside it." },
    { k: "better", zh: "「不提醒」只管要不要提醒你：不进补货提醒、不被一键加入采购，但库存数字和缺货统计照实算。", en: "No reminders only controls whether you get alerted: no restock alerts or one-tap shopping, while stock counts stay accurate." },
  ] },
  { v: "2026-12-06.9", title: { zh: "物品详情页新增「关联花费」", en: "Item pages now show their spending" }, items: [
    { k: "new", zh: "打开物品详情，多了「关联花费」：这件东西什么时候、在哪家店、买了几件、花了多少钱，一目了然。", en: "Item pages have a new Spending section: when, where, how many and how much you paid." },
    { k: "new", zh: "顶上有汇总：买过几次、一共花了多少、一共买了几件、平均单价；退款会扣掉，不同币种分开算。", en: "A summary on top shows times bought, total spent, quantity and average price; refunds are deducted and currencies are kept apart." },
  ] },
  { v: "2026-12-06.8", title: { zh: "位置只认房间 / 点位，不再有旧的位置文字", en: "Locations come only from rooms and spots now" }, items: [
    { k: "better", zh: "物品和设备的位置现在完全按房间 / 点位来：改名、换楼层、换语言后到处都一致，不会再冒出旧的位置文字。", en: "Item and device locations now come only from rooms and spots, so renames, floors and language changes show up everywhere." },
    { k: "better", zh: "新建物品 / 设备不再另存一份位置文字；没选房间就是没有位置。", en: "New items and devices no longer store a separate location text; with no room picked there is simply no location." },
  ] },
  { v: "2026-12-06.7", title: { zh: "添加物品 / 设备时，找不到房间可以当场新增", en: "Add a room or spot right from the item and device forms" }, items: [
    { k: "new", zh: "物品和设备表单里，「房间」「点位」下拉最后多了「＋ 新增房间…」「＋ 新增点位…」，弹出小窗填名字就建好并自动选上，不用离开表单。", en: "The Room and Spot dropdowns now end with + Add room… / + Add spot…; a small dialog creates it and picks it, without leaving the form." },
    { k: "better", zh: "房产或车辆还没有任何房间时，提示旁边有「＋ 新增房间」按钮；也可以去房屋资料按房型一次生成。", en: "When a property or vehicle has no rooms yet, there is an + Add room button next to the hint." },
  ] },
  { v: "2026-12-06.6", title: { zh: "设备和物品的位置，改名后到处都是新名字", en: "Item and device locations show the new name everywhere after a rename" }, items: [
    { k: "fix", zh: "设备列表的位置筛选和搜索、设备详情、车辆页、库存里的位置，都按房间 / 点位现在的名字显示；改名后不会再看到旧名字。", en: "Device list location filter and search, device and vehicle pages, and stock locations now use the current room / spot name." },
    { k: "better", zh: "把 13 件只写了「卫生间」「储物间」这类笼统文字的物品，归到具体的房间；48 件物品和 4 台设备里的旧位置文字也更新成现在的名字。扫描录入的新物品不再只写笼统文字。", en: "13 items with only a generic place word were assigned to a real room, and old location text on 48 items and 4 devices was refreshed. Newly scanned items no longer get just a generic word." },
  ] },
  { v: "2026-12-06.5", title: { zh: "库存的位置筛选跟着房间改名走", en: "Stock location filter follows room renames" }, items: [
    { k: "fix", zh: "房间或位置改了名（例如「2 楼次卧 1」改成「Girls 卧室」），库存的位置筛选里也立刻是新名字，不再显示旧名字；搜索也能搜到新名字。", en: "After a room or spot is renamed, the stock location filter and search show the new name instead of the old one." },
  ] },
  { v: "2026-12-06.4", title: { zh: "下拉里的分类层级，其他几个站的手机上也一样清楚了", en: "Dropdown category levels now read clearly on the other apps' phones too" }, items: [
    { k: "better", zh: "把下拉分组、层级的缩进样式放进各站共用的一份，手机上的下拉面板（含多选的关键词搜索）在几个站里表现一致。", en: "Dropdown grouping and indent styles now live in one shared place, so phone dropdowns (including keyword search in multi-select) behave the same across the apps." },
  ] },
  { v: "2026-12-06.3", title: { zh: "库存的「大类」「小类」也能多选了，位置里只有一个点位的房间也显示房间名", en: "Stock Category and Sub-category filters are multi-select too" }, items: [
    { k: "new", zh: "库存筛选里的「大类」「小类」改成多选：可以同时看几个大类；点分组头（例如「全部『食品杂货』」）一次选中这一组。", en: "Category and Sub-category filters are now multi-select; tap a group row to pick the whole group." },
    { k: "better", zh: "选了小类会自动带上它所属的大类；小类列表只列已选大类里的小类。大类里仍然可以打「体温计」这类词找到分类。", en: "Picking a sub-category also picks its category; typing an example item still finds the category." },
    { k: "better", zh: "位置筛选里，只有一个点位的房间（例如「车外 / 车底」）也会显示房间名，以后存了东西可以直接选整个房间。", en: "Rooms with a single spot now show the room name in the location filter too." },
  ] },
  { v: "2026-12-06.2", title: { zh: "库存位置多选的几处小毛病，手机上的分类层级也恢复了", en: "Location multi-select fixes; category levels are back on phones" }, items: [
    { k: "fix", zh: "库存的位置多选：没有「全部…」的房间不再被缩进到上一个房间下面，点「全部『车内』」选中的就是车内这一组。", en: "Location multi-select: rooms without an All row are no longer indented under the previous room." },
    { k: "better", zh: "房间本身（没指到具体位置）在组里改叫「未指定」，不再出现「厨房 → 厨房」。", en: "A room with no specific spot is now called Unspecified instead of repeating the room name." },
    { k: "fix", zh: "手机上花费明细、收入明细等下拉里，大类 › 小类的层级缩进恢复，不再被压成一排。", en: "On phones, spending and income dropdowns show their category levels again instead of a flat list." },
  ] },
  { v: "2026-12-06.1", title: { zh: "库存的「位置」筛选可以多选，点房间名就选中整个房间", en: "Stock location filter is multi-select; tap a room to pick all its spots" }, items: [
    { k: "new", zh: "库存筛选里的「全部位置」改成多选：可以同时看厨房和车库；点「全部『厨房』」一下，厨房里的所有位置一起选上。", en: "The location filter is now multi-select; tap a room's All row to pick every spot in it." },
  ] },
  { v: "2026-12-05.16", title: { zh: "电脑上所有筛选下拉，长得和购物车的「全部分类」一样", en: "On desktop, every filter dropdown now looks like the cart's All categories" }, items: [
    { k: "better", zh: "电脑宽屏下，各页筛选栏里的下拉都换成和「全部分类」同款的样子：同样的高度、圆角、字体和点开后的选项列表。", en: "On wide screens, the dropdowns in every filter bar now share the All categories look: same height, corners, font and option list." },
    { k: "fix", zh: "购物车里数量旁的单位，文字不再压到下拉小箭头上。", en: "The unit next to the quantity in the cart no longer overlaps its dropdown arrow." },
  ] },
  { v: "2026-12-05.15", title: { zh: "手机上的筛选下拉不再超出屏幕，每页都有「筛选」二字", en: "Filter dropdowns fit the phone screen; every Filter button says Filter" }, items: [
    { k: "fix", zh: "手机上筛选里的下拉选项，改成从底部弹出的面板：选项少就矮、选项多就封顶，超出的在面板里上下滑，不再超出屏幕或看不全。", en: "On phones, dropdowns inside Filters now open as a bottom panel that fits its options and scrolls when long, instead of running off the screen." },
    { k: "fix", zh: "收支总览等页面的「筛选」按钮原来在手机上只剩图标，现在所有页面都带「筛选」两个字。", en: "The Filter button on pages like Household finances no longer shrinks to an icon on phones; it always says Filter." },
  ] },
  { v: "2026-12-05.14", title: { zh: "「加载中」有了转圈提示", en: "Loading screens now show a spinner" }, items: [
    { k: "better", zh: "页面、收入、净资产等地方的「加载中…」前面加了转圈图标，一眼看出是在等数据，不是卡住了；读屏软件也会念出来。", en: "The Loading… messages on pages, income and net worth now have a spinner so you can tell the app is waiting for data and not stuck; screen readers announce them too." },
  ] },
  { v: "2026-12-05.13", title: { zh: "深色模式下绿底、红底标签上的字看得清了", en: "Text on green and red badges is readable in dark mode" }, items: [
    { k: "fix", zh: "深色模式下，银行卡标签、附件数、报税步骤号、已结束标签这些实心色块上的白字，原来在浅色底上很难看清，现在字色自动变深。", en: "In dark mode, the white text on solid badges (bank card tag, attachment count, tax step number, ended tag) was hard to read on the lighter fill; it now switches to dark text." },
  ] },
  { v: "2026-12-05.12", title: { zh: "表单里的必填项加了红星号，漏填会标红", en: "Required form fields get a red star, and empty ones turn red" }, items: [
    { k: "better", zh: "表单里必须填的项（名称、数量、日期、金额等）标签后面有红色「*」；填到一半离开、留着空，输入框会变红框提醒，一填内容就恢复。", en: "Required fields in forms (name, quantity, date, amount…) now have a red * after the label; if you leave one empty it gets a red outline until you fill it in." },
    { k: "better", zh: "读屏软件也会念出哪些项是必填、哪些填错了。", en: "Screen readers now announce which fields are required and which are invalid." },
  ] },
  { v: "2026-12-05.11", title: { zh: "对账单列表的搜索条换成统一的筛选条", en: "The statements list search bar now uses the shared filter bar" }, items: [
    { k: "better", zh: "对账单列表上面的搜索条，和其他页面用同一种筛选条：搜索之后出现「当前筛选」标签，点标签或「清除全部」就能去掉。", en: "The search bar above the statements list now uses the same filter bar as other pages: after a search a Filtered-by tag appears, and you can tap it or Clear all to remove it." },
  ] },
  { v: "2026-12-05.10", title: { zh: "页头「筛选」的页面也显示「当前筛选」标签", en: "Pages with a Filter button in the header now show a Filtered-by row too" }, items: [
    { k: "new", zh: "债务、账单概览、税务等页头带「筛选」按钮的页面：筛选之后，页头下面出现一行当前筛选标签，点标签去掉那一项，点「清除全部」一次清空，不用点开筛选才知道筛了什么。", en: "On pages with a Filter button in the header (debts, bills overview, tax…), a row of tags now appears under the header after you filter. Tap a tag to drop that filter, or Clear all to reset." },
  ] },
  { v: "2026-12-05.9", title: { zh: "收尾整理：清掉不用的样式，小节标题字号统一", en: "Final tidy-up: unused styles removed, section title size unified" }, items: [
    { k: "better", zh: "清掉了几处已经没人用的旧样式和重复规则；小节、弹窗的标题用同一个字号。页面外观基本不变，只是更干净。", en: "Removed some unused old styles and duplicate rules, and section and pop-up titles share one size. Pages look about the same, just cleaner." },
  ] },
  { v: "2026-12-05.8", title: { zh: "标签和卡片大数字统一：全站同一种徽标，同一个数字大小", en: "One badge style and one big-number size across the app" }, items: [
    { k: "better", zh: "全站的状态标签（待缴、已缴、逾期、告急……）和各种小标签都换成同一种徽标：大小、颜色、圆角一致，深色模式下也更清楚。", en: "All status labels (due, paid, overdue, low…) and small tags now use one badge style, with the same size, colours and corners, and read better in dark mode." },
    { k: "better", zh: "卡片和汇总里的大数字（总额、数量、合计）统一成同一个字号，不再一处 20、一处 26。", en: "The big numbers on cards and summaries (totals, counts) share one size instead of mixing 20 and 26." },
  ] },
  { v: "2026-12-05.7", title: { zh: "表格更整齐：数字对齐，手机上往右滑时第一列留在左边", en: "Tidier tables: aligned numbers, and on phones the first column stays put as you scroll" }, items: [
    { k: "better", zh: "各页的数据表用同样的间距和表头样式，数字等宽对齐，竖着比大小更容易。", en: "Data tables share the same spacing and header style, with evenly spaced digits so numbers line up." },
    { k: "better", zh: "手机上表格太宽要左右滑时，第一列固定在左边，滑到哪都知道这一行是什么。", en: "On phones, when a wide table scrolls sideways its first column stays on the left so you always know which row you are on." },
    { k: "better", zh: "居中弹窗和底部弹窗的圆角、边线统一。", en: "Centered pop-ups and bottom sheets now share the same corners and outline." },
  ] },
  { v: "2026-12-05.6", title: { zh: "卡片、进度条、徽标的大小和圆角统一了", en: "Cards, progress bars and badges now share sizes and corners" }, items: [
    { k: "better", zh: "各页的卡片圆角和边线统一，能点的卡片悬停时边线变绿；各种进度条只剩细、标准、粗三种高度，颜色和圆角一致。", en: "Cards share the same corners and outline, clickable ones turn green on hover, and progress bars come in just three heights with matching colours and corners." },
    { k: "better", zh: "旧的小标签和徽标大小对齐，并排出现时不再一高一矮；进度条也能被读屏软件读出当前百分比。", en: "Old small tags now match badge size so they no longer sit at different heights, and screen readers can announce a progress bar's percentage." },
  ] },
  { v: "2026-12-05.5", title: { zh: "手机上的小按钮更好点：药丸、加减、铅笔、链接、勾选", en: "Easier tapping on phones: pills, plus/minus, pencils, links and checkboxes" }, items: [
    { k: "better", zh: "手机上，筛选药丸、数量加减、编辑铅笔、文字链接这些小按钮，看起来大小不变，但手指能点到的范围都扩到了足够大，不容易点偏。", en: "On phones, filter pills, quantity plus/minus buttons, edit pencils and text links look the same but now have a big enough tap area, so they are harder to miss." },
    { k: "better", zh: "勾选和开关整行都能点，不用对准那个小方框；价格、账户清单、交易复核等偏矮的输入框，手机上也和别的表单一样高。", en: "Checkboxes and switches can be tapped anywhere on the row, and the shorter input boxes (prices, account lists, deal review) are now the same height as other forms on phones." },
  ] },
  { v: "2026-12-05.4", title: { zh: "手机筛选条统一：筛选了什么一眼看清，面板从底部弹出", en: "Unified phone filter bar: see what's filtered at a glance, panel slides up from the bottom" }, items: [
    { k: "new", zh: "手机和平板上，列表页筛选后，搜索框下面出现一行「当前筛选」标签：选了什么一眼看清，点标签去掉那一项，点「清除全部」一次清空，不用再点开「筛选」才知道筛了什么。", en: "On phones and tablets, once you filter a list a row of tags appears under the search box. Tap a tag to drop that one, or Clear all to reset, with no need to open Filters first." },
    { k: "better", zh: "手机上点「筛选」，面板改成从屏幕底部弹出，背后变暗，底部有「完成」按钮；页头右边的筛选也是同样的样子。", en: "On phones, Filters now slides up from the bottom with the page dimmed behind it and a Done button; the filters in the page header look the same." },
    { k: "better", zh: "「金额显示」眼睛固定在筛选条最右边，只留图标，不再藏进筛选面板里。", en: "The show-amounts eye now sits at the right end of the filter bar as a plain icon, instead of hiding inside the filter panel." },
  ] },
  { v: "2026-12-05.3", title: { zh: "界面打底整理：字号、圆角、阴影、层级统一了", en: "Groundwork tidy-up: type sizes, corners, shadows and layering unified" }, items: [
    { k: "better", zh: "全站的半像素字号（12.5 / 13.5 等）统一成整数字号，圆角、阴影、浮层的前后顺序也统一了，菜单、弹层、悬浮按钮的外观更一致。", en: "Half-pixel text sizes are now whole numbers, and corner, shadow and layering values are shared, so menus, pop-ups and floating buttons look more alike." },
    { k: "fix", zh: "清掉了几处重复的样式（页头按钮间距、表单标签、时间线圆点等），页面外观不变，只是更稳。", en: "Removed several duplicated style rules (header button spacing, form labels, timeline dots); pages look the same but are steadier." },
  ] },
  { v: "2026-12-05.2", title: { zh: "宽屏筛选条补齐：税务的搜索条也对齐了", en: "Wide-screen filter bars: the tax search bar now lines up too" }, items: [
    { k: "better", zh: "电脑宽屏上，税务页里带搜索的筛选条，下拉框和其他页面一样宽、一样整齐。", en: "On a wide screen, the filter bar with search on the tax pages now has dropdowns of the same width as everywhere else." },
  ] },
  { v: "2026-12-05.1", title: { zh: "宽屏筛选更清爽：常用筛选留在行上，其余收进「更多筛选」", en: "Cleaner filters on wide screens: common ones stay in the row, the rest go under More filters" }, items: [
    { k: "better", zh: "电脑宽屏上，列表页的筛选条只留搜索框和最常用的三个筛选，其余收进「更多筛选」，一行就放得下；收进去的筛选改了会显示个数。", en: "On a wide screen the filter bar keeps search and the three most-used filters in one row; the rest sit under More filters, with a count when any is on." },
    { k: "new", zh: "筛选后，搜索框下面出现一行「当前筛选」标签：搜了什么、选了什么一眼看清，点标签就去掉那一项，点「清除全部」一次清空。", en: "Once you filter, a Current filters row appears under the search box. Click a tag to drop that one, or Clear all to reset." },
  ] },
  { v: "2026-12-04.24", title: { zh: "宽屏筛选条整理：搜索框加宽、下拉对齐、眼睛归位", en: "Wide-screen filter bars tidied: wider search, aligned dropdowns, eye in the header" }, items: [
    { k: "better", zh: "电脑宽屏上，所有列表页的搜索框更宽，下拉框一样宽、一样高，换行后也排得整整齐齐。", en: "On a wide screen, search boxes are wider and every dropdown has the same width and height, even when they wrap onto a second row." },
    { k: "better", zh: "「清除筛选」叠在搜索框右端，有筛选才出现，不再把后面的下拉挤来挤去。", en: "Clear filters now sits at the end of the search box and only appears when a filter is on, so nothing shifts around." },
    { k: "better", zh: "「金额显示」眼睛统一放在页面右上角，只留一个图标，不再带小字、也不挤在筛选那一行。", en: "The show-amounts eye now sits in the top right of the page as a plain icon, with no small print." },
    { k: "better", zh: "自选日期、自选金额紧跟在它的下拉后面，同一行展开，不再多占一整行。", en: "Custom date and amount boxes open on the same row, right after their dropdown." },
  ] },
  { v: "2026-12-04.23", title: { zh: "图表悬停不再闪烁；账户页能搜索了", en: "Charts no longer flicker on hover; accounts can be searched" }, items: [
    { k: "fix", zh: "鼠标移到环形图（饼图）上会来回狂闪的问题修好了：悬停和键盘聚焦现在只变淡、加一圈柔光，不再改图形的粗细。其他能点开明细的图表同样受益。", en: "Fixed the donut (pie) chart flickering when the mouse is over it: hover and keyboard focus now only dim and glow instead of changing the shape's thickness. Other clickable charts benefit too." },
    { k: "new", zh: "信用卡、银行账户、投资账户、电子钱包与礼品卡页加了搜索：按名称、机构、末四位找；宽屏上搜索框直接摊在页头右边。", en: "Credit cards, bank, investment and wallet pages now have a search by name, institution or last 4 digits; on a wide screen the search box sits in the page header." },
  ] },
  { v: "2026-12-04.22", title: { zh: "「筛选」名副其实：宽屏直接摊开，只有眼睛的页面改成眼睛按钮", en: "Filters made honest: laid out on wide screens, eye-only pages get an eye button" }, items: [
    { k: "better", zh: "电脑宽屏上，账单概览、周期性账单、借贷、收入、花费等页面的筛选（搜索、状态、时间范围…）直接摊在页头右边，改一项马上看到结果，不用再点「筛选」按钮。手机仍是「筛选」按钮。", en: "On a wide screen the filters on Bills overview, Recurring bills, Loans, Income and Spending (search, status, time range…) sit right in the page header, so there is no Filters button to open. Phones keep the Filters button." },
    { k: "better", zh: "只有「金额显示」没有别的筛选项的页面（账户、信用卡等），原来的「筛选」按钮换成一个眼睛按钮，名字和用途一致；手机和宽屏都是。", en: "Pages that only had the Show amounts switch (Accounts, Cards…) now show an eye button instead of a Filters button, on phones and wide screens." },
  ] },
  { v: "2026-12-04.21", title: { zh: "周期性账单：已结束的收起来，能搜索了", en: "Recurring bills: ended ones are tucked away, and you can search" }, items: [
    { k: "new", zh: "周期性账单、房屋和车辆的账单页，筛选里多了「搜索」和「状态」：默认只看「进行中」，已停用 / 已结束 / 已付清的账单收起来，选「已结束」或「全部」才看到。", en: "Recurring bills and each property or vehicle's bills page now have Search and Status in the filter. By default only Active bills show; stopped, ended or paid-off ones are tucked away until you pick Ended or All." },
  ] },
  { v: "2026-12-04.20", title: { zh: "电脑宽屏：今日页和账单卡片不再一屏一张", en: "Wide screen: Today and bill cards are no longer one per screen" }, items: [
    { k: "better", zh: "电脑宽屏上，今日页的卡片摊开成网格一眼看完：「快捷操作」变成横条放在「问咩咩」后面，待办和家里一览并排，「钱」占整行；不用再左右滑，也没有短划线了。", en: "On a wide screen the Today cards are laid out together: Quick actions becomes a bar under Ask, To-do and Home sit side by side, and Money takes the full row. No swiping and no dashes." },
    { k: "better", zh: "周期性账单、房屋和车辆的账单页，宽屏上每行两张卡，往下滚就能看完，不用一张张点箭头。手机仍是左右滑。", en: "On the recurring bills page and each property or vehicle's bills page, cards sit two per row on a wide screen and you just scroll. Phones still swipe." },
  ] },
  { v: "2026-12-04.19", title: { zh: "支出退回冲减花费，不再算成资本流入", en: "Refunds now reduce spending instead of counting as capital inflow" }, items: [
    { k: "better", zh: "收入里记的「支出退回」（退货、报销收回）不再当成资本流入，而是直接冲减当期日常支出，现金流表里单独一行显示；这样日常结余更接近真实。", en: "Refunds recorded in income (returns, reimbursements) are no longer a capital inflow: they reduce everyday spending for the period and show on their own row in the cash-flow table, so the everyday surplus is closer to reality." },
  ] },
  { v: "2026-12-04.18", title: { zh: "记大额花费时，问清楚是「修」还是「换」", en: "Big purchases now ask: repair or replace?" }, items: [
    { k: "better", zh: "记较大的家用花费时，会问这是整台更换 / 新装 / 装修改造（算资本性），还是修理、补洞刷墙、换零件滤网、小件更换（算日常）。比如抽油烟机：整台换新算资本性，换滤网或修一修算日常。", en: "When you record a larger home expense you are asked whether it is a whole-unit replacement, new install or renovation (capital), or a repair, patching and painting, parts, filters or a small replacement (everyday). For a range hood: a whole new unit is capital; a filter or a repair is everyday." },
    { k: "better", zh: "记花费表单里「经济性质」的说明改成了这条规则，一般按分类默认就好。", en: "The help text under Economic nature on the spend form now explains this rule; usually just keep the category default." },
  ] },
  { v: "2026-12-04.17", title: { zh: "收支总览：一眼看清账上真正结余多少", en: "Income & spending: see at a glance what you really have left" }, items: [
    { k: "new", zh: "收支总览首屏换成三个数：日常结余（收入 − 日常支出，税、保险、利息也算）、资本与资产（买卖房子股票、借款还本的账）、账面现金变化（两者相加）。规划看第一个，对账看第三个。", en: "The overview now shows three numbers: everyday surplus (income minus everyday spending, including tax, insurance and interest), capital and assets (buying or selling property and stocks, borrowing and repaying), and the net cash change (the two added up). Plan with the first, reconcile with the third." },
    { k: "better", zh: "还贷款的本金不再当成消费，单独一行；现金流表、收支对比和导出的报告都按这个口径。", en: "Loan principal repayments are no longer counted as consumption and get their own row; the cash-flow table, comparison and exports use the same method." },
  ] },
  { v: "2026-12-04.16", title: { zh: "卖房到手现金和收入账本联动", en: "Home sale cash now links to the income ledger" }, items: [
    { k: "new", zh: "房屋「交易」页的卖出卡片里，交割后会提示「到手现金 $X 还没记到收入账本」，点「记到收入」就打开预填好的表单；已经记过的显示「已记入收入 · 查看」。", en: "On a property's Deals page, a closed sale now says when the cash to seller has not been added to the income ledger yet, with an Add to income button. Once added it shows Added to income with a link." },
    { k: "better", zh: "记过的卖房所得会记住它来自哪笔交易：Closing statement 页的菜单变成「已记入收入 · 查看」，不会再重复记；收入详情里也能点回这笔交易。", en: "A sale entered in income remembers which deal it came from: the Closing statement menu shows Added to income, so it is not entered twice, and the income detail links back to the deal." },
  ] },
  { v: "2026-12-04.15", title: { zh: "电脑宽屏：筛选条直接摊开", en: "Wide screen: filters are laid out in a row" }, items: [
    { k: "better", zh: "电脑宽屏上，库存、全部账单等页面顶上的筛选不用再点「筛选」按钮展开，下拉直接排在搜索框后面，改一项马上看到结果。手机和窄屏仍是「筛选 (n)」按钮。", en: "On a wide screen the filters on Inventory, All bills and similar pages are shown right next to the search box instead of behind a Filters button. Phones and narrow windows keep the Filters button." },
  ] },
  { v: "2026-12-04.14", title: { zh: "电脑宽屏：短页面不再一边空", en: "Wide screen: short pages no longer leave one side empty" }, items: [
    { k: "better", zh: "电脑宽屏上，「我的」页的入口分成两栏；房屋的「交易」页里买入和卖出两块并排放，房子信息仍占整行。手机和窄屏不变。", en: "On a wide screen the Me page entries sit in two columns, and Buy and Sell blocks on a property's Deals page sit side by side. Phones and narrow windows are unchanged." },
  ] },
  { v: "2026-12-04.13", title: { zh: "电脑宽屏：长列表分两栏，名字和操作离得近", en: "Wide screen: long lists flow into two columns" }, items: [
    { k: "better", zh: "电脑宽屏上，库存物品、全部账单、贷款和资产的列表，窗口够宽时分成两栏，名字和右边的数量、金额、按钮离得近，不用眼睛从屏幕左边扫到右边。窗口不够宽仍是一栏，手机不变。", en: "On a wide screen, the lists of items, bills, loans and assets split into two columns when there is room, so names sit close to their quantities, amounts and buttons. Narrower windows keep one column; phones are unchanged." },
  ] },
  { v: "2026-12-04.12", title: { zh: "电脑宽屏：右下角的「＋」带上名字", en: "Wide screen: the round + button now says what it does" }, items: [
    { k: "better", zh: "电脑宽屏上，各页右下角的圆形「＋」变成带名字的按钮（添加物品、添加账单、记一笔缴费…），一眼就知道点了会做什么。手机和窄屏仍是圆形「＋」。", en: "On a wide screen the round + button in the corner becomes a labeled button (Add item, Add bill, Log a payment…). Phones and narrow windows keep the round +." },
  ] },
  { v: "2026-12-04.11", title: { zh: "电脑宽屏：页面顶上不再重复整条路径", en: "Wide screen: pages no longer repeat the whole path at the top" }, items: [
    { k: "better", zh: "左侧导航栏已经显示「在哪一页」，所以宽屏上财务、采购页顶上的路径行去掉了；房屋、储藏、我的的页面只留当前页的名字当标题。", en: "The sidebar already shows where you are, so on a wide screen the path row is gone on Money and Shopping pages, and Home, Pantry and Me pages keep just the page name as the title." },
    { k: "better", zh: "更深一层的页面（设备详情、表单、保养记录等）仍保留面包屑，字号缩小，用来返回上一级。手机和窄屏不变。", en: "Deeper pages (equipment details, forms, service logs) keep their breadcrumb in a smaller size for going back. Phones and narrow windows are unchanged." },
  ] },
  { v: "2026-12-04.10", title: { zh: "电脑宽屏：左侧导航栏字号和宽度调整，内容铺满整个窗口", en: "Wide screen: sidebar type and width tuned; content fills the whole window" }, items: [
    { k: "better", zh: "左侧导航栏加宽，区域名（今日、储藏…）用大一号加粗，页面目录用小一号常规字，当前页只用底色和颜色标出来，不再比别的大；名字也不容易换行了。", en: "The sidebar is wider. Area names are larger and bold, the page list is smaller and regular, and the current page is marked by color only. Names wrap less." },
    { k: "better", zh: "宽屏上内容不再挤在中间一小条：铺满导航栏右边的整个窗口，卡片多排几列；表单仍保持适合填写的宽度。手机和窄屏不变。", en: "On a wide screen the content no longer sits in a narrow strip: it fills the window beside the sidebar and cards flow into more columns. Forms keep a comfortable width. Phones and narrow windows are unchanged." },
    { k: "fix", zh: "宽屏切换区域时，左侧的页面目录偶尔留在上一个区域下面，已修好。", en: "Fixed the sidebar page list sometimes staying under the previous area after switching areas." },
  ] },
  { v: "2026-12-04.9", title: { zh: "房屋资料、车辆资料页：分区目录挪到右侧", en: "Home and vehicle profile pages: the section index moves to the right" }, items: [
    { k: "better", zh: "电脑宽屏时，房屋资料和车辆资料页的分区目录（含「录入补全」「记保养」「问咩咩」）挪到右边，滚动时跟着页面；左边是全站导航栏，卡片占中间整列，三块不再挤在一起。", en: "On a wide screen, the section index on the home and vehicle profile pages (with Add from report, Log service and Ask Y) sits on the right and follows as you scroll; the left holds the site sidebar and the cards fill the middle." },
  ] },
  { v: "2026-12-04.8", title: { zh: "电脑宽屏：页面目录直接展开在左侧导航栏里，不再有「目录」按钮", en: "On a wide screen, the page tree opens right in the left sidebar; no more Index button" }, items: [
    { k: "better", zh: "电脑宽屏时，当前区域下面直接展开它的页面目录（房屋有房产、汽车、买卖计划、注意事项，财务、储藏、我的也一样），当前页高亮，点就能去。", en: "On a wide screen, the current area opens its page tree under it in the sidebar (Home: homes, vehicles, plans, alerts; likewise Money, Pantry and Me). The current page is highlighted." },
    { k: "better", zh: "页面标题行的「目录」按钮在宽屏上去掉了（财务页因为里面还有打印、导出，保留）。手机和窄屏不变。", en: "The Index button in page headers is gone on a wide screen (kept on Money pages, where it also holds print and export). Phones and narrow windows are unchanged." },
  ] },
  { v: "2026-12-04.7", title: { zh: "电脑宽屏：底部页签换成左侧导航栏", en: "On a wide screen, the bottom tabs become a left sidebar" }, items: [
    { k: "new", zh: "电脑宽屏（1100px 以上）时，原来的底部页签（今日、储藏、房屋、财务、我的）换成页面左边的固定导航栏，当前区域高亮，储藏的待处理数字还在。", en: "On a wide screen (1100px and up), the bottom tabs (Today, Pantry, Home, Money, Me) become a fixed sidebar on the left. The current area is highlighted and the Pantry count stays." },
    { k: "better", zh: "顶栏变成通栏：站名在左，语言和应用切换在右；内容在导航栏右边居中，比以前略宽。手机和窄屏完全不变。", en: "The top bar spans the full width: name on the left, language and app switcher on the right. Content is centered next to the sidebar and a little wider. Phones and narrow windows are unchanged." },
  ] },
  { v: "2026-12-04.6", title: { zh: "房产页的历史房产不再折叠；车辆概览卡和房产概览卡同一个格式", en: "Past homes are no longer folded; the vehicle overview card now looks like the home overview card" }, items: [
    { k: "better", zh: "「历史房产」「历史车辆」直接显示卡片，不用点开；两个分区之间的间距也收紧了。", en: "Past homes and Past vehicles show their cards directly, and the gap between the two sections is tighter." },
    { k: "better", zh: "车辆概览顶部的卡片改成和房产概览一样：名称 + 标签 + 信息行。原来散在上面的「保养逾期」「已过保」「已用几年」收进信息行，保修、车龄各一行，「保养逾期」挂在「下次保养」后面。", en: "The vehicle overview card now matches the home one: name, tags and fact rows. The old scattered tags moved into rows: warranty, age, and an overdue tag next to Next service." },
    { k: "better", zh: "「共花多少钱」挪到「保养记录」入口里；「添加于 / 更新于」挪到车辆资料页底部。", en: "Total spent moved into the Service log entry; Added / Updated times moved to the bottom of the vehicle profile page." },
  ] },
  { v: "2026-12-04.5", title: { zh: "房产页、汽车页重排：两个分区，历史 / 已归档默认折叠；车辆也能归档了", en: "Homes and Vehicles pages reworked: two sections, history / archived folded by default; vehicles can be archived too" }, items: [
    { k: "better", zh: "「房产」「汽车」页不再套一个大框：第一块是在用的房产 / 车辆（一张时显示详细卡，两张及以上手机用精简卡），标题行右边是「添加」。", en: "The Homes and Vehicles pages drop the big frame: the first section lists what you use now (a full card for one, compact cards on a phone for two or more), with Add on the title row." },
    { k: "better", zh: "第二块是「历史房产」「历史车辆」（已卖出、已归还、已归档），带一句说明，默认折叠，卡片规则一样。", en: "The second section is Past homes / Past vehicles (sold, returned, archived), with a short description, folded by default and using the same cards." },
    { k: "new", zh: "车辆也能归档：车辆概览右上角「⋯」里有「归档」，归档后进「历史车辆」，档案和保养记录都保留，可以恢复。", en: "Vehicles can be archived: use ⋯ on the vehicle overview. Archived vehicles move to Past vehicles with their records and service logs, and can be restored." },
  ] },
  { v: "2026-12-04.4", title: { zh: "手机上「添加」改成右下角圆形按钮；归档的房产并入历史房产；资料页的返回改成标题前的「‹」", en: "Add is a round button at the bottom right on a phone; archived homes join Past homes; Back is a ‹ before the profile title" }, items: [
    { k: "better", zh: "房产页、汽车页：手机上「添加房产」「添加车辆」改成右下角的圆形「＋」按钮；电脑上还在标题行右边。", en: "Homes and Vehicles pages: on a phone, Add is a round + button at the bottom right; on a computer it stays in the title row." },
    { k: "better", zh: "「已归档的房产」不再单独一块，和已卖出、已退租的一起放进「历史房产」，归档的可以在里面恢复。", en: "Archived homes no longer have their own block: they sit in Past homes with sold and ended ones, and can be restored there." },
    { k: "better", zh: "房屋资料、车辆资料页：底部的「返回房屋概览」去掉，改成标题前面的「‹」按钮，点一下回上一页。", en: "Home and vehicle profile pages: the bottom Back to overview button is gone; a ‹ button before the title goes back one step." },
  ] },
  { v: "2026-12-04.3", title: { zh: "房屋资料、车辆资料页：标题带说明图标，电脑上左侧目录，手机上多一个「⋯」菜单", en: "Home and vehicle profile pages: title with an info icon, a side index on a computer, a ⋯ menu on a phone" }, items: [
    { k: "better", zh: "标题「房屋资料」右上角加了小 i 图标，原来的小字说明收进里面。", en: "The title now has a small i icon, and the old line of small text moved into it." },
    { k: "better", zh: "「用验房报告更新」改名「录入补全」，电脑上放在左侧目录最后一项；手机上在标题右边的「⋯」菜单里，菜单第一项是「编辑」。", en: "\"Update from inspection report\" is now \"Add from report\": last item of the side index on a computer, in the ⋯ menu on a phone." },
    { k: "better", zh: "车辆资料页也一样：电脑上左侧目录 + 整宽卡片（信息分两列），目录末尾是「记保养」「问咩咩」；手机上「⋯」菜单里有编辑、记保养、问咩咩。", en: "The vehicle profile page matches: side index and full-width cards on a computer; edit, log service and ask Y in the ⋯ menu on a phone." },
  ] },
  { v: "2026-12-04.2", title: { zh: "房产页、汽车页：添加按钮挪到标题行，手机只有一套 / 一辆时显示完整卡", en: "Homes and Vehicles pages: Add moved to the title row; a single home or vehicle shows its full card on a phone" }, items: [
    { k: "better", zh: "「添加房产」「添加车辆」改成标题行右边的按钮；只有一套房产或一辆车时，卡片占满一行，不再留半边空白。", en: "Add home and Add vehicle are now buttons in the title row; with just one, the card fills the row instead of leaving blank space." },
    { k: "better", zh: "手机上只有一套房产或一辆车时显示完整信息卡；两套及以上用精简卡。", en: "On a phone, one home or vehicle shows the full card; two or more use the compact card." },
    { k: "better", zh: "「已结束的房产」改名叫「历史房产」，和「历史车辆」一致。", en: "\"Ended homes\" is now \"Past homes\", matching \"Past vehicles\"." },
  ] },
  { v: "2026-12-04.1", title: { zh: "新增「我的 → 姐妹站点」页，按 homeworks / sideworks 分组", en: "New Me → Sister sites page, grouped as homeworks / sideworks" }, items: [
    { k: "new", zh: "我的 → 姐妹站点：一个单独的页面，按 homeworks（家庭应用）和 sideworks（个人小工具）两组列出所有站点的链接。", en: "Me → Sister sites: a page of its own listing every site in two groups, homeworks (family apps) and sideworks (side projects)." },
    { k: "better", zh: "右上角的应用切换里不再有「稻种账本」（它归到 sideworks 了），在姐妹站点页里还能找到。", en: "Rice Seed Ledger no longer appears in the top-right app switcher (it now lives in sideworks); find it on the Sister sites page." },
    { k: "better", zh: "设置和介绍里的姐妹站点列表，换成一个进入新页面的入口。", en: "The sister-site lists in Settings and About are now a single link to the new page." },
  ] },
  { v: "2026-12-03.6", title: { zh: "车辆概览、房产页、汽车页的卡片和房屋首页统一", en: "Vehicle overview, Homes and Vehicles pages now use the same cards as the house home" }, items: [
    { k: "better", zh: "车辆概览顶部的信息卡补上状态、动力和「下次保养」，格式和房屋信息卡一致。", en: "The vehicle overview card now shows status, powertrain and next service, in the same layout as the home card." },
    { k: "better", zh: "「房产」「汽车」两页里现有的房产和车辆，也用和房屋首页一样的卡片：电脑上信息完整，手机上精简一行。", en: "The Homes and Vehicles pages use the same cards as the house home: full details on a computer, one compact line on a phone." },
  ] },
  { v: "2026-12-03.5", title: { zh: "房屋首页：每套房产、每辆车一张信息卡", en: "House home: an info card for every home and vehicle" }, items: [
    { k: "new", zh: "房屋首页顶部多了「房产与车辆」：每套房产、每辆车一张卡，电脑上能直接看到保险、牌照、保养等关键信息，点一下进概览。", en: "The house home now starts with Homes and vehicles: one card each, showing insurance, registration, service and more on a computer. Tap to open the overview." },
    { k: "new", zh: "车辆卡和房产卡格式一致，并排时大小相近；手机上收成一行的精简卡，不占地方。", en: "Vehicle and home cards share one layout so they line up; on a phone they shrink to a compact one-line card." },
    { k: "better", zh: "下面的房产、汽车、买卖计划、注意事项改成整行入口，一行一个。", en: "Homes, Vehicles, Buy / sell plans and Alerts below are now full-width rows, one per line." },
  ] },
  { v: "2026-12-03.4", title: { zh: "撤销录入更准：新建的物品也按编号找回", en: "More accurate undo: newly created items are matched exactly" }, items: [
    { k: "better", zh: "撤销一次录入时，新建的物品不再按名字去找，而是直接对应当时建的那一件，不会弄错。", en: "Undoing an entry now targets the exact item that was created, instead of matching by name." },
  ] },
  { v: "2026-12-03.3", title: { zh: "录入记录可以整次撤销了", en: "A whole entry can now be undone from the log" }, items: [
    { k: "new", zh: "录入错了？在「录入购物」页底部的录入记录里点开那一条，点「撤销这次录入」。", en: "Entered something wrong? Open it in the entry log at the bottom of Enter purchases and tap Undo this entry." },
    { k: "new", zh: "可以分别选：库存扣回、删除这次记的花费、购物车恢复成待买。撤销后记录还在，标成「已撤销」。", en: "Choose what to undo: take stock back, delete the spend, and put cart items back to to-buy. The record stays, marked Undone." },
  ] },
  { v: "2026-12-03.2", title: { zh: "录入购物有「录入记录」了：谁录了什么，一眼看清", en: "Entering purchases now keeps a log: see who entered what at a glance" }, items: [
    { k: "new", zh: "每次在「录入购物」确认入库，都会留一条记录：谁、哪天、哪家店、花了多少。", en: "Every time you confirm a purchase, a record is kept: who, when, which store, how much." },
    { k: "new", zh: "点开一条记录，能看到每一行是「入库」「新建并入库」还是「只记花费」，全家都能看到，录之前先看一眼就不会重复录。", en: "Open a record to see each line: stocked, new item, or spend-only. Everyone in the family can see it, so you can check before entering again." },
  ] },
  { v: "2026-12-03.1", title: { zh: "发布日志更快打开：只读最近一个月的记录", en: "Release notes open faster: only the latest month is loaded up front" }, items: [
    { k: "better", zh: "今日页的「新版本」提示现在只下载最近一个月的发布日志，打开应用更省流量。", en: "The \"New version\" notice now downloads only the latest month of release notes, so the app uses less data." },
    { k: "better", zh: "「我的 → 发布日志」页进入时才读取全部历史，内容和以前一样。", en: "The full history is loaded only when you open Me → Release notes; it looks the same as before." },
  ] },
  { v: "2026-12-02.18", title: { zh: "录入购物：新物品先选房产 / 车辆，再选房间和点位，并记住上次放哪", en: "Entering purchases: choose home or vehicle first, then room and spot; remembers where it went last time" }, items: [
    { k: "new", zh: "新建物品的位置多了「放在哪里」：默认是当前查看（或自住）的房产，也可以选车辆，选车辆就直接是车里的点位（后备箱、手套箱……）。只有一套房产又没有车时不显示。", en: "New items get a Where line first: the current (or owner-occupied) home by default, or a vehicle, which lists its own spots (trunk, glove box...). Hidden when you have one home and no vehicle." },
    { k: "new", zh: "同名的东西下次再新建，位置先预选上次放的地方（记在这台设备上，不对可以改）。", en: "The next time you create an item with the same name, its place is pre-filled with where it went last (kept on this device; you can change it)." },
  ] },
  { v: "2026-12-02.17", title: { zh: "录入购物：新建物品时直接选放在哪个房间 / 点位", en: "Entering purchases: pick the room and spot when creating a new item" }, items: [
    { k: "new", zh: "「放进库存」选「新建物品」时，多出「房间」和「点位」两项，和物品页同一份清单；会按分类先猜一个房间，不对就改。", en: "When Put into stock is New item, Room and Spot appear, using the same list as the item page; a room is guessed from the category and can be changed." },
    { k: "better", zh: "选已有物品时，行下面用灰字写出它现在放在哪里，选错物品一眼就能看出来。", en: "When you pick an existing item, its current place is shown in grey under the row, so a wrong pick is easy to spot." },
  ] },
  { v: "2026-12-02.16", title: { zh: "录入购物：一张一张核对更顺手", en: "Entering purchases: reviewing one receipt at a time is smoother" }, items: [
    { k: "better", zh: "读到多张小票 / 订单时一次只展开一张：点开下一张，上一张自动收起。", en: "With several receipts or orders, only one is open at a time: opening the next closes the previous one." },
    { k: "better", zh: "点「核对完了，收起」后，页面停在这一张的标题行上，下一张就在它下面，不用再往上找。", en: "After tapping Done, the page stays on that receipt's header with the next one right below it." },
    { k: "better", zh: "底部：「返回重来」靠左，「确认入库」靠右，按钮上直接写「已核对 a / b 张」。", en: "Bottom bar: Start over on the left, Confirm on the right, with Reviewed a / b shown on the button." },
  ] },
  { v: "2026-12-02.15", title: { zh: "房间与点位：用到的位置，停用、删除前会提醒", en: "Rooms & spots: warnings before disabling or deleting a place in use" }, items: [
    { k: "new", zh: "房间和点位旁边显示「n 件在用」，一眼看出哪些位置放着物品或设备。", en: "Each room and spot shows how many items or equipment use it." },
    { k: "better", zh: "停用一个有物品或设备在用的位置，先告诉你有多少件、问一句再停用；已有的位置不会变，只是新建时选不到。", en: "Disabling a place that is in use now tells you how many and asks first; existing locations stay as they are." },
    { k: "better", zh: "有物品或设备在用的位置不能直接删除，只能改为停用（或先把东西改放别处）。", en: "A place that is in use can't be deleted outright; disable it instead (or move things elsewhere first)." },
  ] },
  { v: "2026-12-02.14", title: { zh: "房屋概览：汽车房屋消耗品的卡片和其他卡片一样大", en: "House overview: the supplies card is now the same size as the others" }, items: [
    { k: "better", zh: "「汽车房屋消耗品」不再单独占一整行，紧跟在「花费」后面，和其他卡片排在同一个格子里；所有卡片一样高，每行按屏幕宽度自动排 1 / 2 / 3 个。", en: "The Car & home supplies card no longer takes a full row; it follows Spending in the same grid. All cards are the same height and wrap 1 / 2 / 3 per row depending on screen width." },
  ] },
  { v: "2026-12-02.13", title: { zh: "房屋概览：房屋卡整张可点，「房间与存放位置」单独成卡", en: "House overview: tap the house card; Rooms & storage spots get their own card" }, items: [
    { k: "better", zh: "房屋卡整张可点，直接进房屋资料；卡片里只留「材料设施」折叠，去掉了底部的「修改」按钮和应急信息（应急信息在房屋资料里看和改）。", en: "The whole house card is tappable and opens the house profile; it keeps only a Materials & features fold, and the Edit button and emergency block are gone from it." },
    { k: "new", zh: "「房间与存放位置」从房屋资料里拿出来，在概览里单独成一张卡，排在「房屋资料」后面、「季节任务」前面；点进去的页面顶上会只读列出应急信息里和位置有关的几项（总水阀、配电箱等）。", en: "Rooms & storage spots now has its own card after House profile and before Seasonal tasks; its page shows the location-related emergency info (shut-offs, panel…) read-only at the top." },
  ] },
  { v: "2026-12-02.12", title: { zh: "存放位置只用房屋资料里的房间和点位", en: "Storage locations now come only from the house profile's rooms and spots" }, items: [
    { k: "better", zh: "去掉旧的那一套固定位置下拉。物品和设备的位置一律从房屋资料里的房间和点位里选；还没有房间清单的房产，会提示先去「房屋资料 → 房间与存放位置」生成。", en: "The old fixed location list is gone. Item and equipment locations are picked from the rooms and spots in the house profile; a property without a room list is asked to generate one first." },
    { k: "better", zh: "库存页的「按位置筛选」改成按房间分组，组里是房间和它的点位。", en: "The inventory location filter is now grouped by room, with each room's spots inside." },
  ] },
  { v: "2026-12-02.11", title: { zh: "「位置与数量」改用房屋资料里的房间和点位", en: "Locations & quantities now use the rooms and spots from the house profile" }, items: [
    { k: "better", zh: "设备的「位置与数量」里，每一处的位置改成从这套房产（或这辆车）的房间和点位里选，和上面的「放在哪里」是同一套。", en: "Each place in an item's Locations & quantities is now picked from this property's (or vehicle's) rooms and spots, the same list as Where it is." },
    { k: "better", zh: "还没有房间清单的房产会提示先到「房屋资料 → 房间与存放位置」生成；以前写的位置文字照样显示，重新选一次就换成新的。", en: "If a property has no room list yet you're asked to generate one first; locations you wrote before still show and are replaced when you pick a new one." },
  ] },
  { v: "2026-12-02.10", title: { zh: "设备详情改成普通分块；去掉「另一语言名称」", en: "Equipment details as plain sections; the other-language name field is removed" }, items: [
    { k: "better", zh: "设备详情页不再折叠：每个分区一张卡，「编辑」按钮在卡片右上角，和车辆资料页一致。", en: "The equipment details page no longer collapses: each section is a card with its Edit button at the top right, like the vehicle profile." },
    { k: "better", zh: "去掉物品、设备、账单表单里的「另一语言名称（选填）」，以及按它切换显示和找重复的做法；已经填过的内容不会被删。", en: "The optional other-language name is gone from item, equipment and bill forms, along with the display switching and duplicate hints built on it. Anything you already entered is kept." },
  ] },
  { v: "2026-12-02.9", title: { zh: "中央空调分室内外记位置，保养提示分开写", en: "Central AC: indoor and outdoor parts, with separate care tips" }, items: [
    { k: "better", zh: "「中央空调」改名「中央空调（室外机 + 室内盘管）」，还是一台设备；现在可以在「位置与数量」里分别写室外机和室内盘管各在哪里。热泵也一样。", en: "Central AC is now \"Central AC (condenser + coil)\" — still one device, but you can note where the outdoor unit and the indoor coil are. Heat pumps work the same way." },
    { k: "better", zh: "空调的检查卡把室外机（翅片、周围空间、异响）和室内（滤网、冷凝水管、盘管）的检查与保养分开写。", en: "The AC check card now separates outdoor-unit checks (fins, clearance, noise) from indoor ones (filter, condensate drain, coil)." },
    { k: "better", zh: "设备页去掉了底部的「记保养」按钮，要记保养请点概要卡右上角 ⋮ 里的「保养」。", en: "The Log service button at the bottom of the equipment page is gone — use Service in the card's ⋮ menu." },
  ] },
  { v: "2026-12-02.8", title: { zh: "设备页更简洁：先看概要卡，细节在「详情」里", en: "Simpler equipment page: a summary card first, details one tap away" }, items: [
    { k: "new", zh: "设备页最上面多了一张概要卡：品牌型号、位置、安装日期、保修、保养周期、负责人、备注一眼看完；点卡片进详情，右上角 ⋮ 里有 详情、编辑、保养、删除。", en: "The equipment page now opens with a summary card showing brand, location, dates, warranty, service cycle, owner and notes. Tap it for details; the ⋮ menu has Details, Edit, Service and Delete." },
    { k: "better", zh: "原来「档案」里的各行收进「详情」页，做成可折叠的分块：默认只展开第一块，每块有自己的「编辑」；菜单里的「编辑」则一次打开全部字段。", en: "The old record rows now live on a Details page as collapsible sections: only the first is open, each has its own Edit button, while Edit in the menu opens every field at once." },
  ] },
  { v: "2026-12-02.7", title: { zh: "添加房产时也能用验房报告自动填写", en: "Fill in a new property from its inspection report" }, items: [
    { k: "new", zh: "添加房产的第一步多了「用验房报告自动填写」：上传报告后，建成年份、屋面、地面、应急位置等先填进草稿，房产建好之前不会保存任何东西。", en: "The first step of adding a property now has “Fill in from an inspection report”: the year built, roof, flooring and shutoff locations go into the draft first, and nothing is saved until the property is created." },
    { k: "new", zh: "报告里读到的暖风炉、热水器、空调等设备会列在确认页的「待创建的设备」里，点「确认并创建」时和房产一起加上。", en: "Devices found in the report (furnace, water heater, AC…) are listed on the confirm page under “Devices to create” and are added together with the property." },
  ] },
  { v: "2026-12-02.6", title: { zh: "用买房时的验房报告补全房屋资料和设备", en: "Fill in the house profile and equipment from your inspection report" }, items: [
    { k: "new", zh: "房屋资料页和设备页多了入口：上传验房报告（PDF），自动读出屋面、外墙、地面、应急位置，以及暖风炉、热水器、空调等设备的品牌、型号、序列号和出厂年份。", en: "The house profile and equipment pages have a new entry: upload an inspection report (PDF) and it reads the roof, siding, flooring, shutoff locations, and each device's brand, model, serial number and manufacture year." },
    { k: "new", zh: "读出来的内容先和你现有的资料对比，分成补空、更正、新增、状况备注，一项一项勾选再保存；和现有资料不一样的「更正」默认不勾，报告里的位置也只提示、不会自动改。", en: "What it reads is compared with your current data and split into fill-ins, corrections, new devices and condition notes. You tick each item before saving; corrections are unticked by default and locations are only shown, never changed automatically." },
    { k: "better", zh: "PDF 只在本机读文字，不上传；姓名、地址、电话去掉后文字才发给你选的 AI 服务商，不保存。", en: "The PDF is read on your device and never uploaded. Names, addresses and phone numbers are removed before the text goes to your chosen AI provider, and nothing is saved." },
  ] },
  { v: "2026-12-02.5", title: { zh: "设备、账单也能填「另一语言名称」，切换语言时显示对应的名字", en: "Equipment and bills can have a name in the other language too" }, items: [
    { k: "new", zh: "添加 / 编辑设备、编辑账单时，多了选填的「另一语言名称」：名称是中文就填英文（Furnace），反过来也行。", en: "Adding or editing equipment, and editing bills, now has an optional name in the other language: English if the name is Chinese (Furnace), or the reverse." },
    { k: "better", zh: "界面切到另一种语言时，设备页、账单标题和账单清单显示对应的名字；没填的显示原名。", en: "When you switch language, equipment pages, bill titles and bill lists show the matching name; ones without it show the original." },
  ] },
  { v: "2026-12-02.4", title: { zh: "物品可以填「另一语言名称」：中英文切换显示，两种写法都对得上同一件", en: "Items can have a name in the other language: shown per language, both spellings match the same item" }, items: [
    { k: "new", zh: "添加 / 编辑物品时多了选填的「另一语言名称」：名称是中文就填英文（Milk），反过来也行；填中文名时会按站内字典自动建议。", en: "Add or edit an item and fill in an optional name in the other language: English if the name is Chinese (Milk), or the reverse. The built-in dictionary suggests one as you type." },
    { k: "better", zh: "界面切到英文显示英文名，切到中文显示中文名；没填的就显示原名。库存、详情、补货、采购等处都一样。", en: "English mode shows the English name and Chinese mode the Chinese one; items without one show their original name. Applies to stock, details, restock, shopping and more." },
    { k: "better", zh: "防重复更聪明：录 milk 会认出已有的「牛奶」；中英文名字对上同一件后，再录哪一种都不会建成两件（数据库也拦着）。", en: "Smarter duplicate protection: entering “milk” recognises the existing 牛奶, and once both names are linked, neither spelling can create a second item (the database enforces it too)." },
    { k: "new", zh: "导入线上订单时，每一行会提示相近的已有物品，比如 Dawn dish soap 2-pack → 已有的「洗洁精」；是同一样东西就在「放进库存」里选它，下次直接对上。", en: "When importing online orders, each line now points out similar existing items, e.g. Dawn dish soap 2-pack → your existing dish soap. Pick it under “Add to stock” and it will match directly next time." },
  ] },
  { v: "2026-12-02.3", title: { zh: "录入购物：每张小票变成可折叠的标题行，带「已核对」状态", en: "Log a purchase: each receipt is now a collapsible header with a Reviewed status" }, items: [
    { k: "better", zh: "一次读到多张小票 / 订单时，每张是一行标题：商店、日期、几项、合计，一眼扫完；点标题展开或折叠。超过 3 张时，除第一张外默认折起来。", en: "When several receipts or orders are read at once, each is a header row showing store, date, item count and total; tap to expand or collapse. With more than 3, all but the first start collapsed." },
    { k: "new", zh: "每张小票有状态标签：未核对 / 已核对 ✓ / 已录入过 / 不录入。核对完点小票底部的「核对完了，收起」才算已核对，并自动带你去下一张；上方显示「已核对 几 / 几 张」，还有「全部展开 / 全部折叠」。", en: "Each receipt has a status tag: Not reviewed / Reviewed ✓ / Already recorded / Skipped. Tap “Done reviewing” at the bottom of a receipt to mark it and jump to the next one; the top shows how many are reviewed, with Expand all / Collapse all." },
  ] },
  { v: "2026-12-02.2", title: { zh: "账单「已结束」更醒目：绿色标签 + 一句放心的话", en: "Ended bills stand out: a green tag and a reassuring note" }, items: [
    { k: "better", zh: "房子卖出、最后一期缴完后，账单卡片和详情顶部的「已结束」变成绿色实心标签（带 ✓），整张卡也换成淡绿底，一眼就知道这笔不用再管了。", en: "Once a home is sold and the last payment is made, “Ended” on the bill card and detail header is now a solid green tag with a ✓, on a soft green card, so it's clear you're done with it." },
    { k: "new", zh: "卡片里多一句说明：不再提醒、不计入每月预算，并显示最后一次缴费的日期。", en: "The card now says it won't remind you or count toward the monthly budget, and shows the date of the last payment." },
  ] },
  { v: "2026-12-02.1", title: { zh: "新增「礼品卡充值」分类：买礼品卡不再算花费", en: "New category “Gift card top-up”: buying a gift card no longer counts as spending" }, items: [
    { k: "new", zh: "花费分类里多了「转账 · 礼品卡充值」：买 Amazon、饭店、ChatGPT 等礼品卡自用，只是把钱变成预付余额，不算花费、不进预算；等你用这张卡买东西时，那一笔才算。", en: "A new “Transfers · Gift card top-up” spending category: buying a gift card for yourself just turns money into prepaid balance, so it isn't counted as spending or budgeted. The purchase you make with it later is what counts." },
    { k: "better", zh: "导入线上订单时，名字里带「Gift Card」的商品默认记成「礼品卡充值」；如果是买来送人的，在确认页把花费分类改成「礼物」。", en: "When importing online orders, items with “Gift Card” in the name now default to Gift card top-up; if it's a gift for someone else, change the spending category to Gifts on the review page." },
  ] },
  { v: "2026-12-01.25", title: { zh: "缴费记录、保养记录：也可以直接看上一笔、下一笔", en: "Payments and maintenance logs: jump to the previous or next one" }, items: [
    { k: "new", zh: "从账单的「缴费记录」清单（周期性和一次性账单都一样）或设备的「保养记录」清单点进某一条后，页面右上（手机在屏幕下方）多了「‹ 3 / 12 ›」，一点就能接着看清单里的上一条、下一条，顺序和你进来时的搜索、筛选、排序一致。", en: "After opening a record from a bill Payments list (recurring or one-time) or an equipment Maintenance list, a ‹ 3 / 12 › control appears at the top right (at the bottom of the screen on a phone): tap it to move to the previous or next record in the same searched, filtered, sorted list." }
  ] },
  { v: "2026-12-01.24", title: { zh: "车辆页新增「位置与设备」：车上的点位自己设，设备也能放车上", en: "Vehicles get Places and equipment: set your own in-car spots, and keep equipment in the vehicle" }, items: [
    { k: "new", zh: "车辆页多了「位置与设备」：默认有「车内」「车外 / 车底」两个区域，点位更全（后备箱、后备箱地板下、前 / 中 / 后排座椅下、车底备胎位、车顶、引擎舱……）。可以自己加区域和点位、改名、停用，还能一键补全默认点位。", en: "Vehicles now have Places and equipment: two default areas, Inside the car and Outside / underneath, with more spots (trunk, under the trunk floor, under front / middle / rear seats, spare-tire spot, roof, engine bay…). Add your own areas and spots, rename or turn them off, or add the defaults with one tap." },
    { k: "new", zh: "设备和工具也能放在车上：添加或编辑设备时，「放在哪里」可以选某辆车，再选车内的点位。这辆车的页面会列出放在车上的设备（比如汽车电瓶）。", en: "Equipment and tools can now be kept in a vehicle: choose a vehicle under Where is it kept, then a spot inside it. The vehicle page lists the equipment kept there (e.g. the car battery)." },
    { k: "better", zh: "房屋资料的房间清单不再显示车辆，车的位置统一在车辆自己的页面里管理。", en: "House info's room list no longer shows vehicles; a vehicle's places are managed on the vehicle's own page." }
  ] },
  { v: "2026-12-01.23", title: { zh: "账单详情：也可以直接看上一张、下一张", en: "Bill details: jump to the previous or next bill" }, items: [
    { k: "new", zh: "从「账单明细」点进某张账单（周期性或一次性）后，页面右上（手机在屏幕下方）多了「‹ 3 / 28 ›」，一点就能接着看清单里的上一张、下一张，顺序和你进来时的筛选、排序一致；同一张账单在清单里出现好几期，只算一张。", en: "After opening a bill (recurring or one-time) from Bill details, a ‹ 3 / 28 › control appears at the top right (at the bottom of the screen on a phone): tap it to move to the previous or next bill in the same filtered, sorted list. A bill that shows up for several periods counts once." },
    { k: "fix", zh: "设备列表点「继续加载」或搜索后，分组下的说明文字不再一会儿是整段、一会儿收成 ⓘ，列表高度不再跳。", en: "On the Equipment list, the notes under each group no longer flip between a full paragraph and an ⓘ after Load more or a search, so the list height stops jumping." }
  ] },
  { v: "2026-12-01.22", title: { zh: "清理：不再用的「自定义存放位置」彻底删掉", en: "Cleanup: the unused custom storage locations feature is fully removed" }, items: [
    { k: "better", zh: "位置都改成房间和点位后，旧的「自定义 / 重命名存放位置」数据和读写已经没有用处，从应用里删掉了。不影响你已经放好的物品和设备。", en: "Now that locations are rooms and spots, the old custom / renamed location data and its read-write code are no longer needed and have been removed. Your items and equipment are not affected." }
  ] },
  { v: "2026-12-01.21", title: { zh: "房间位置收尾：旧的位置和翻译页删了，点位写房间名，车辆也能选位置", en: "Places wrap-up: old location and translation pages removed, room names in the spot list, vehicles get places too" }, items: [
    { k: "better", zh: "「我的 → 设置」里旧的「分类与小类」「存放位置」和「自定义名称的翻译」删掉了：分类的英文名在「储藏 → 设置」里填，房间和点位的英文名在房屋资料里填。", en: "The old Categories, Locations and custom-name Translations pages in Me → Settings are gone: category English names are set in Storage → Settings, and room and spot English names in House info." },
    { k: "better", zh: "「储藏 → 设置」不再有存放位置：物品和设备都改选房间和点位了。点位下拉的第一项直接写房间名（比如「主卧」「地下室」），不再是「整个房间」。", en: "Storage → Settings no longer has Locations: items and equipment now pick a room and spot. The first entry in the spot list is the room name itself (e.g. Primary bedroom, Basement), not Whole room." },
    { k: "new", zh: "车辆的停放位置也选房间 / 点位了（比如车库）。房屋资料的「房间清单」里每辆车有自己的一栏，「车内」的后备箱、手套箱等点位可以改名、停用、添加。", en: "A vehicle's parking spot is now a room and spot too (e.g. Garage). House info → Rooms now has a section per vehicle where the trunk, glove box and other in-car spots can be renamed, turned off or added." }
  ] },
  { v: "2026-12-01.20", title: { zh: "花费、收入明细：也可以直接看上一笔、下一笔", en: "Spending and income details: jump to the previous or next entry" }, items: [
    { k: "new", zh: "从花费明细或收入明细点进某一笔后，右上（手机在屏幕下方）多了「‹ 3 / 60 ›」，一点就能接着看清单里的上一笔、下一笔，顺序和你进来时的筛选、排序一致；翻到已经加载的最后一笔，还会先帮你读下一页再接着看。", en: "After opening an entry from Spending or Income, a ‹ 3 / 60 › control appears at the top right (at the bottom of the screen on a phone): tap it to move to the previous or next entry in the same filtered, sorted list. At the last loaded entry it loads the next page for you and carries on." }
  ] },
  { v: "2026-12-01.19", title: { zh: "设备详情：也可以直接看上一台、下一台", en: "Equipment details: jump to the previous or next unit" }, items: [
    { k: "new", zh: "从「设备保养」的清单点进某台设备后，页面右上（手机在屏幕下方）多了「‹ 3 / 12 ›」，一点就能接着看清单里的上一台、下一台，顺序和你进来时的筛选、排序一致。", en: "After opening a unit from the Equipment list, a ‹ 3 / 12 › control appears at the top right (at the bottom of the screen on a phone): tap it to move to the previous or next unit in the same filtered, sorted list." }
  ] },
  { v: "2026-12-01.18", title: { zh: "物品详情：可以直接看上一件、下一件", en: "Item details: jump to the previous or next item" }, items: [
    { k: "new", zh: "从库存点进某件物品后，名称右边多了「‹ 3 / 47 ›」，一点就能接着看清单里的上一件、下一件，顺序和你进来时的筛选、排序一致；电脑上还可以按键盘左右键。", en: "After opening an item from Inventory, a ‹ 3 / 47 › control sits beside the name: tap it to move to the previous or next item in the same filtered, sorted list. On a computer you can also use the left and right arrow keys." },
    { k: "new", zh: "手机上这个控件放在屏幕下方、底部导航上面，单手就能点；退出详情时一次就回到库存清单。", en: "On a phone the control floats just above the bottom bar so one thumb can reach it, and leaving the details takes you back to the inventory list in one step." }
  ] },
  { v: "2026-12-01.17", title: { zh: "点进详情再返回，列表不再回到第一页", en: "Going back from a detail page no longer sends the list to the first page" }, items: [
    { k: "fix", zh: "库存、设备、账单、花费、收入：点进某一条再返回，已经加载的行都还在，不用重新往下翻、重新等加载。", en: "Inventory, equipment, bills, spending and income: after opening a record and going back, the rows you had loaded are still there, with no scrolling and waiting again." },
    { k: "fix", zh: "花费和收入的详情页返回后，会回到你刚才看的位置；列表比较长、还在加载时，也会等它加载完再回到原位。", en: "Going back from a spending or income record returns you to where you were, and waits for a long list to finish loading before scrolling there." }
  ] },
  { v: "2026-12-01.16", title: { zh: "储藏 → 设置 → 存放位置：一行一个位置，可以搜索，英文名跟着填", en: "Storage → Settings → Locations: one row each, searchable, with English names" }, items: [
    { k: "better", zh: "存放位置搬进「储藏 → 设置」，和分类与小类一样：按房间分成可折叠的面板，每个位置一行，下面小字是英文名和放了几件，右边「⋯」菜单。", en: "Storage locations moved into Storage → Settings and look like Categories: collapsible panels by room, one row each with the English name and item count in small text, and a ⋯ menu." },
    { k: "new", zh: "新建或重命名位置时可以填英文名；改名后英文名跟着带过去。顶上有搜索框，中文、English 都能搜。", en: "You can now enter an English name when adding or renaming a location, and it follows the new name. A search box on top finds Chinese or English." }
  ] },
  { v: "2026-12-01.15", title: { zh: "储藏的目录重新整理：采购、库存、设置各管一摊", en: "Storage menu reorganised: Shopping, Inventory and Settings each hold their own pages" }, items: [
    { k: "better", zh: "「购买排行」放进「采购」里，「录入购物」放进「库存」里（排最后一个），不再和它们并排；原来的链接、快捷操作照样能用。", en: "Top buys now sits inside Shopping and Scan receipt inside Inventory (as its last page) instead of next to them. Old links and shortcuts still work." },
    { k: "new", zh: "储藏新增「设置」：里面有「分类与小类」（可以搜索、给自建的分类填英文名）和「菜单」。顶上的目录和路径也同步改了。", en: "Storage has a new Settings area with Categories (searchable, with English names for the ones you made) and Menu. The menu button and the path at the top follow the new layout." }
  ] },
  { v: "2026-12-01.14", title: { zh: "设置 → 分类与小类：一行一个分类，可以搜索，英文名跟着填", en: "Settings → Categories: one row per category, searchable, with English names built in" }, items: [
    { k: "better", zh: "分类按「日常消耗品 / 汽车房屋 / 家居耐用品」分成可折叠的面板，每个分类一行：图标、名字、标签，下面小字是英文名和小类，右边「⋯」菜单。", en: "Categories are grouped into collapsible panels (everyday supplies / car & house / durables), one row each: icon, name, tags, a small line with the English name and subcategories, and a ⋯ menu." },
    { k: "new", zh: "顶上有搜索框（中文、English 都能搜）和「只看缺英文名的」；自己建的分类和小类，点「翻译 / 英文名」就地填英文，不用再去翻译清单里找。", en: "A search box (Chinese or English) and an Only missing an English name filter sit on top. For categories and subcategories you made, tap Translate / English name to fill in the English right there." }
  ] },
  { v: "2026-12-01.13", title: { zh: "设置里的「自定义名称的翻译」不再列房间和点位", en: "Translations of your own names no longer lists rooms and spots" }, items: [
    { k: "better", zh: "房间和点位现在每行自己有中文名和英文名，所以设置 → 自定义名称的翻译里不再重复列出它们；那里只留自定义存放位置、自建的分类和小类。", en: "Rooms and spots now have their own Chinese and English names, so Settings → Translations of your own names no longer lists them again — it keeps only custom storage locations, categories and subcategories." }
  ] },
  { v: "2026-12-01.12", title: { zh: "房间清单：每个分组是一整块面板，层次更清楚", en: "Room list: each group is now one panel, so the levels are easier to read" }, items: [
    { k: "better", zh: "每个分组现在是一整块浅底面板，标题在面板顶部，房间卡片和点位都放在面板里面，一眼看得出谁包含谁，手机上更明显。", en: "Each group is now one light panel with its title on top, and its rooms and spots sit inside it — it is clear at a glance what contains what, especially on a phone." },
    { k: "better", zh: "字号分了档：分组标题最大，房间和点位名字次之，小字最小，不再出现下面比标题还大的情况。手机上统计小字放到标题下一行。", en: "Text sizes now step down: group title largest, then room and spot names, then small text — no more rows bigger than their heading. On a phone the summary moves to the line under the title." }
  ] },
  { v: "2026-12-01.11", title: { zh: "房间清单：分组可折叠、状态更醒目，添加房间 / 点位改成弹出表单", en: "Room list: collapsible groups, clearer states, and pop-up forms to add rooms and spots" }, items: [
    { k: "better", zh: "每个分组可以折叠，标题后面小字显示「房间 启用 3/共 5 · 点位 启用 23/共 65」。房间标题同时显示中文名和英文名，英文界面里英文在前。", en: "Each group can be collapsed, with a summary like \"Rooms 3 of 5 on · Spots 23 of 65 on\". Room titles show both the Chinese and English names, English first in the English view." },
    { k: "better", zh: "展开的房间有浅绿底色，停用的房间是浅灰底加虚线边，一眼分得出。在同一分组里展开一个房间，另一个会自动折叠；折叠前没保存的点位编辑会保留。", en: "An open room has a light green background and a disabled room a light grey one with a dashed border. Opening a room in a group collapses the other one, and unsaved spot edits are kept." },
    { k: "new", zh: "「添加房间」挪到「更新房间清单」旁边，「添加点位」放在每个房间里，都改成点开弹出表单：中英文名，房间选分组和是否立即启用，点位选「家具 / 家电」或「房屋自带」和所在房间。", en: "Add room now sits next to Update room list, and Add spot is inside each room. Both open a pop-up form: Chinese and English names; for a room, its group and whether to enable it now; for a spot, Furniture / appliance or Built-in and which room." },
    { k: "better", zh: "房间的中文名、英文名分开保存，改一个不会清掉另一个，系统自带的房间也能填英文名。", en: "A room's Chinese and English names are saved separately, so changing one no longer clears the other — built-in rooms can have an English name too." }
  ] },
  { v: "2026-12-01.10", title: { zh: "点位可以调顺序，自建的还能挪到别的房间", en: "Reorder spots, and move ones you added to another room" }, items: [
    { k: "new", zh: "点位的「⋯」菜单里多了「上移」「下移」，常用的可以排到前面。", en: "The ⋯ menu on a spot now has Move up and Move down, so the ones you use most can go first." },
    { k: "new", zh: "自己添加的点位可以「移到别的房间」，或者编辑时直接换「所在房间」。系统自带的点位不能挪，免得更新房间清单时又补回来一份。", en: "Spots you added can be moved to another room from the menu, or by changing Room while editing. Built-in spots cannot be moved, so updating the room list will not add a duplicate." }
  ] },
  { v: "2026-12-01.9", title: { zh: "房间里的点位改成一行一条，操作收进「⋯」", en: "Spots in a room are now one row each, with actions in a ⋯ menu" }, items: [
    { k: "better", zh: "点位不再是一排输入框：一行写名字和小标签（房屋自带 / 家具家电 / 自建 / 已停用），下面一行小字是另一种语言的名字，系统的点位也看得到英文名。", en: "Spots are no longer a row of input boxes: one line has the name and small tags (built-in / furniture / custom / disabled), and a small line below shows the name in the other language — built-in spots too." },
    { k: "new", zh: "每行右边有「⋯」菜单：编辑、启用 / 停用、删除（只有自建的）。手机上长按、电脑上右键也能打开；电脑上鼠标移上去还会露出「编辑」「停用」两个快捷按钮。", en: "Each row has a ⋯ menu: Edit, Enable / Disable, Delete (custom ones only). Long-press on a phone or right-click on a laptop opens it too, and hovering on a laptop shows quick Edit and Disable buttons." },
    { k: "new", zh: "编辑时这一行就地展开，可以同时改中文名和英文名，系统自带的点位也能改。电脑上点位分两列排。", en: "Editing opens right in the row so you can change both the Chinese and English name, including built-in spots. On a laptop spots are laid out in two columns." }
  ] },
  { v: "2026-12-01.8", title: { zh: "自己添加的房间和点位，可以分别填中文名和英文名", en: "Rooms and spots you add can have separate Chinese and English names" }, items: [
    { k: "new", zh: "自己添加的房间和点位，多了一栏「英文名」：中文界面显示中文名，英文界面显示英文名，不用再二选一。", en: "Rooms and spots you add now have an English name field: the Chinese view shows the Chinese name and the English view shows the English one." },
    { k: "better", zh: "改自己添加的名字时，不会再把已填的英文名清掉。系统生成的房间和点位不变。", en: "Renaming something you added no longer wipes the English name. Rooms and spots generated by the app work as before." }
  ] },
  { v: "2026-12-01.7", title: { zh: "自己添加的房间可以选分组，也能随时改", en: "Pick a group for rooms you add — and change it any time" }, items: [
    { k: "new", zh: "添加房间时多了一个分组选择：起居、卧室、卫浴与洗衣、储物、室外，不再一律放进「储物」。", en: "Adding a room now lets you pick its group: Living, Bedrooms, Baths & laundry, Storage or Outdoor — no more everything landing in Storage." },
    { k: "new", zh: "自己添加的房间，打开卡片里有「所属分组」，随时可以换。系统生成的房间分组不变。", en: "Rooms you added have a Group setting in their card you can change any time. Rooms generated by the app keep their group." }
  ] },
  { v: "2026-12-01.6", title: { zh: "新增「浴缸」设备卡，热水浴缸改叫「户外 SPA」", en: "New Bathtub device card; Hot tub is now labelled as an outdoor spa" }, items: [
    { k: "new", zh: "生成设备时多了「浴缸」：浴室里的泡澡缸和带喷嘴的按摩浴缸都记在这里，不用换水加药，只要每年补边缘填缝胶、清地漏。", en: "Generate devices now offers Bathtubs: the bathroom soaking tub and jetted tubs go here — no water changes or chemicals, just yearly caulk and drain care." },
    { k: "better", zh: "「热水浴缸」改名「热水浴缸（户外 SPA）」，图标换成 ♨️，说明里写清它有加热器、水泵、滤芯，和浴室的普通浴缸不是一回事。", en: "Hot tub is now \"Hot tub (spa)\" with a ♨️ icon, and its note explains it has a heater, pump and filter — not the same as a bathroom tub." }
  ] },
  { v: "2026-12-01.5", title: { zh: "阁楼装修成能住人的，也算一层", en: "A finished attic you can live in now counts as a floor" }, items: [
    { k: "new", zh: "勾了「阁楼」后多一个选择：放东西（不算一层），或装修过、能住人（算一层）。能住人的阁楼会在「每层的房间」表里多一行，卧室、卫生间可以填在阁楼。", en: "Ticking Attic now offers a choice: storage (not a floor) or finished and livable (counts as a floor). A livable attic gets its own row in \"Rooms on each floor\" for bedrooms and bathrooms." },
    { k: "better", zh: "能住人的阁楼会出现在房间的「楼层」下拉里；阁楼里的房间显示成「阁楼次卧」这样。放东西的阁楼还是一个储物房间，和以前一样。", en: "A livable attic appears in a room's Floor dropdown, and its rooms read like \"Attic bedroom\". A storage attic is still a storage room, as before." }
  ] },
  { v: "2026-12-01.4", title: { zh: "地下室可以选「没装修 / 部分装修 / 全装修」，装修的地下室算一层", en: "Basement: unfinished, partly or fully finished — a finished basement counts as a floor" }, items: [
    { k: "new", zh: "房间构成里，勾了「地下室」设施后多一个「地下室装修情况」：没装修只放东西；部分装修或全装修，地下室就算一层，「每层的房间」表里会多一行，可以填地下室有几间卧室、几个卫生间。", en: "Once the Basement facility is ticked, the room layout has a \"Basement finish\" choice: unfinished is storage only; partly or fully finished makes the basement a floor with its own row in \"Rooms on each floor\" for bedrooms and bathrooms." },
    { k: "new", zh: "部分装修和全装修的地下室，仍会留一个小的设备储物间，放冷冻柜、工具、杂物。", en: "A partly or fully finished basement still keeps a small utility / storage room for the freezer, tools and clutter." },
    { k: "better", zh: "房间的「楼层」下拉里，住人的地下室会出现「地下室」；地下室里的房间显示成「地下室客卫」这样，不再是「-1 楼」。只有 1 个地上层加地下室的房子也能填每层的房间。", en: "A finished basement appears as \"Basement\" in a room's Floor dropdown, and its rooms read like \"Basement guest bath\". A one-storey home with a finished basement can also fill in rooms per floor." }
  ] },
  { v: "2026-12-01.3", title: { zh: "房间与存放位置：电脑上房间卡片分两列", en: "Rooms & storage spots: room cards in two columns on a laptop" }, items: [
    { k: "better", zh: "电脑上，房间清单里的房间卡片分两列排，一屏能看到更多房间；点开的那一张占满整行，里面的名称、楼层和点位更好填。", en: "On a laptop the room cards are in two columns so you see more rooms at once; the one you open takes the full row so its name, floor and spots are easier to edit." },
    { k: "better", zh: "「每层的房间」表格不再拉得过宽，卧室、全卫、半卫三个输入框大小合适。", en: "The \"Rooms per floor\" table is no longer stretched too wide; the bedroom and bathroom boxes are a sensible size." }
  ] },
  { v: "2026-12-01.2", title: { zh: "房屋资料页：电脑上不再挤成两条窄栏", en: "House profile: no longer squeezed into two narrow columns on a laptop" }, items: [
    { k: "better", zh: "电脑上，房屋资料页左边多了「分区目录」，点一下就跳到对应的卡片；右边每个分区的卡片占满整行，内容分两列排，地址、须知这些长内容不再被挤得折行。", en: "On a laptop the house profile now has a section list on the left that jumps to each card; the cards on the right use the full width with details in two columns, so long text like addresses and rules no longer wraps awkwardly." },
    { k: "better", zh: "这一页在电脑上放宽了一些，顶栏跟着一起放宽，保持对齐。手机上没有变化。", en: "This page is a little wider on a laptop, with the top bar widening together so they stay aligned. Nothing changes on a phone." }
  ] },
  { v: "2026-12-01.1", title: { zh: "房间的「楼层」下拉跟着楼层数走", en: "A room's \"Floor\" dropdown now follows your floor count" }, items: [
    { k: "fix", zh: "房间里的「楼层」选项原来固定列到 5 楼；现在按房间构成里填的楼层数来列，1 层的房子只有 1 楼，6 层的也能选到 6 楼。", en: "The Floor options used to stop at 5; they now follow the number of floors in the layout, so a 1-floor home lists only floor 1 and a 6-floor home reaches floor 6." },
    { k: "better", zh: "房间已经设好的楼层，就算后来把楼层数改小了，也会保留在下拉里，不会被悄悄清空。", en: "A room's saved floor stays in the dropdown even if you later lower the floor count, so it is never cleared silently." }
  ] },
];
