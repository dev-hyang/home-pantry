/* 贷款概览：借款 / 剩余 / 每月 / 下次 四组数字。资产融资的贷款详情和账单详情（挂了贷款的账单）共用，数据都来自 enrichDebt。 */
import * as A from "../core/amortization.js";
import { esc, fmtDate, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { debtHref } from "./debt-logic.js";
import { debtOfBill, enrichDebt } from "./debt-logic-common.js";
import { mny, pct } from "./debt-common.js";

const row = (k, v, sub = "") => (v ? `<div class="fact"><dt>${esc(k)}</dt><dd>${v}${sub ? ` <small class="muted">${sub}</small>` : ""}</dd></div>` : "");
const days = (iso) => Math.round((new Date(`${iso}T12:00:00`) - new Date(`${todayISO()}T12:00:00`)) / 86400000);
const dayText = (iso) => { const n = days(iso); return n === 0 ? t("今天") : n > 0 ? t("{d} 天后", { d: n }) : t("逾期 {d} 天", { d: -n }); };

/** 按当前余额往后排的摊还表：剩余总利息；每期多还 extra 能省多少利息、早几期还清。算不出返回 null */
export function futureInterest(e, extra = 0) {
  if (!(e.balance > 0) || !(e.pi > 0) || e.interest_rate == null) return null;
  try {
    const rows = A.schedule({ principal: e.balance, annualRate: e.interest_rate, pay: A.r2(e.pi + extra), start: todayISO(), freq: e.freq });
    return rows.length ? { n: rows.length, interest: A.r2(rows.reduce((s, r) => s + r.interest, 0)) } : null;
  } catch { return null; }
}
/** 下一期本金 / 利息（按当前余额和每期本息） */
export function nextSplit(e) {
  if (!(e.pi > 0) || e.balance == null) return null;
  const i = A.interestCents(Math.round(e.balance * 100), e.interest_rate, e.freq) / 100;
  return { interest: i, principal: A.r2(Math.max(0, Math.min(e.balance, e.pi - i))) };
}
function groups(e) {
  const c = e.currency, ns = nextSplit(e), es = e.escrow || 0, total = e.pi != null ? A.r2(e.pi + es) : null;
  const n = A.periodsOf(e.term_months, e.freq), doneP = e.original > 0 && e.balance != null ? Math.round(((e.original - e.balance) / e.original) * 100) : null;
  const base = futureInterest(e), plus = e.pi > 0 ? futureInterest(e, Math.max(100, Math.round(e.pi * 0.1 / 50) * 50)) : null;
  const extra = base && plus ? A.r2(plus.n < base.n || plus.interest < base.interest ? base.interest - plus.interest : 0) : 0;
  const plusAmt = e.pi > 0 ? Math.max(100, Math.round(e.pi * 0.1 / 50) * 50) : 0;
  return [
    [t("借款"), [row(t("借款总额"), e.original > 0 ? mny(e.original, c) : "", e.start_date ? esc(fmtDate(e.start_date)) : ""), row(t("贷款利率"), e.interest_rate != null ? pct(e.interest_rate) : ""),
      row(t("期限"), e.term_months ? t("{n} 个月", { n: e.term_months }) : ""), row(t("累计已付利息"), e.paid.interest ? mny(e.paid.interest, c) : "")]],
    [t("剩余"), [row(t("剩余本金"), e.balance != null ? mny(e.balance, c) : "", doneP != null ? t("已还 {p}%", { p: doneP }) : ""),
      row(t("剩余期数"), e.left != null ? (n ? `${e.left} / ${n}` : String(e.left)) : ""), row(t("预计还清"), e.payoff ? esc(fmtDate(e.payoff)) : ""),
      row(t("剩余总利息（按当前摊还表）"), base ? mny(base.interest, c) : "")]],
    [t("每月"), [row(t("每月本金"), ns ? mny(ns.principal, c) : ""), row(t("每月利息"), ns ? mny(ns.interest, c) : ""), row(t("本息小计（P&I）"), e.pi != null ? `<b>${mny(e.pi, c)}</b>` : ""),
      row(t("每月 Escrow"), es ? mny(es, c) : "", e.escrowBank != null ? t("银行计划") : es ? t("按账单估算") : ""), row(t("每月合计（P&I + Escrow）"), total != null ? `<b>${mny(total, c)}</b>` : "")]],
    [t("下次"), [row(t("下次还款日"), e.nextDue ? esc(fmtDate(e.nextDue)) : "", e.nextDue ? dayText(e.nextDue) : ""),
      extra > 0 ? row(t("每月多还 {a}", { a: mny(plusAmt, c) }), t("省利息 {a}，早 {n} 期还清", { a: mny(extra, c), n: base.n - plus.n })) : "",
      e.paid.escrow ? row(t("累计已付 Escrow"), mny(e.paid.escrow, c)) : ""]],
  ];
}
/** 概览卡片（e = enrichDebt 的结果）；没有任何字段时返回空串 */
export function loanSummaryHtml(e, { link = false } = {}) {
  const gs = groups(e).map(([name, rows]) => [name, rows.filter(Boolean)]).filter(([, r]) => r.length);
  if (!gs.length) return "";
  return `<section class="panel prof-card loan-summary" aria-labelledby="ls-h"><header class="prof-head"><span class="mi" aria-hidden="true">🏦</span><div class="prof-t"><h3 id="ls-h">${t("贷款概览")}</h3></div>
    ${link ? `<a class="ui-btn prof-edit" data-size="sm" data-tone="ghost" href="${esc(debtHref(e.id))}">${t("贷款详情")}</a>` : ""}</header>
    <div class="ls-grid">${gs.map(([name, rows]) => `<div class="ls-group"><h4>${esc(name)}</h4><dl class="fact-grid one">${rows.join("")}</dl></div>`).join("")}</div></section>`;
}
/** 账单详情页用：这条账单挂着贷款才有；找不到返回空串 */
export function loanSummaryForBill(b) {
  const d = debtOfBill(b);
  return d ? loanSummaryHtml(enrichDebt(d), { link: true }) : "";
}
