/* 房屋 / 车辆 / 周期性账单页的筛选：搜索框 + 状态（进行中 / 已结束 / 全部，默认进行中）。
 * 「已结束」= 周期性已停用或已结束、一次性已付清或已冲销（和 asset-bill-cards.js 的 isSettled 一致）。
 * 状态按资产键各记各的（这一次打开期间有效）；纯函数在前，方便测试。 */
import { state } from "../core/state.js";
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { filterPop } from "../core/filter-pop.js";
import { FD, changed, clearFiltersBtn, onClearFilters } from "../core/clear-filters.js";
import { filterCards } from "./asset-bill-cards.js";
export { filterCards };

const ST_LIST = [["active", "进行中"], ["inactive", "已结束"], ["all", "全部"]];
const KEY_ATTR = "data-abf";
const stateOf = (key) => ({ ...FD.abf, ...((state.abf ||= {})[key] || {}) });
export const abfOf = (key) => stateOf(key);

const sel = (f) => `<label class="tb-field"><span>${t("状态")}</span><select ${KEY_ATTR}="st" data-nosearch aria-label="${esc(t("状态"))}">${ST_LIST.map(([k, l]) => `<option value="${k}"${k === f.st ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select></label>`;
const search = (f) => `<label class="tb-field tb-q"><span>${t("搜索")}</span><input type="search" ${KEY_ATTR}="q" value="${esc(f.q)}" placeholder="${esc(t("账单名称、服务商、收款方"))}" aria-label="${esc(t("搜索账单"))}" autocomplete="off"></label>`;

/** 页头右边的筛选按钮（带「金额显示」）；key = 资产键 */
export function abfFilterUi(key) {
  const f = stateOf(key), n = ["st", "q"].filter((k) => changed(f, FD.abf, [k])).length;
  return filterPop(`<div class="fpop-fields">${search(f)}${sel(f)}</div>`, { id: "abf", count: n, clear: clearFiltersBtn("abf", n > 0), eye: true });
}

/** 页面加载后调用一次：筛选控件的监听 + 「清除筛选」 */
export function initAssetBills({ render }) {
  const key = () => decodeURIComponent(state.route?.id || "");
  const set = (patch) => { (state.abf ||= {})[key()] = { ...stateOf(key()), ...patch }; render(false); };
  onClearFilters("abf", () => { (state.abf ||= {})[key()] = {}; render(false); });
  const main = document.getElementById("main");
  main.addEventListener("change", (e) => {
    const s = e.target.closest?.(`select[${KEY_ATTR}]`); if (!s) return;
    set({ [s.getAttribute(KEY_ATTR)]: s.value });
    requestAnimationFrame(() => document.querySelector(`[${KEY_ATTR}="${s.getAttribute(KEY_ATTR)}"]`)?.focus());
  });
  let timer = 0;
  main.addEventListener("input", (e) => {
    const inp = e.target.closest?.(`input[${KEY_ATTR}="q"]`); if (!inp) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const at = inp.selectionStart; set({ q: inp.value });
      const n = document.querySelector(`input[${KEY_ATTR}="q"]`); if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch { /* 不支持选区：忽略 */ } }
    }, 250);
  });
}
