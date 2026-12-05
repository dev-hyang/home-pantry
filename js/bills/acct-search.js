/* 账户各列表页（信用卡 / 银行 / 投资 / 电子钱包与礼品卡）的搜索：页头右边一个搜索框（带「金额显示」眼睛）。
 * 搜名称、发卡行 / 机构、末四位、持有人备注等所有较短的文字；每个页面各记各的搜索词（这一次打开期间有效）。
 * 账户概览页没有列表，仍只放眼睛。 */
import { state } from "../core/state.js";
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { filterPop } from "../core/filter-pop.js";
import { FD, changed, clearFiltersBtn, onClearFilters } from "../core/clear-filters.js";
import { hooks } from "../income/rollup.js";   // render 钩子：启动时就挂好（lazy-init.js），页面模块加载前后都能用

const page = () => location.hash.split("?")[0];
const qOf = () => String((state.acctQ ||= {})[page()] || "");
const textOf = (c) => Object.values(c || {}).filter((v) => typeof v === "string" && v.length < 120).join(" ").toLowerCase();
/** 账户是否符合当前页的搜索词（没搜索词 = 全部符合） */
export const acctMatches = (c, q = qOf()) => { const s = String(q).trim().toLowerCase(); return !s || textOf(c).includes(s); };
export const acctFiltered = (list) => list.filter((c) => acctMatches(c));
/** 页头右边：搜索框 + 金额显示 */
export function acctFilterUi() {
  const n = changed({ q: qOf() }, FD.acctQ) ? 1 : 0;
  return filterPop(`<div class="fpop-fields"><label class="tb-field tb-q"><span>${t("搜索")}</span><input type="search" data-acct-q value="${esc(qOf())}" placeholder="${esc(t("账户名称、机构、末四位"))}" aria-label="${esc(t("搜索账户"))}" autocomplete="off"></label></div>`,
    { id: "acctq", count: n, clear: clearFiltersBtn("acctQ", n > 0), eye: true });
}
onClearFilters("acctQ", () => { (state.acctQ ||= {})[page()] = ""; hooks.render(false); });
let timer = 0;
document.addEventListener("input", (e) => {
  const inp = e.target.closest?.("input[data-acct-q]"); if (!inp) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    (state.acctQ ||= {})[page()] = inp.value; const at = inp.selectionStart; hooks.render(false);
    const n = document.querySelector("input[data-acct-q]"); if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch { /* 不支持选区：忽略 */ } }
  }, 250);
});
