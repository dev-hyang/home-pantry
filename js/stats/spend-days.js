/* 花费明细的「日期」筛选（和上面按月的「时间范围」叠加，取交集）：不限 / 近 7 天 / 近 30 天 / 自选起止日期。
 * 状态记在 spendFilter 的三个字段：dpre = all | 7 | 30 | c，dfrom / dto = 自选的起止日（YYYY-MM-DD，含两端，只填一个也行）。
 * 概览卡片带 ?dfrom=&dto= 进来（「最高的一天」「最近 7 天」）就是 dpre = c。数据库的 from / to 是真筛选（spend_page / spend_stats），按本地日期的 0 点换算。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { rangeWindow } from "../core/time-range.js";

const pad = (n) => String(n).padStart(2, "0");
export const dayISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const OK = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
export const DAYS_DEFAULT = { dpre: "all", dfrom: "", dto: "" };
/** 当前日期筛选 → { from: Date（含）, to: Date（不含） }；没有筛选返回 null */
export function dayWindow(f, now = new Date()) {
  const pre = f.dpre || "all", today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (pre === "t" || pre === "7" || pre === "30") return { from: new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((pre === "t" ? 1 : +pre) - 1)), to: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1) };
  if (pre !== "c") return null;
  let a = OK(f.dfrom) ? f.dfrom : "", b = OK(f.dto) ? f.dto : "";
  if (!a && !b) return null;
  if (a && b && a > b) [a, b] = [b, a];
  const next = (iso) => { const d = startOf(iso); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); };
  return { from: a ? startOf(a) : null, to: b ? next(b) : null };
}
/** 数据库的 from / to（ISO 时间）合并进已有的范围（月份 / 年份带来的），取交集 */
export function mergeSpan(span, win) {
  if (!win) return span;
  const out = { ...span }, f = win.from?.toISOString(), e = win.to?.toISOString();
  if (f && (!out.from || f > out.from)) out.from = f;
  if (e && (!out.to || e < out.to)) out.to = e;
  return out;
}
/** 标签文字：「11-23」「11-21 → 11-27」「近 7 天」 */
export function dayLabel(f, now = new Date()) {
  const w = dayWindow(f, now); if (!w) return "";
  if (f.dpre === "t") return t("今日");
  if (f.dpre === "7" || f.dpre === "30") return t("近 {d} 天", { d: f.dpre });
  const a = w.from ? dayISO(w.from) : "", b = w.to ? dayISO(new Date(w.to.getFullYear(), w.to.getMonth(), w.to.getDate() - 1)) : "";
  return a && b ? (a === b ? a : `${a} → ${b}`) : a ? t("{d} 起", { d: a }) : t("到 {d}", { d: b });
}
/* 「时间」下拉 = 按月的时间范围（js/core/time-range.js）+ 按天的几项合成一个：选项值 "d:7" / "d:30" / "d:c" 是按天的，其余是原来的月份范围。
 * 两种互斥（选一边就清掉另一边）；底层仍是 range 和 dpre / dfrom / dto 两组字段、网址参数和数据库参数都不变，
 * 只有概览钻取同时带了月份和日期时才会两边都有值，这时下拉显示日期，月份留在「当前筛选」标签里。 */
