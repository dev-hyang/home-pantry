/* 贷款概览：几组带底色的小卡（组标题比字段大、加粗）。资产融资的贷款详情和账单详情（挂了贷款的账单）共用，数据都来自 enrichDebt。
 * compact = 贷款详情页用：页面上方已经有「未还本金 / 每期还款 / 利率 / 下次还款」四个数字，这里不重复，只留 3 组。 */
import * as A from "../core/amortization.js";
import { esc, fmtDate, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { debtHref } from "./debt-logic.js";
import { debtOfBill, enrichDebt } from "./debt-logic-common.js";
import { mny, pct } from "./debt-common.js";

const row = (k, v, sub = "") => (v ? `<div class="ls-row"><span>${esc(k)}</span><b>${v}${sub ? ` <small>${sub}</small>` : ""}</b></div>` : "");
const dayText = (iso) => { const n = Math.round((new Date(`${iso}T12:00:00`) - new Date(`${todayISO()}T12:00:00`)) / 86400000); return n === 0 ? t("今天") : n > 0 ? t("{d} 天后", { d: n }) : t("逾期 {d} 天", { d: -n }); };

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
function facts(e) {
  const c = e.currency, ns = nextSplit(e), es = e.escrow || 0, n = A.periodsOf(e.term_months, e.freq);
  const base = futureInterest(e), plusAmt = e.pi > 0 ? Math.max(100, Math.round((e.pi * 0.1) / 50) * 50) : 0, plus = plusAmt ? futureInterest(e, plusAmt) : null;
  const saved = base && plus && (plus.n < base.n || plus.interest < base.interest) ? A.r2(base.interest - plus.interest) : 0;
  return {
    loan: [row(t("借款总额"), e.original > 0 ? mny(e.original, c) : "", e.start_date ? esc(fmtDate(e.start_date)) : ""), row(t("贷款利率"), e.interest_rate != null ? pct(e.interest_rate) : ""), row(t("期限"), e.term_months ? t("{n} 个月", { n: e.term_months }) : "")],
    left: [row(t("剩余本金"), e.balance != null ? mny(e.balance, c) : "", e.original > 0 && e.balance != null ? t("已还 {p}%", { p: Math.round(((e.original - e.balance) / e.original) * 100) }) : ""),
      row(t("剩余期数"), e.left != null ? (n ? `${e.left} / ${n}` : String(e.left)) : ""), row(t("预计还清"), e.payoff ? esc(fmtDate(e.payoff)) : ""), row(t("剩余总利息"), base ? mny(base.interest, c) : "")],
    month: [row(t("每月本金"), ns ? mny(ns.principal, c) : ""), row(t("每月利息"), ns ? mny(ns.interest, c) : ""), row(t("本息小计 P&I"), e.pi != null ? mny(e.pi, c) : ""),
      row(t("每月 Escrow"), es ? mny(es, c) : "", e.escrowBank != null ? t("银行计划") : es ? t("按账单估算") : ""), row(t("每月合计"), e.pi != null ? mny(A.r2(e.pi + es), c) : "", es ? t("P&I + Escrow") : "")],
    next: [row(t("下次还款日"), e.nextDue ? esc(fmtDate(e.nextDue)) : "", e.nextDue ? dayText(e.nextDue) : "")],
    paid: [row(t("累计已付利息"), e.paid.interest ? mny(e.paid.interest, c) : ""), row(t("累计已付 Escrow"), e.paid.escrow ? mny(e.paid.escrow, c) : ""),
      saved > 0 ? row(t("每月多还 {a}", { a: mny(plusAmt, c) }), t("省利息 {a}，早 {n} 期", { a: mny(saved, c), n: base.n - plus.n })) : ""],
  };
}
/** 分组：[组名, 行[]]；compact（贷款详情页）3 组，否则 4 组（账单详情页没有上面那排数字） */
function groups(e, compact) {
  const f = facts(e);
  return compact
    ? [[t("借款与剩余"), [f.loan[0], f.left[1], f.left[2], f.left[3]]], [t("每月"), f.month], [t("累计与提前还"), f.paid]]
    : [[t("借款"), f.loan], [t("剩余"), f.left], [t("每月"), f.month], [t("下次与累计"), [...f.next, ...f.paid]]];
}
/** 概览卡片（e = enrichDebt 的结果）；没有任何字段时返回空串 */
export function loanSummaryHtml(e, { link = false, compact = false } = {}) {
  const gs = groups(e, compact).map(([name, rows]) => [name, rows.filter(Boolean)]).filter(([, r]) => r.length);
  if (!gs.length) return "";
  return `<section class="panel prof-card loan-summary" aria-labelledby="ls-h"><header class="prof-head"><span class="mi" aria-hidden="true">🏦</span><div class="prof-t"><h3 id="ls-h">${t("贷款概览")}</h3></div>
    ${link ? `<a class="ui-btn prof-edit" data-size="sm" data-tone="ghost" href="${esc(debtHref(e.id))}">${t("贷款详情")}</a>` : ""}</header>
    <div class="ls-grid${compact ? " is-3" : ""}">${gs.map(([name, rows]) => `<section class="ls-group" aria-label="${esc(name)}"><h4>${esc(name)}</h4>${rows.join("")}</section>`).join("")}</div></section>`;
}
/** 账单详情页用：这条账单挂着贷款才有；找不到返回空串 */
export function loanSummaryForBill(b) {
  const d = debtOfBill(b);
  return d ? loanSummaryHtml(enrichDebt(d), { link: true }) : "";
}
