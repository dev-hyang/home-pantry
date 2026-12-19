/* 要补货 / 临期：全站一个口径（2026-12-19）。今日页、储藏概览、注意事项、目录上的数字都从这里取，点进去的清单和数字对得上。
 *   要补货 = 日常消耗品 + 汽车房屋消耗品（房屋模块开着时），状态是缺货 / 少货 / 即将告罄，不含设为「不提醒」的；
 *     todo = 还没加进购物车的（今日页「要补货」的数字），inCart = 已经在购物车里的（今日页算在「购物车」那一行，不重复算）。
 *   临期 = 日常消耗品里还有库存、快到期或已过期的。
 *   不提醒 = 设为不提醒、其实缺货 / 少货的：状态照实显示，只是不算进提醒数字（概览卡上单独一个 🔕 n）。 */
import { state } from "./state.js";
import { alertsOf, openShopFor } from "./logic.js";
import { spaceOf } from "./util.js";

export const restockSpaces = () => (state.houseEnabled ? ["pantry", "house"] : ["pantry"]);
const inScope = (sp) => (x) => sp.includes(spaceOf(x.category));

/** 要补货：{ all, todo, inCart }，all 按轻重排好（缺货在前） */
export function restockNeed(spaces = restockSpaces()) {
  const all = alertsOf((state.enriched || []).filter(inScope(spaces)));
  const todo = [], inCart = [];
  for (const x of all) (openShopFor(x.id) ? inCart : todo).push(x);
  return { all, todo, inCart };
}
/** 「缺货 2 · 快用完 3」：按状态数一组物品 */
export const countByStatus = (list) => ({ out: list.filter((x) => x.status === "out").length, low: list.filter((x) => x.status !== "out").length });

/** 临期（只看日常消耗品、还有库存的），快到期的在前 */
export const expiringItems = (list = state.enriched || []) => list.filter((x) => x.exp && x.qty > 0 && spaceOf(x.category) === "pantry").sort((a, b) => a.expDays - b.expDays);

/** 设为不提醒、其实缺货 / 少货的件数 */
export const mutedShortCount = (list) => list.filter((x) => x.muted && x.status !== "ok").length;