export const DAY_PREFIX = "d:";
export const dayMode = (f) => (f.dpre || "all") !== "all";
/** 下拉当前该选中的值：按天模式 → d:7 等；否则是月份范围 */
export const timeValue = (f) => (dayMode(f) ? `${DAY_PREFIX}${f.dpre}` : f.range || "all");
/** 列表页「时间」下拉保留的月份值：全部历史 / 本月 / 上月 / 近 3 个月 / 今年；其余（近 6、12 个月、往年、近 3、5 年、按月自定义）一律换成自选日期 */
export const listRanges = () => ["all", "m", "pm", "3", `y:${new Date().getFullYear()}`];
/** 筛选里的月份范围不在上面这几项里（钻取链接 / 旧书签带来的）→ 换成自选日期（起止日 = 那段范围的首日和末日）；已经是按天模式的不动 */
export function listRangeToDays(f) {
  if (dayMode(f) || listRanges().includes(f.range || "all")) return f;
  const w = rangeWindow(f.range);
  return Object.assign(f, { range: "all", dpre: "c", dfrom: w.from, dto: w.to });
}
/** 「时间」下拉的选项：全部历史、自选日期、按天的几项，再是按月的几项；当前值带 selected */
export function timeOptionsHtml(f) {
  const cur = timeValue(f), o = (v, l) => `<option value="${v}" ${cur === v ? "selected" : ""}>${esc(t(l))}</option>`;
  return [o("all", "全部历史"), o(`${DAY_PREFIX}c`, "自选日期…"), o(`${DAY_PREFIX}t`, "今日"), o(`${DAY_PREFIX}7`, "近 7 天"), o(`${DAY_PREFIX}30`, "近 30 天"),
    o("m", "本月"), o("pm", "上月"), o("3", "近 3 个月"), o(listRanges()[4], "今年")].join("");
}
/** 点「今年 / 去年」→ 起止日填成那一整年 */
export const yearDays = (f, y) => Object.assign(f, { range: "all", dpre: "c", dfrom: `${y}-01-01`, dto: `${y}-12-31`, months: null, dmax: null, year: "all", mon: "all" });
/** 选了下拉里的某一项 → 改筛选字段（互斥）。返回 true = 选的是按天的 */
export function applyTimeChoice(f, value) {
  const day = String(value).startsWith(DAY_PREFIX);
  if (day) { const pre = value.slice(DAY_PREFIX.length); Object.assign(f, { dpre: pre, range: "all", months: null, dmax: null, year: "all", mon: "all" }); if (pre !== "c") Object.assign(f, { dfrom: "", dto: "" }); }
  else Object.assign(f, { range: value, dpre: "all", dfrom: "", dto: "", months: null, dmax: null, year: "all", mon: "all" });
  return day;
}
/** 选了「自选日期…」才有：两个日期框 + 「今年 / 去年」快捷（标签样式同「自定义」起止月）。
 *  花费明细用默认的属性；收入明细 / 对账单传自己的 dAttr（日期框的 data 属性名）和 yAttr（快捷按钮上的 data 属性，点了按钮的处理在各自的 events） */
export function daysControlsHtml(f, { dAttr = "data-spend-d", yAttr = 'data-action="spend-day-year"' } = {}) {
  if ((f.dpre || "all") !== "c") return "";
  const inp = (which, v) => `<label class="tb-field"><span>${esc(which === "from" ? t("从") : t("到"))}</span><input type="date" ${dAttr}="${which}" value="${esc(v || "")}" aria-label="${esc(which === "from" ? t("从哪天") : t("到哪天"))}"></label>`;
  const y = new Date().getFullYear(), q = (yy, l) => `<button type="button" class="ui-btn" data-size="sm" data-tone="soft" ${yAttr} data-y="${yy}">${esc(t(l))}</button>`;
  return `<div class="tb-dates">${inp("from", f.dfrom)}${inp("to", f.dto)}<div class="tb-quick">${q(y, "今年")}${q(y - 1, "去年")}</div></div>`;   // 两个日期框并成一块：手机上 shared/compact-filters 只收下拉，toolbar-eye.js 的 merge 把这一块也挪进筛选面板
}
/** 「当前筛选」标签行里这个时间下拉显示的文字（选了日期才有）；时间下拉的 data-chip 属性用它，改日期时也要同步（syncChip） */
export const chipLabel = (f) => (dayWindow(f) ? `${t("日期")}：${dayLabel(f)}` : "");
export const syncChip = (sel, f) => { if (!sel) return; const c = chipLabel(f); if (c) sel.dataset.chip = c; else delete sel.dataset.chip; };
/** 列表页要查的日期段（含两端的 YYYY-MM-DD）：按天模式 → 那几天；否则按月份范围。不限 = { from: "", to: "" }；
 *  all: true（对账单）：不限时 / 只填了一头时，从最早有记录的年份 first 起、到今天止，补成完整的一段 */
export function listWindowISO(o, { first = new Date().getFullYear(), all = false, now = new Date() } = {}) {
  const w = dayWindow(o, now), r = o.range || "all";
  if (w) {
    const a = w.from ? dayISO(w.from) : "", b = w.to ? dayISO(new Date(w.to.getFullYear(), w.to.getMonth(), w.to.getDate() - 1)) : "";
    return all ? { from: a || `${first}-01-01`, to: b || dayISO(now) } : { from: a, to: b };
  }
  if (r === "all") return all ? { from: `${first}-01-01`, to: dayISO(now) } : { from: "", to: "" };
  const m = rangeWindow(r, { first }); return { from: m.from, to: m.to };
}
