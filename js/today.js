/* 首页 · 今日（2026-12-19 重排：不再轮播，一屏看完，设计说明见 docs/design-today.md）：
 *   问候 + 一句话总结 → 快捷操作一排（手机横滑）→ 今天要做（左栏）‖ 家里状况小格子 + 此刻相关（today-now.js）+ 问咩咩一行（右栏）
 * 手机一栏（读屏和 Tab 顺序 = 视觉顺序），宽屏 ≥ 900px 两栏。各块在 today-cards.js / today-tiles.js。
 * 角色：没有财务权限的家人看不到「钱 · 本月」格子（不是 CSS 隐藏，是根本不画），账单格子不显示金额，快捷操作里没有财务专属的页面。
 * 首页不读提醒总线；全部模块的提醒在「全部待办和提醒」（alerts-page.js，点开才加载）。 */
import { state } from "./core/state.js";
import { currentWeather, wxLoc } from "./core/weather.js";
import { Store } from "./core/store.js";
import { href } from "./core/router.js";
import { releaseBadgeHTML } from "./core/releases-ui.js";
import { esc } from "./core/util.js";
import { locale, t } from "./core/i18n.js";
import { financeOk, quickOk } from "./core/finance-access.js";
import { allBillsHref } from "./bills/all-href.js";
import { deviceLinkPrompt, myPersonOf, personNameOf } from "./settings/family-lite.js";
import { summaryLine, todayAlerts, todoCard } from "./today-cards.js";
import { LZ } from "./app/lazy-modules.js";
import { askBar, statusTiles } from "./today-tiles.js";
import { nowCard } from "./today-now.js";

const PREF_KEY = "hmh-today";
export function setTodayPref(patch) {
  Object.assign(state.today, patch);
  try { localStorage.setItem(PREF_KEY, JSON.stringify(state.today)); } catch { /* 忽略 */ }
}
let rerenderToday = () => {};
export const initTodayRender = (fn) => { rerenderToday = fn; };

/* ───────────── 今日 ───────────── */
export function viewToday() {
  state.quickEdit = false; state.quickAdd = false; state.quickSwap = null;   // 编辑快捷操作在自己的页面（#/quick）
  const noProfile = state.houseEnabled && state.propertyId && !state.houseProfiles[state.propertyId];
  const loading = loadHouseAlerts(), all = todayAlerts();
  return `
    ${headHtml(all)}
    ${Store.mode === "cloud" ? deviceLinkPrompt() : ""}
    ${releaseBadgeHTML() ? `<section class="section today-rl">${releaseBadgeHTML()}</section>` : ""}
    ${quickRow()}
    ${noProfile ? `<section class="section"><div class="panel cta-panel">
      <div><b>${t("还没填房屋资料")}</b><p class="muted">${t("填好后会提示哪些部位归自己维护、材料怎么保养，并一次加好常用的汽车房屋消耗品。")}</p></div>
      <a class="ui-btn" data-tone="primary" href="${href("house", "profile")}">${t("填写房屋资料")}</a></div></section>` : ""}
    <div class="section today-layout">
      <div class="today-col">${todoCard(all, { loading })}</div>
      <div class="today-col">${statusTiles(() => rerenderToday())}${nowCard(all)}${askBar()}</div>
    </div>`;
}

