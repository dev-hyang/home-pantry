/* 卖房到手现金 ↔ 收入账本 的联动：
 *  · 这笔卖出交易已经记到收入了吗？—— 收入记录的 deal_id = 这笔交易（迁移 129）；没执行迁移 / 以前记的没有 deal_id 时，
 *    退回按「类型 = 卖房所得 + 同一套房 + 到账日在交割日前后 90 天内」去猜；
 *  · 交易页「卖出」卡片里的提示条：没记 →「到手现金 $X 还没记到收入账本 [记到收入]」，记了 →「✓ 已记入收入 · 查看」；
 *  · 点「记到收入」（或 Closing statement 页 ⋯ 菜单里同名项）：已经记过就直接打开那一笔，不会再记一笔；没记过就打开预填好的「记一笔」表单（带 deal_id），核对后自己保存。 */
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { esc, money, num, toast, todayISO } from "../core/util.js";
import { href } from "../core/router.js";
import { render } from "../app/render.js";
import { financeOk } from "../core/finance-access.js";
import { closingOf, ensureClosing } from "./closing-data.js";
import { summarize } from "./closing-lib.js";

const DAY = 864e5;
const near = (a, b) => !b || Math.abs((new Date(a) - new Date(b)) / DAY) <= 90;
/** 这条收入记录在收入明细里的详情页地址 */
export const incomeViewHref = (id) => `${href("bills", "income")}?tab=records&view=${encodeURIComponent(id)}`;

/** 到手现金：单据上印的；没填就用按明细算出的（都没有 = null） */
export function cashOf(deal) {
  const { items, head } = closingOf(deal), v = head.cash_to_seller ?? summarize(items, { price: deal.price }).computedDue;
  return v == null ? null : num(v);
}

let tried = false;
/** 收入还没读过就读一次，读完重画（只试一次，读不出来也不再重试） */
function ensureIncome() {
  if (tried || state.inc?.loaded) return; tried = true;
  import("../income/logic.js").then((L) => L.loadIncome()).catch(() => {}).then(() => render(false));
}

/** 这笔交易记到收入了没有：{ st: "na" 不适用 / 没权限 | "loading" | "none" 还没记 | "linked" 已记, rec?, cash? } */
export function incomeLinkOf(deal) {
  if (deal.kind !== "sell" || deal.outcome !== "closed" || !financeOk()) return { st: "na" };
  ensureClosing();
  if (!state.dealClosing?.loaded) return { st: "loading" };
  if (!state.inc?.loaded) { ensureIncome(); return { st: "loading" }; }
  if (!state.inc.ok) return { st: "na" };
  const rows = state.inc.rec, rec = rows.find((r) => r.deal_id === deal.id)
    || rows.find((r) => !r.deal_id && r.kind === "property_sale" && r.property_id === deal.property_id && near(r.received_on, deal.closing_on));
  return rec ? { st: "linked", rec } : { st: "none", cash: cashOf(deal) };
}

/** 交易页「卖出」卡片里的提示条（没有可提示的就返回空） */
export function incomeNote(deal) {
  const L = incomeLinkOf(deal);
  if (L.st === "linked") return `<p class="deal-inc ok" role="status">✓ ${esc(t("已记入收入"))} · <b data-money>${money(L.rec.amount)}</b> · <a href="${esc(incomeViewHref(L.rec.id))}">${esc(t("查看"))}</a></p>`;
  if (L.st === "none" && L.cash > 0) return `<div class="deal-inc warn" role="status"><span>${esc(t("到手现金 {a} 还没记到收入账本。", { a: money(L.cash) }))}</span>
    <button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-deal-income="${esc(deal.id)}">${esc(t("记到收入"))}</button></div>`;
  return "";
}

/** 记到收入账本：已经记过 → 打开那一笔；没记过 → 打开预填的「记一笔」表单（日期 = 交割日、金额 = 到手现金、类型 = 卖房所得、关联房产和交易、付款方 = 产权公司），核对后自己保存 */
export async function recordDealIncome(dealId) {
  const deal = (state.deals || []).find((d) => d.id === dealId); if (!deal) return;
  const L = incomeLinkOf(deal);
  if (L.st === "linked") { toast(t("这笔已经记到收入了，已为你打开。")); location.hash = incomeViewHref(L.rec.id); return; }
  const cash = cashOf(deal), today = todayISO();
  const [{ inc }, { incFormHref }] = await Promise.all([import("../income/logic.js"), import("../income/shared.js")]);
  const I = inc(); I.scanOpen = false;
  I.form = { rec: { received_on: deal.closing_on && deal.closing_on <= today ? deal.closing_on : today, amount: cash > 0 ? cash : undefined, kind: "property_sale", property_id: deal.property_id, deal_id: deal.id,
    source_name: deal.title_company || undefined, notes: t("卖房到手现金（Closing statement）") } };
  location.hash = incFormHref("new");
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-deal-income]"); if (b) { e.preventDefault(); recordDealIncome(b.dataset.dealIncome); } });
}
