/* 贷款详情「摊还表」次级页面：
 * · 有拆分好的缴费：默认「实际 + 未来」——已还的期用真实拆分，额外还本单独一行，往后按当前余额和不变的月供重排（没做 recast：月供不变、早还清）；
 *   上面一句话和原计划比：少付多少利息、早几期还清。可以切到「原计划」。
 * · 没有缴费记录：只有原计划（按原始本金 / 利率 / 期限，或某天的余额往后排）。 */
import * as A from "../core/amortization.js";
import { actualSchedule } from "../core/amort-actual.js";
import { engineOf } from "./debt-logic-common.js";
import { esc, fmtDate, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { mny, ui } from "./debt-common.js";

const WINDOW = 24;
const KIND = { paid: ["ok", "已还"], assumed: ["soon", "按计划（没记缴费）"], extra: ["soon", "额外还本金"], adjust: ["neutral", "调整"] };
const badge = (kind) => (KIND[kind] ? ` <span class="ui-badge" data-size="sm" data-tone="${KIND[kind][0]}">${esc(t(KIND[kind][1]))}</span>` : "");

/** 原计划的行：有原始本金从第 1 期画整张表；只有某天的余额从那天往后画 */
function originalRows(e) {
  const principal = e.opening_balance ?? e.original;
  if (e.interest_rate == null || !(principal > 0)) return null;
  const fromOpening = e.opening_balance != null && !(e.original_principal > 0);
  const n = fromOpening ? A.remainingPeriods(e.opening_balance, e.rate, e.pi) : A.periodsOf(e.term_months, e.freq);
  const first = fromOpening ? A.addPeriods(e.opening_balance_on, e.freq, 1) : e.first;
  return A.schedule({ principal: fromOpening ? e.opening_balance : e.original, annualRate: e.interest_rate, periods: fromOpening ? null : n, pay: fromOpening || !n ? e.pi : null, first, start: e.start_date || todayISO(), freq: e.freq })
    .map((r) => ({ ...r, k: r.n, kind: "plan" }));
}
function rowHtml(e, r, today) {
  const c = e.currency, ex = r.kind === "extra" || r.kind === "adjust", past = r.kind !== "plan" || r.date < today;
  const cls = [past && !ex ? "muted" : "", ex ? "is-extra" : ""].filter(Boolean).join(" ");
  return `<tr${cls ? ` class="${cls}"` : ""}><td class="num">${ex ? "" : r.k}</td><td><span class="amort-d">${esc(fmtDate(r.date))}</span>${badge(r.kind)}</td><td class="num">${mny(r.payment, c)}</td>
    <td class="num">${ex ? "—" : mny(r.interest, c)}</td><td class="num">${mny(r.principal, c)}</td><td class="num">${mny(r.balance, c)}</td></tr>`;
}
function tableHtml(e, rows) {
  const all = ui().amortAll === e.id, today = todayISO();
  const nextIdx = Math.max(0, rows.findIndex((r) => r.kind === "plan" && r.date >= today));
  const start = all ? 0 : Math.max(0, nextIdx - 4), shown = all ? rows : rows.slice(start, start + WINDOW);
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(t("摊还表"))}"><table class="dd-tbl amort-table"><caption class="sr-only">${t("摊还表")}</caption>
    <thead><tr><th scope="col">#</th><th scope="col">${t("日期")}</th><th scope="col" class="num">${t("本息")}</th><th scope="col" class="num">${t("利息")}</th><th scope="col" class="num">${t("本金")}</th><th scope="col" class="num">${t("余额")}</th></tr></thead>
    <tbody>${shown.map((r) => rowHtml(e, r, today)).join("")}</tbody></table></div>
    ${rows.length > WINDOW ? `<p><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-debt="amort-all" data-id="${esc(e.id)}" aria-expanded="${all}">${all ? t("只看最近 {n} 行", { n: WINDOW }) : t("显示全部 {n} 行", { n: rows.length })}</button></p>` : ""}`;
}
/** 「实际 + 未来」上面那两句：还剩几期、利息合计；和原计划比 */
function actualNote(e, s, nPast) {
  const c = e.currency;
  const head = t("已还 {p} 期{x}，往后还 {f} 期，最后一期 {d}；利息合计 {a}", { p: nPast, x: s.extra > 0 ? t("，额外还本金 {a}", { a: mny(s.extra, c) }) : "", f: s.periods - nPast, d: fmtDate(s.last), a: mny(s.interest, c) });
  const vs = s.orig && (s.saved > 0.5 || s.earlier > 0) ? t("比原计划（{n} 期、利息 {oi}）少付利息 {s}，早 {e} 期还清。月供不变（没有 recast）：每期本息照旧，利息变少、本金变多。", { n: s.orig.n, oi: mny(s.orig.interest, c), s: mny(s.saved, c), e: s.earlier }) : "";
  return `<p class="muted dd-note">${head}${e.escrow ? ` · ${t("每期另有 Escrow 约 {a}", { a: mny(e.escrow, c) })}` : ""}</p>${vs ? `<p class="dd-hint dd-amort-vs" role="note">${vs}</p>` : ""}`;
}
const modeBtn = (e, orig) => `<div class="ui-seg dd-amort-mode" role="group" aria-label="${esc(t("摊还表"))}">
  <button type="button" data-debt="amort-orig" data-id="${esc(e.id)}" data-v="" aria-pressed="${!orig}">${t("实际 + 未来")}</button>
  <button type="button" data-debt="amort-orig" data-id="${esc(e.id)}" data-v="1" aria-pressed="${orig}">${t("原计划")}</button></div>`;

export function amortHtml(e) {
  const eng = e.split ? engineOf(e) : null, act = eng ? actualSchedule({ debt: e, res: eng.res, payments: eng.payments }) : null;
  const orig = !act || ui().amortOrig === e.id;
  if (!orig) {
    const nPast = act.past.filter((r) => r.kind === "paid" || r.kind === "assumed").length;
    return `<div class="dd-amort"><aside class="dd-amort-side">${modeBtn(e, false)}${actualNote(e, act.summary, nPast)}</aside><div class="dd-amort-main">${tableHtml(e, act.rows)}</div></div>`;
  }
  const rows = originalRows(e);
  if (!rows) return `<p class="muted">${t("填了本金和利率才有摊还表。")}</p>`;
  if (!rows.length) return `<p class="muted">${t("每期还款不够付利息，或缺期限 / 每期还款，算不出摊还表。")}</p>`;
  const totalInt = rows.reduce((s, r) => s + r.interest, 0);
  return `<div class="dd-amort"><aside class="dd-amort-side">${act ? modeBtn(e, true) : ""}<p class="muted dd-note">${t("{n} 期，利息合计 {a}，最后一期 {d}", { n: rows.length, a: mny(A.r2(totalInt), e.currency), d: fmtDate(rows.at(-1).date) })}${e.escrow ? ` · ${t("每期另有 Escrow 约 {a}", { a: mny(e.escrow, e.currency) })}` : ""}</p></aside>
    <div class="dd-amort-main">${tableHtml(e, rows)}</div></div>`;
}