/* 房屋的提醒（季节任务、交易、设备保养）由那几个模块加载时注册进提醒总线；首页先画已有的，页面空闲后再下载它们（和注意事项页同一组），读完重画一次 */
let houseAlerts = "idle";   // idle → busy → done
function loadHouseAlerts() {
  if (!state.houseEnabled || houseAlerts === "done") return false;
  if (houseAlerts === "idle") {
    houseAlerts = "busy";
    const go = () => LZ.alertsPage.load().catch((e) => console.warn("[today] house alerts", e?.message)).finally(() => { houseAlerts = "done"; if (state.route?.section === "today") rerenderToday(); });
    (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(go, { timeout: 2000 });
  }
  return true;
}

/** 日期 · 星期 · 天气 一行小字在上，问候，下面一句话总结今天的事 */
function headHtml(all) {
  const h = new Date().getHours(), hi = h < 5 ? t("夜深了") : h < 11 ? t("早上好") : h < 13 ? t("中午好") : h < 18 ? t("下午好") : t("晚上好");
  const dateText = new Date().toLocaleDateString(locale(), { month: "long", day: "numeric", weekday: "long" });
  const who = personNameOf(myPersonOf()) || state.displayName;   // 问候用家庭成员的名字；这台设备还没链接家庭成员时才用设备的称呼
  const name = who && who !== "我" && who !== t("我") ? who : "";
  const wx = currentWeather(() => { if (state.route?.section === "today") rerenderToday(); });
  const wxHtml = wx ? `<span class="today-wx" title="${esc(wx.label)}"><span aria-hidden="true">${wx.icon}</span><span class="sr-only">${esc(wx.label)}</span> ${wx.temp}${esc(wx.unit)}</span>`
    : wxLoc() ? "" : `<button type="button" class="today-wx-on" data-action="wx-enable" title="${esc(t("允许定位后显示当地天气（位置只存在这台设备上）"))}">🌤️ ${t("显示天气")}</button>`;
  return `<section class="section today-head">
    <p class="today-date">${esc(dateText)}${wxHtml}</p>
    <h2 class="today-hi">${esc(name ? t("{hi}，{name}", { hi, name }) : hi)}</h2>${summaryLine(all)}</section>`;
}

/* ── 快捷操作：问候下面一排（手机横滑，宽屏一行排开）；最后一个是「编辑」，进 #/quick 增删、换、拖动排序 ── */
function quickRow() {
  const mine = quickList().map((id) => PRESETS().find((p) => p[0] === id)).filter(Boolean);
  const one = ([id, icon, nm]) => id.startsWith("action:")
    ? `<li><button type="button" class="tq-chip" data-action="quick-run" data-id="${esc(id)}"><span aria-hidden="true">${icon}</span>${esc(nm)}</button></li>`
    : `<li><a class="tq-chip" href="${esc(quickHref(id))}"><span aria-hidden="true">${icon}</span>${esc(nm)}</a></li>`;
  const edit = `<li><a class="tq-chip tq-edit" href="${href("quick")}" aria-label="${esc(t("编辑快捷操作"))}"><span aria-hidden="true">✎</span>${t(mine.length ? "编辑" : "添加快捷操作")}</a></li>`;
  return `<nav class="section tquick" aria-label="${esc(t("快捷操作"))}"><ul class="tq-row">${mine.map(one).join("")}${edit}</ul></nav>`;
}

/** #/quick：编辑快捷操作（加、删、点格子换成别的、长按拖动排序；改完立刻保存） */
export function viewQuick() {
  state.quickEdit = true;
  return `<nav class="crumb" aria-label="${t("当前位置")}"><a href="${href("today")}">‹ ${t("今日")}</a><span class="sep">/</span><b>${t("快捷操作")}</b></nav>
    <section class="section"><div class="section-head"><h2>${t("编辑快捷操作")}</h2><p>${t("今日页的快捷操作卡里显示这些；点格子换成别的，长按拖动排序，× 移除")}</p></div>${quickEditor()}</section>`;
}
function quickEditor() {
  const mine = quickList().map((id) => PRESETS().find((p) => p[0] === id)).filter(Boolean);   // 没权限的（已存的也一样）在这里就掉了：不画
  const editing = !!state.quickEdit;
  const tileBody = ([, ic, nm]) => `<span class="qtile-ico" aria-hidden="true">${ic}</span><span>${nm}</span>`;
  const tileHtml = ([id, ic, nm]) => `<div class="qwrap" data-qid="${esc(id)}">${editing
      ? `<button type="button" class="qtile" data-action="quick-swap" data-id="${esc(id)}" aria-label="${esc(t("把「{name}」改成别的快捷操作", { name: nm }))}">${tileBody([id, ic, nm])}</button>`
      : id.startsWith("action:")
        ? `<button type="button" class="qtile" data-action="quick-run" data-id="${esc(id)}">${tileBody([id, ic, nm])}</button>`
        : `<a class="qtile" href="${esc(quickHref(id))}">${tileBody([id, ic, nm])}</a>`}
    ${editing ? `<button type="button" class="qdel" data-action="quick-del" data-id="${esc(id)}" aria-label="${esc(t("移除快捷操作：{name}", { name: nm }))}">×</button>` : ""}</div>`;
  const taken = new Set(mine.map((x) => x[0]));
  const choices = PRESETS().filter(([id]) => !taken.has(id));
  const swapId = editing ? state.quickSwap : null, swapping = swapId && mine.find((x) => x[0] === swapId);
  const pickChoices = swapping ? [swapping, ...choices] : choices;   // 改成别的：当前这个也在选项里（选回它 = 不变）
  const addPanel = editing && (state.quickAdd || swapping) ? `<div class="panel quick-add"><label>${swapping ? t("把「{name}」改成", { name: swapping[2] }) : t("添加到快捷操作")}<select id="quickSel">${pickChoices.map(([id, ic, nm]) => `<option value="${esc(id)}" ${swapping && id === swapId ? "selected" : ""}>${ic} ${esc(nm)}</option>`).join("")}</select></label>
      <div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="${swapping ? "quick-swap-do" : "quick-add"}" ${pickChoices.length ? "" : "disabled"} ${swapping ? `data-id="${esc(swapId)}"` : ""}>${swapping ? t("改成这个") : t("添加")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="quick-open">${t("取消")}</button></div></div>` : "";
  const quick = mine.map(tileHtml).join("")
    + (editing && choices.length ? `<div class="qwrap"><button type="button" class="qtile qtile-add" data-action="quick-open" aria-expanded="${state.quickAdd ? "true" : "false"}"><span class="qtile-ico" aria-hidden="true">＋</span><span>${t("添加")}</span></button></div>` : "");
  // 编辑按钮放在内容里（summary 里不能放按钮）
  const bar = `<div class="tquick-bar"><span></span><div class="head-acts">
      <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="quick-reset">${t("恢复默认")}</button>
      <a class="ui-btn" data-size="sm" data-tone="primary" href="${href("today")}">${t("完成")}</a></div></div>`;
  return `${bar}<div class="quick-grid ${editing ? "is-editing" : ""}">${quick || `<p class="muted">${t("还没有快捷操作，点“添加”。")}</p>`}</div>${addPanel}`;
}

/* ── 每位用户自己的快捷操作：地址（或 action:xxx）的有序列表 ──
 * 云端存在登录账号的 user_metadata.quick，换设备也在，家人之间互不影响；演示模式存本机 */
const QUICK_KEY = "hmh-quick";
/** 默认的一份（按角色）：有财务权限 = 录入购物、记花费、采购、添加账单、记收入、财务概览；没有 = 录入购物、记花费、采购、储藏、设备保养、季节任务。
 *  模块关掉的、没权限的自动跳过，用后面的补足 6 个 */
export const DEFAULT_QUICK = () => {
  const want = financeOk()
    ? [href("pantry", "scan"), href("shopping", "add"), SPEND_ADD(), href("shopping"), href("shops", "list"), href("bill", "new"), INCOME_ADD(), href("bills", "overview"), href("pantry", "overview"), href("house", "assets")]
    : [href("pantry", "scan"), href("shopping", "add"), SPEND_ADD(), href("shopping"), href("shops", "list"), href("pantry", "overview"), href("house", "assets"), href("house", "tasks"), href("pantry", "inventory"), href("pantry", "meals")];
  const ok = new Set(PRESETS().map((p) => p[0]));
  return want.filter((id) => ok.has(id)).slice(0, 8);
};
const SPEND_ADD = () => `${href("bills", "spend")}?tab=records&add=1`;                // 花费页直接展开「记一笔」表单（main.js 的 onRoute）
const INCOME_ADD = () => `${href("bills", "income")}?tab=records&add=1`;   // 收入明细直接展开「记一笔收入」（main.js 的 onRoute）
/** 改过地址的旧快捷操作：读出来时换成新的，已存的列表不会掉格子 */
const LEGACY = () => ({ [`${href("bills", "spend")}?tab=records`]: SPEND_ADD(), ...(state.billsEnabled ? { [href("me", "stats")]: href("bills", "spend") } : {}) });
export function quickList() {
  let list = null;
  if (Store.mode === "cloud") list = state.user?.user_metadata?.quick;
  else { try { list = JSON.parse(localStorage.getItem(QUICK_KEY) || "null"); } catch { list = null; } }
  if (!Array.isArray(list)) return DEFAULT_QUICK();
  const map = LEGACY();
  let out = [...new Set(list.map((id) => map[id] || id))];
  // 2026-11-14 新加的入口（加入购物车、常去的商店）：已经自己排过快捷操作的人，也各补一次（排在最前面）；编辑保存后记下版本，删掉的不会再补回来
  if (quickVer() < QUICK_VER) { const add = [href("shopping", "add"), href("shops", "list")].filter((id) => !out.includes(id) && quickOk(id)); out = [...add, ...out]; }
  return out;   // 旧的“看花费统计”（我的 → 统计）在财务开着时改指向 财务 → 花费，旧的「补记一笔花费」改成直接打开表单；并去掉重复
}
export async function saveQuick(list) {
  if (Store.mode === "cloud") {
    const { data, error } = await Store.sb.auth.updateUser({ data: { quick: list, quick_v: QUICK_VER } });
    if (error) throw new Error(error.message);
    state.user = data.user;
  } else { try { localStorage.setItem(QUICK_KEY, JSON.stringify(list)); localStorage.setItem(`${QUICK_KEY}-v`, String(QUICK_VER)); } catch { /* 忽略 */ } }
}
/** 快捷操作存的是第几版的入口清单（新加入口时 +1，让大家各补一次） */
const QUICK_VER = 2;
function quickVer() {
  if (Store.mode === "cloud") return +(state.user?.user_metadata?.quick_v || 1);
  try { return +(localStorage.getItem(`${QUICK_KEY}-v`) || 1); } catch { return 1; }
}
/** 快捷操作的实际地址：财务的页面带 ?prop=all（每次回到全部房产；已经带参数的用 & 接） */
export const quickHref = (id) => (id.startsWith("#/bills") ? `${id}${id.includes("?") ? "&" : "?"}prop=all` : id);
/** 可放进快捷操作的页面与动作：[标识, 图标, 名称]。名称跟着新的信息架构：「账单」那一栏现在叫「财务」 */
export const PRESETS = () => {
  const B = state.billsEnabled, H = state.houseEnabled, G = state.gearEnabled;
  return [
    // 常用动作
    [href("pantry", "scan"), "🧾", t("录入购物")], B ? [SPEND_ADD(), "✍️", t("记一笔花费")] : null, [href("shopping"), "🛒", t("购物车")],
    [href("shopping", "add"), "📝", t("加入购物车")], [`${href("shopping", "add")}?mode=photo`, "📷", t("拍照加入购物车")], [href("shops", "list"), "🏪", t("常去的商店")],
    B ? [href("bill", "new"), "➕", t("添加账单")] : null, B ? [INCOME_ADD(), "💵", t("记一笔收入")] : null, B ? [href("otbill", "new"), "🏥", t("记一张一次性账单")] : null,
    // 储藏
    [href("pantry", "overview"), "🗄️", t("储藏概览")], [href("pantry", "inventory"), "📦", t("库存")], [href("pantry", "meals"), "🍳", t("今天吃什么")], [`${href("item", "new")}?space=pantry`, "➕", t("添加储藏物品")],
    G ? [href("pantry", "gear"), "🧳", t("家居耐用品")] : null, G ? [`${href("item", "new")}?space=gear`, "🧳", t("添加家居耐用品")] : null,
    // 房屋（日常运营）
    H ? [href("house"), "🏠", t("房屋")] : null, H ? [href("house", "assets"), "⚙️", t("设备保养")] : null, H ? [href("asset", "new"), "🛠️", t("添加设备")] : null, H ? [href("house", "tasks"), "📅", t("季节任务")] : null,
    H ? [href("house", "deal"), "📝", t("交易")] : null, H ? [href("house"), "🚗", t("车辆")] : null, H ? [href("house", "profile"), "📋", t("房屋资料")] : null,
    H ? [`${href("pantry", "inventory")}?space=house`, "🧰", t("汽车房屋消耗品")] : null, H ? [`${href("item", "new")}?space=house`, "➕", t("添加汽车房屋消耗品")] : null,
    // 财务（收支 · 账户与资产 · 借贷 · 预算与计划 · 分析）；没有财务权限的那几页由 quickOk 去掉
    B ? [href("bills"), "💰", t("财务")] : null, B ? [href("bills", "overview"), "📊", t("财务概览")] : null,
    B ? [href("bills", "spend"), "📊", t("花费")] : null, B ? [href("bills", "income"), "💵", t("收入")] : null, B ? [allBillsHref({ type: "recurring" }), "🔁", t("周期性账单")] : null, B ? [allBillsHref({ type: "onetime" }), "🏥", t("一次性账单")] : null,
    B ? [href("bills", "all"), "📋", t("账单明细")] : null, B ? [href("bills", "template"), "🧾", t("按模板建账单")] : null, B ? [href("bills", "statements"), "🏦", t("对账单")] : null,
    B ? [href("bills", "cards"), "💳", t("用卡：该刷哪张")] : null, B ? [`${href("bills", "cards")}?card=new`, "💳", t("添加信用卡")] : null, B ? [href("bills", "assets"), "🏛️", t("资产")] : null,
    B ? [href("bills", "debts"), "🏦", t("借贷")] : null, B ? [href("bills", "budget"), "💰", t("预算")] : null, B ? [href("bills", "networth"), "📈", t("净资产")] : null,
    // 其他
    [href("alerts"), "🔔", t("注意事项")], [href("ai"), "🤖", t("咩咩咩")], !B ? [href("me", "stats"), "📊", t("花费统计")] : null, [href("me", "settings"), "⚙️", t("设置")],
    ["action:print", "🖨️", t("打印")],
  ].filter(Boolean).filter(([id]) => quickOk(id));   // 没有财务权限：对账单 / 收入 / 预算 / 资产 / 借贷 / 净资产 / 添加信用卡不出现，也加不进来（已存的照样不显示）
};


