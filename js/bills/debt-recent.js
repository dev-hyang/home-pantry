/* 贷款详情概览页的「最近还款」：最近 3 笔（月供 + 额外还本），一行一笔，点进这一期详情 / 额外还本页；底下一行「全部 n 期」进每期还款拆分。
 * 数据只读已存的借贷流水（enrichDebt 的 e.txns），不另外读缴费表。样式沿用目录（dd-catalog / dd-cat-row）。 */
import { isInitEscrow } from "../core/debt-rules.js";
import { esc, fmtDate } from "../core/util.js";
import { debtHref } from "./debt-logic.js";
import { mny } from "./debt-common.js";
import { t } from "../core/i18n.js";

const SHOW = 3;
const isMonthly = (x) => !!x.bill_payment_id && !isInitEscrow(x);
const isExtra = (x) => !x.bill_payment_id && x.type === "principal_repayment";

function rowHtml(e, x) {
  const c = e.currency, monthly = isMonthly(x);
  const to = monthly ? debtHref(e.id, `&pay=${encodeURIComponent(x.bill_payment_id)}`) : debtHref(e.id, "&view=extra");
  // 每一项不在中间断行（手机上按项折行，不会把金额拆到两行）
  const parts = monthly
    ? [t("本金 {a}", { a: mny(x.principal_amount, c) }), t("利息 {a}", { a: mny(x.interest_amount, c) }), x.escrow_amount ? `Escrow ${mny(x.escrow_amount, c)}` : ""].filter(Boolean).map((s) => `<span>${s}</span>`).join(" · ")
    : `<span>${t("额外还本金")}</span> · <span>${t("从下一期起利息变少")}</span>`;
  return `<li><a class="dd-cat-row dd-recent-row" href="${esc(to)}"><span class="mi" aria-hidden="true">${monthly ? "🧾" : "➕"}</span>
    <span class="dd-cat-t"><b>${esc(fmtDate(x.txn_date))}</b><small class="dd-recent-parts">${parts}</small></span>
    <b class="dd-recent-amt">${mny(monthly ? x.total : x.principal_amount, c)}</b><span class="ui-chev" aria-hidden="true">›</span></a></li>`;
}
/** 概览页的最近还款；一笔都没有返回空串 */
export function recentPaysHtml(e) {
  const list = (e.txns || []).filter((x) => isMonthly(x) || isExtra(x)).sort((a, b) => b.txn_date.localeCompare(a.txn_date) || (isMonthly(a) ? 1 : -1));
  if (!list.length) return "";
  const n = list.filter(isMonthly).length;
  return `<section class="dd-catalog dd-recent" aria-labelledby="dd-recent-h"><div class="section-head dd-sec"><h2 id="dd-recent-h">${t("最近还款")}</h2></div>
    <ul class="ui-list">${list.slice(0, SHOW).map((x) => rowHtml(e, x)).join("")}
    ${n ? `<li><a class="dd-cat-row dd-recent-all" href="${esc(debtHref(e.id, "&view=pays"))}"><span class="dd-cat-t"><b>${t("全部 {n} 期还款拆分", { n })}</b></span><span class="ui-chev" aria-hidden="true">›</span></a></li>` : ""}</ul></section>`;
}
