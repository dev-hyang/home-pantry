/* 花费明细的「日期」筛选（和上面按月的「时间范围」叠加，取交集）：不限 / 近 7 天 / 近 30 天 / 自选起止日期。
 * 状态记在 spendFilter 的三个字段：dpre = all | 7 | 30 | c，dfrom / dto = 自选的起止日（YYYY-MM-DD，含两端，只填一个也行）。
 * 概览卡片带 ?dfrom=&dto= 进来（「最高的一天」「最近 7 天」）就是 dpre = c。数据库的 from / to 是真筛选（spend_page / spend_stats），按本地日期的 0 点换算。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

const pad = (n) => String(n).padStart(2, "0");
export const dayISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const OK = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
export const DAYS_DEFAULT = { dpre: "all", dfrom: "", dto: "" };
/** 当前日期筛选 → { from: Date（含）, to: Date（不含） }；没有筛选返回 null */
export function dayWindow(f, now = new Date()) {
  const pre = f.dpre || "all", today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (pre === "7" || pre === "30") return { from: new Date(today.getFullYear(), today.getMonth(), today.getDate() - (+pre - 1)), to: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1) };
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
/** 插进月份选项里（「上月」后面）的按天选项；传给 rangeOptionsHtml 的 extra */
export function dayOptionsExtra(f) {
  const cur = dayMode(f) ? f.dpre : "", opt = (v, l) => `<option value="${DAY_PREFIX}${v}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`;
  return { all: opt("c", t("自选日期…")), pm: opt("7", t("近 7 天")) + opt("30", t("近 30 天")) };   // 自选日期排第二（全部历史后面），近 7 / 30 天在「上月」后面
}
/** 旧的按月自定义范围（c:YYYY-MM:YYYY-MM，来自旧书签 / 钻取）→ 自选日期：起 = 首月 1 日，止 = 末月最后一天 */
export function customMonthsToDays(f) {
  const m = /^c:(\d{4})-(\d{2}):(\d{4})-(\d{2})$/.exec(String(f.range || ""));
  if (!m) return f;
  const last = new Date(+m[3], +m[4], 0).getDate();
  return Object.assign(f, { range: "all", dpre: "c", dfrom: `${m[1]}-${m[2]}-01`, dto: `${m[3]}-${m[4]}-${String(last).padStart(2, "0")}` });
}
/** 选了下拉里的某一项 → 改筛选字段（互斥）。返回 true = 选的是按天的 */
export function applyTimeChoice(f, value) {
  const day = String(value).startsWith(DAY_PREFIX);
  if (day) { const pre = value.slice(DAY_PREFIX.length); Object.assign(f, { dpre: pre, range: "all", months: null, dmax: null, year: "all", mon: "all" }); if (pre !== "c") Object.assign(f, { dfrom: "", dto: "" }); }
  else Object.assign(f, { range: value, dpre: "all", dfrom: "", dto: "", months: null, dmax: null, year: "all", mon: "all" });
  return day;
}
/** 选了「自选日期…」才有：两个日期框（标签样式同「自定义」起止月） */
export function daysControlsHtml(f) {
  if ((f.dpre || "all") !== "c") return "";
  const inp = (which, v) => `<label class="tb-field"><span>${esc(which === "from" ? t("从") : t("到"))}</span><input type="date" data-spend-d="${which}" value="${esc(v || "")}" aria-label="${esc(which === "from" ? t("从哪天") : t("到哪天"))}"></label>`;
  return `<div class="tb-dates">${inp("from", f.dfrom)}${inp("to", f.dto)}</div>`;   // 两个日期框并成一块：手机上 shared/compact-filters 只收下拉，toolbar-eye.js 的 merge 把这一块也挪进筛选面板
}
