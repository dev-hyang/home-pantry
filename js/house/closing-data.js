/* Closing statement 明细的读取（打开用到它的页面才读）和从 state 取这套房的行。交易页（deal-closing.js）和税务 ⑥（tax-sales.js）共用，不引用页面模块。 */
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { render } from "../app/render.js";
import { sellCostRows, summarize } from "./closing-lib.js";

/** 界面状态（不入库）：add = 正在加一项的那一栏（"seller" / "buyer"）；open = 各个折叠区展开了没有（重画不会收起）；ai = AI 读到的、等核对的结果 { id, data } */
export const closingUi = { add: false, editHead: false, open: { head: false, seller: false, buyer: false, faq: false }, ai: null };
/** 这笔交易的明细 / 表头 */
export const closingOf = (deal) => ({ items: state.dealClosing.items.filter((x) => x.deal_id === deal.id), head: state.dealClosing.heads.find((h) => h.deal_id === deal.id) || {} });
/** 还没读过就读一次，读完重画（没有财务权限时行级安全返回空，不报错） */
export function ensureClosing() {
  const c = state.dealClosing; if (c.loaded || c.loading) return;
  c.loading = true;
  Store.listDealClosing().then((r) => Object.assign(c, r, { loaded: true, loading: false })).catch((e) => { console.warn("[closing]", e.message); Object.assign(c, { loaded: true, loading: false, off: false }); }).then(() => render(false));
}
export async function reloadClosing() { Object.assign(state.dealClosing, await Store.listDealClosing(), { loaded: true, loading: false }); render(false); }

/** 这套房的卖出交易（没取消的） */
const sellDeals = (pid) => (state.deals || []).filter((d) => d.property_id === pid && d.kind === "sell" && d.outcome !== "cancelled");
/** 税务 ⑥ 要带入的行：这套房卖出交易里「卖出费用」和「卖方 credit」两类（带 closing: true，页面上只读） */
export const closingSellRows = (pid) => sellDeals(pid).flatMap((d) => sellCostRows(closingOf(d).items).map((r) => ({ ...r, closing: true })));
/** 按 Closing statement 算出的到手现金（没填成交价 / 没有明细 = null） */
export function closingCash(pid) {
  const d = sellDeals(pid).find((x) => closingOf(x).items.some((i) => i.side === "seller")); if (!d) return null;
  return summarize(closingOf(d).items, { price: d.price }).computedDue;
}
