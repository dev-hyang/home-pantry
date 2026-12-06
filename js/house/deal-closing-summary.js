/* Closing statement 页最上面两块：① 成交与对账汇总（右上角 ⋯ 菜单：税务、收入、资产、借贷、退出向导）② 单据类型和单据上印的合计（默认只读显示，右上角「编辑」进入编辑模式才有取消 / 保存）。
 * 对账的计算在 closing-lib.js；事件在 deal-closing-actions.js。 */
import { numAttrs } from "../core/ui-num.js";
import { esc, money, num } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { moreMenu } from "../core/more-menu.js";
import { closingUi } from "./closing-data.js";
import { typeField } from "./deal-closing-help.js";
import { dealHref } from "./deal-tasks.js";
import { incomeLinkOf, incomeViewHref } from "./deal-income-link.js";
import { BUCKETS, CALC_BUCKETS, FORM_TYPES, diffKeys, reconcileState } from "./closing-lib.js";

const NA = `<span class="muted">—</span>`;
const row = (k, v) => `<div data-variant="detail" class="ui-row dt-row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
const m = (n) => `<span data-money>${money(n)}</span>`;
const r2 = (n) => Math.round(n * 100) / 100;
export const moneyField = (head, k, label) => `<label>${t(label)}<input name="${k}" ${numAttrs("money")} value="${esc(head[k] ?? "")}" placeholder="0.00"></label>`;

const diffBadge = (d) => (d == null ? "" : d === 0 ? ` <span class="ui-badge b-ok">${t("对上")}</span>` : ` <span class="ui-badge b-soon">${t("差 {a}", { a: money(Math.abs(d)) })}</span>`);
const DIFF_NAME = { due: "到手现金", debits: "借方合计", credits: "贷方合计" };
/** 对账结论：哪几项不一致说清楚；只有借方不一致时，直接指出最常见的原因（借方合计填成了最下面的 TOTALS） */
function diffNote(rc) {
  const ok = reconcileState(rc), keys = diffKeys(rc);
  if (ok === true) return t("✓ 填了的单据合计都对上了。");
  if (ok == null) return t("在下面填单据上印的合计（可选），就能核对有没有录漏。");
  if (keys.length === 1 && keys[0] === "debits") return t("到手现金和贷方都对上了，只有借方合计不一致：多半是「卖方借方合计」填成了最下面的 TOTALS 行（已经加上 Balance Due）或填错了，请改成 Subtotals 那一行（Balance Due 之前）。");
  return t("和单据上的数有差额（{x}）：多半是少录了一行、金额录错，或借 / 贷方向选反；也可能是单据上的合计填错了（借方 / 贷方合计要填 Subtotals 那一行，不是最下面的 TOTALS）。", { x: keys.map((k) => t(DIFF_NAME[k])).join("、") });
}
/** 右上角 ⋯：和这笔卖房有关的别处——税务成本基础、收入账本（到手现金）、资产概览、借贷（有房贷 payoff 时）、退出向导（交易还没完成时） */
function menu(deal, items) {
  const payoff = items.some((x) => x.side === "seller" && x.bucket === "payoff_loan"), L = incomeLinkOf(deal);
  return moreMenu([
    { label: t("税务 → 买卖与成本基础（这套房）"), href: `${href("bills", "tax")}?tab=sales&a=${encodeURIComponent(deal.property_id)}`, first: true },
    L.st === "linked" ? { label: t("已记入收入 · 查看"), href: incomeViewHref(L.rec.id) } : { label: t("把到手现金记到收入账本（卖房所得）"), action: "closing-income", data: { deal: deal.id } },
    { label: t("资产概览（这套房的卖出价）"), href: href("bills", "assets") },
    payoff ? { label: t("借贷（结清这笔房贷）"), href: href("bills", "debts") } : null,
    !deal.outcome ? { label: t("退出向导（完成交割）"), href: dealHref(deal, "closeout") } : null,
  ]);
}

/** 汇总卡：合同成交价、录入的借方 / 贷方、按明细算出的到手现金，各项和单据上的数对账，按去向小计 */
export function summary(deal, head, sum, rc, items) {
  const P = deal.price != null && deal.price !== "" ? num(deal.price) : null, ok = reconcileState(rc);
  const buckets = BUCKETS.filter(([k]) => sum.byBucket[k]).map(([k, n]) => row(`${t(n)}${CALC_BUCKETS.has(k) ? " → ⑥" : ""}`, m(sum.byBucket[k]))).join("");
  const printed = (k, v) => (v != null ? ` <span class="muted">${t("单据 {a}", { a: money(v) })}</span>` : "");
  return `<section class="panel closing-sum"><div class="closing-sum-head"><b>${t("成交与对账")}</b>${menu(deal, items)}</div><dl class="dt-list">
    ${row(t("合同成交价"), `${P != null ? m(P) : NA} <a class="muted" href="${dealHref(deal, "info")}">${t("在交易信息里改")}</a>`)}
    ${row(t("录入的卖方借方合计"), `${m(sum.debits)}${printed("d", head.seller_debits)}${diffBadge(rc.debits)}`)}
    ${sum.credits ? row(t("录入的卖方贷方（不含成交价）"), m(sum.credits)) : ""}
    ${head.seller_credits != null && P != null ? row(t("卖方贷方合计（含成交价）"), `${m(r2(P + sum.credits))}${printed("c", head.seller_credits)}${diffBadge(rc.credits)}`) : ""}
    ${row(t("按明细算出的到手现金"), sum.computedDue != null ? m(sum.computedDue) : NA)}
    ${head.cash_to_seller != null ? row(t("单据上的到手现金"), `${m(head.cash_to_seller)}${diffBadge(rc.due)}`) : ""}</dl>
    ${buckets ? `<h4 class="closing-h">${t("按去向")}</h4><dl class="dt-list">${buckets}</dl>` : ""}
    <p class="${ok === false ? "form-error" : "muted"}" role="status">${diffNote(rc)}</p></section>`;
}

/** 单据类型和单据上印的合计：默认只读显示 + 右上角「编辑」；编辑模式才有取消 / 保存（对方栏的合计在对方那一栏的区块里） */
export function headPanel(deal, head) {
  const top = (btn) => `<div class="closing-sum-head"><b>${t("单据类型和单据上印的合计（用来对账）")}</b>${btn}</div>`;
  if (!closingUi.editHead) {
    const type = FORM_TYPES.find((x) => x[0] === head.form_type), val = (k) => (head[k] != null ? m(num(head[k])) : NA);
    const empty = !head.form_type && ["seller_debits", "seller_credits", "cash_to_seller"].every((k) => head[k] == null);
    return `<section class="panel closing-head">${top(`<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-closing-edit-head>✎ ${t("编辑")}</button>`)}
      ${empty ? `<p class="muted">${t("还没填。点右上角「编辑」，填单据类型和单据上印的合计，用来对账。")}</p>`
        : `<dl class="dt-list">${row(t("单据类型"), type ? esc(t(type[1])) : NA)}${row(t("卖方借方合计 Seller Debits"), val("seller_debits"))}${row(t("卖方贷方合计（含成交价）Seller Credits"), val("seller_credits"))}${row(t("到手现金 Balance Due TO Seller"), val("cash_to_seller"))}</dl>`}</section>`;
  }
  return `<section class="panel closing-head is-editing">${top("")}
    <form data-closing-head="${esc(deal.id)}" novalidate><div class="form-grid">
      ${typeField(head.form_type || "alta")}
      ${moneyField(head, "seller_debits", "卖方借方合计 Seller Debits")}${moneyField(head, "seller_credits", "卖方贷方合计（含成交价）Seller Credits")}${moneyField(head, "cash_to_seller", "到手现金 Balance Due TO Seller")}
    </div>
    <p class="hint">${t("借方 / 贷方合计填单据上 Subtotals 那一行（在 Balance Due 之前），不要填最下面的 TOTALS（它已经加上了 Balance Due）。")}</p>
    <div class="ui-acts"><button type="button" class="ui-btn" data-tone="ghost" data-closing-edit-cancel>${t("取消")}</button><button class="ui-btn" data-tone="primary" type="submit">${t("保存")}</button></div></form></section>`;
}
