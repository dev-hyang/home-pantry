/* 房屋 → 交易 → Closing statement（?sec=closing）：把成交结算单（ALTA Settlement Statement / Closing Disclosure 的卖方部分）一行一行记下来，
 *  自动分类、对账；卖出费用会带进税务「买卖与成本基础」的 ⑥。只有财务权限能看（金额）。事件在 deal-closing-actions.js。
 *  · 默认只录自己那一栏（卖出交易 = 卖方）；「也录对方那一栏」打开后，对方栏的行只作历史参考，不进任何合计。
 *  · 合同成交价不在这里记，仍在交易信息里（price）。 */
import { numAttrs } from "../core/ui-num.js";
import { esc, fmtDate, money, num } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { pricesOk } from "../core/finance-access.js";
import { closingOf, closingUi, ensureClosing } from "./closing-data.js";
import { closingAiBlock } from "./deal-closing-ai.js";
import { faqPanel, typeField } from "./deal-closing-help.js";
import { dealHref } from "./deal-tasks.js";
import { BUCKETS, BUCKET_NAME, CALC_BUCKETS, SECTIONS, reconcile, reconcileState, summarize } from "./closing-lib.js";

export { closingOf, closingUi, ensureClosing, reloadClosing } from "./closing-data.js";
const NA = `<span class="muted">—</span>`;
const SEC_NAME = Object.fromEntries(SECTIONS);
const sel = (name, opts, v, extra = "") => `<select name="${name}" data-nosearch ${extra}>${opts.map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`;
const row = (k, v) => `<div data-variant="detail" class="ui-row dt-row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
const m = (n) => `<span data-money>${money(n)}</span>`;

/** 交易主页那一行的说明：几条、对账结果 */
export function closingDesc(deal) {
  const c = state.dealClosing; if (!c.loaded) return t("成交结算单的每一行费用，自动分类、对账；卖出费用带进税务");
  const { items, head } = closingOf(deal), own = items.filter((x) => x.side === "seller");
  if (!own.length) return t("还没记。把成交结算单的卖方那一栏一行一行录进来");
  const ok = reconcileState(reconcile(head, summarize(items, { price: deal.price }), deal.price));
  return [t("{n} 条", { n: own.length }), ok === true ? t("✓ 和单据对上了") : ok === false ? t("和单据有差额，去看看") : t("填单据上的合计可以对账")].join(" · ");
}

const diffBadge = (d) => (d == null ? "" : d === 0 ? ` <span class="badge b-ok">${t("对上")}</span>` : ` <span class="badge b-soon">${t("差 {a}", { a: money(Math.abs(d)) })}</span>`);
function summary(deal, head, sum, rc) {
  const ok = reconcileState(rc), P = deal.price != null && deal.price !== "" ? num(deal.price) : null;
  const buckets = BUCKETS.filter(([k]) => sum.byBucket[k]).map(([k, n]) => row(`${t(n)}${CALC_BUCKETS.has(k) ? " → ⑥" : ""}`, m(sum.byBucket[k]))).join("");
  return `<section class="panel closing-sum"><dl class="dt-list">
    ${row(t("合同成交价"), `${P != null ? m(P) : NA} <a class="muted" href="${dealHref(deal, "info")}">${t("在交易信息里改")}</a>`)}
    ${row(t("录入的卖方借方合计"), `${m(sum.debits)}${head.seller_debits != null ? ` <span class="muted">${t("单据 {a}", { a: money(head.seller_debits) })}</span>${diffBadge(rc.debits)}` : ""}`)}
    ${sum.credits ? row(t("录入的卖方贷方（不含成交价）"), m(sum.credits)) : ""}
    ${row(t("按明细算出的到手现金"), sum.computedDue != null ? m(sum.computedDue) : NA)}
    ${head.cash_to_seller != null ? row(t("单据上的到手现金"), `${m(head.cash_to_seller)}${diffBadge(rc.due)}`) : ""}</dl>
    ${buckets ? `<h4 class="closing-h">${t("按去向")}</h4><dl class="dt-list">${buckets}</dl>` : ""}
    <p class="${ok === false ? "form-error" : "muted"}" role="status">${ok === true ? t("✓ 填了的单据合计都对上了。") : ok === false ? t("和单据上的数有差额：多半是少录了一行、金额录错，或借 / 贷方向选反。") : t("在下面填单据上印的合计（可选），就能核对有没有录漏。")}</p></section>`;
}
const moneyField = (head, k, label) => `<label>${t(label)}<input name="${k}" ${numAttrs("money")} value="${esc(head[k] ?? "")}" placeholder="0.00"></label>`;
/** 单据上印的合计（卖方这一栏 + 单据类型）：用来对账；对方栏的合计放在对方那一栏的区块里 */
function headForm(deal, head) {
  const f = (k, label) => moneyField(head, k, label);
  return `<details class="panel closing-head" ${head.form_type || head.cash_to_seller != null ? "" : "open"}><summary><b>${t("单据类型和单据上印的合计（用来对账）")}</b></summary>
    <form data-closing-head="${esc(deal.id)}" novalidate><div class="form-grid">
      ${typeField(head.form_type || "alta")}
      ${f("seller_debits", "卖方借方合计 Seller Debits")}${f("seller_credits", "卖方贷方合计（含成交价）Seller Credits")}${f("cash_to_seller", "到手现金 Balance Due TO Seller")}
    </div>
    <div class="ui-acts"><button class="ui-btn" data-tone="primary" type="submit">${t("保存")}</button></div></form></details>`;
}
function itemRow(x, own) {
  const credit = x.direction === "credit";
  const bk = own ? sel("bucket", BUCKETS.map(([k, n]) => [k, n]), x.bucket || "other", `data-closing-bucket="${esc(x.id)}" aria-label="${esc(t("去向"))}"`) : `<small class="muted">${t(BUCKET_NAME.ref)}</small>`;
  return `<li class="tax-imp closing-item"><span class="tax-imp-d">${x.on_date ? `<small class="muted">${esc(fmtDate(x.on_date))}</small>` : ""}${esc(x.label)}${credit ? ` <small class="badge b-ok">${t("贷方")}</small>` : ""}${bk}</span>
    <b class="tax-imp-a">${credit ? "+ " : ""}${m(num(x.amount))}</b><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-closing-del="${esc(x.id)}" aria-label="${esc(t("删除这一条"))}">×</button></li>`;
}
function groups(items, own) {
  const by = new Map(); for (const x of items) { const k = x.section || "misc"; if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
  const order = [...SECTIONS.map((s) => s[0]), ...[...by.keys()].filter((k) => !SEC_NAME[k])];
  return order.filter((k) => by.has(k)).map((k) => { const list = by.get(k), tot = list.reduce((a, x) => a + (x.direction === "credit" ? -x.amount : +x.amount), 0);
    return `<section class="closing-sec"><h4 class="closing-h">${esc(t(SEC_NAME[k] || k))} <span class="muted">${m(Math.round(tot * 100) / 100)}</span></h4><ul class="tax-imps">${list.map((x) => itemRow(x, own)).join("")}</ul></section>`; }).join("");
}
/** 「＋ 添加一项」或展开的小表单；side = 这一栏（卖方 / 买方）。买方栏的行去向恒为「历史参考」，所以不选去向 */
function addForm(deal, side) {
  if (closingUi.add !== side) return `<button type="button" class="ui-btn tax-add-btn" data-size="sm" data-tone="ghost" data-closing-add="${side}">＋ ${t("添加一项")}</button>`;
  const who = side === "buyer" ? "买方" : "卖方";
  return `<form class="tax-item-form closing-form" data-closing-item="${esc(deal.id)}" novalidate>
    <input type="hidden" name="side" value="${side}">
    <label>${t("分组")}${sel("section", SECTIONS, "title")}</label>
    <label>${t("这一项是什么")}<input name="label" maxlength="120" placeholder="${esc(t("例如：Title - Escrow Fees"))}" autocomplete="off"></label>
    <label>${t("金额")}<input name="amount" ${numAttrs("money", { min: 0.01 })} placeholder="0.00"></label>
    <label>${t("方向")}${sel("direction", [["debit", `借方（${who}付）`], ["credit", `贷方（${who}收到）`]], "debit")}</label>
    ${side === "seller" ? `<label>${t("去向")}${sel("bucket", [["", "自动判断"], ...BUCKETS.map(([k, n]) => [k, n])], "")}</label>` : ""}
    <label>${t("日期（可不填）")}<input name="on_date" type="date"></label>
    <div class="ui-acts tax-item-actions"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-closing-add-cancel>${t("取消")}</button><button type="submit" class="ui-btn" data-size="sm" data-tone="primary">${t("添加")}</button></div>
    <p class="form-error tax-item-err" role="alert"></p></form>`;
}
/** 一栏一个可折叠的区块（默认折叠；展开状态记在 closingUi.open，重画不会收起；正在添加时一定展开） */
const fold = (side, title, meta, body) => `<details class="panel closing-items" data-closing-open="${side}" ${closingUi.open[side] || closingUi.add === side ? "open" : ""}><summary><b>${title}</b> <span class="muted">${meta}</span></summary>${body}</details>`;
const sellerSection = (deal, mine, sum) => fold("seller", t("我方（卖方）这一栏"), `· ${t("{n} 行", { n: mine.length })} · ${t("借方")} ${m(sum.debits)}`,
  `${mine.length ? groups(mine, true) : `<p class="muted">${t("还没有。点下面「添加一项」开始。")}</p>`}${addForm(deal, "seller")}`);
/** 对方（买方）那一栏：历史参考，不进任何计算；这一栏单据上印的合计（可选）也在这里，前面一个复选框，勾上才展开 */
function buyerSection(deal, theirs, head) {
  const has = ["buyer_debits", "buyer_credits", "buyer_cash"].some((k) => head[k] != null);
  return fold("buyer", t("对方（买方）那一栏"), `· ${t("历史参考")} · ${t("{n} 行", { n: theirs.length })}`,
    `<p class="muted tax-wrap">${t("想留一份完整的单据时记在这里；只作历史参考，不进任何合计和税务计算。")}</p>
    ${theirs.length ? groups(theirs, false) : `<p class="muted">${t("还没有。")}</p>`}${addForm(deal, "buyer")}
    <label class="check-inline"><input type="checkbox" data-closing-buyer-totals ${has ? "checked" : ""}><span>${t("填对方栏单据上印的合计（可选，用来核对）")}</span></label>
    <form class="closing-buyer-fields" data-closing-head="${esc(deal.id)}" ${has ? "" : "hidden"} novalidate><div class="form-grid">${moneyField(head, "buyer_debits", "买方借方合计")}${moneyField(head, "buyer_credits", "买方贷方合计")}${moneyField(head, "buyer_cash", "买方应付 Balance Due FROM Buyer")}</div>
    <div class="ui-acts"><button class="ui-btn" data-size="sm" data-tone="primary" type="submit">${t("保存合计")}</button></div></form>`);
}

export function closingPage(deal) {
  const wrap = (html) => `<section class="section closing-page" data-deal="${esc(deal.id)}">${html}</section>`;
  if (!pricesOk()) return wrap(`<div class="panel empty"><strong>${t("需要财务权限")}</strong><p class="muted">${t("成交结算单里都是金额，只有有财务权限的家人能看和改。")}</p></div>`);
  ensureClosing();
  const c = state.dealClosing;
  if (!c.loaded) return wrap(`<p class="muted">${t("读取中…")}</p>`);
  if (c.off) return wrap(`<div class="panel empty"><strong>${t("还没有执行数据库迁移")}</strong><p class="muted">${t("请先在 Supabase 的 SQL 编辑器里执行 122_deal_closing_statement.sql，再刷新这个页面。")}</p></div>`);
  const { items, head } = closingOf(deal), mine = items.filter((x) => x.side === "seller"), theirs = items.filter((x) => x.side === "buyer");
  const sum = summarize(items, { price: deal.price }), rc = reconcile(head, sum, deal.price);
  return wrap(`<p class="muted tax-wrap">${t("把成交结算单（Settlement Statement / Closing Disclosure）上卖方那一栏的费用一行一行录进来。合同成交价不用在这里填。录完对一下单据上的合计；「卖出费用」会自动带进 税务 → 买卖与成本基础 的 ⑥。参考用，税务处理以 CPA 和官方说明为准。")}</p>
    ${closingAiBlock(deal)}${summary(deal, head, sum, rc)}${headForm(deal, head)}
    ${sellerSection(deal, mine, sum)}${buyerSection(deal, theirs, head)}${faqPanel()}`);
}
