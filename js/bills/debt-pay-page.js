/* 一期还款的详情页（#/bills/debts?id=…&pay=…）：按块列出这一期的信息（摊还拆分 / 缴费记录 / 关联花费 / 借贷流水），每块有自己的「编辑」；
 * 「按对账单改」「关联一笔花费」各自是一个独立页面（&act=override | link），保存后回到这一期的详情页。右上角 ⋯ 和列表里的是同一份菜单。 */
import { debtHref } from "./debt-logic.js";
import { viewHref } from "./debt-subpages.js";
import { esc, fmtDate } from "../core/util.js";
import { href } from "../core/router.js";
import { moreMenu } from "../core/more-menu.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { loadPayTable, overrideForm } from "./debt-detail.js";
import { payLinkForm } from "./debt-detail-tables.js";
import { payMenu } from "./debt-pay-rows.js";
import { mny, ui } from "./debt-common.js";
import { linkedInfo } from "./debt-pay-link-info.js";
import { fetchPurchase } from "../core/spend-data.js";
import { hooks } from "./debt-common.js";

const fact = (k, v) => (v ? `<div class="fact"><dt>${esc(k)}</dt><dd>${v}</dd></div>` : "");
const card = (id, icon, title, body, editHref = "", editData = "") => `<section class="panel prof-card" aria-labelledby="pp-${id}">
  <header class="prof-head"><span class="mi" aria-hidden="true">${icon}</span><div class="prof-t"><h3 id="pp-${id}">${esc(title)}</h3></div>
    ${editHref ? `<a class="ui-btn prof-edit" data-size="sm" data-tone="ghost" href="${esc(editHref)}" aria-label="${esc(`${t("编辑")} · ${title}`)}">${t("编辑")}</a>` : editData}</header>
  ${body ? `<dl class="fact-grid one">${body}</dl>` : `<p class="muted prof-empty">${t("没有内容")}</p>`}</section>`;

/** 「已关联花费」那一格：日期 · 名称 · 商家 · 金额；还没读到时先写「读取中」，读完重画一次 */
function linkedText(r, c) {
  const x = linkedInfo(r, c); if (!x) return "";
  if (x.label) return esc(x.label);
  if (ui().ppFetch !== x.id) { ui().ppFetch = x.id; fetchPurchase(x.id).catch(() => {}).finally(() => hooks.render(false)); }
  return `<span class="muted">${t("读取中…")}</span>`;
}
function sections(e, r) {
  const c = e.currency, p = state.billPayments.find((x) => x.id === r.id), pageHref = (act) => debtHref(e.id, `&pay=${encodeURIComponent(r.id)}&act=${act}`);
  const acct = p?.card_id ? (state.cards || []).find((x) => x.id === p.card_id) : null, x = r.saved;
  const split = [fact(t("期数"), r.init ? t("不占期（初始 Escrow）") : `${t("第 {k} 期", { k: r.k })}${r.due ? ` <small class="muted">${t("应还 {d}", { d: fmtDate(r.due) })}</small>` : ""}`),
    fact(t("实付"), `${mny(r.total, c)} ${r.ok ? "✓" : "⚠"}`), r.init ? "" : fact(t("本金"), mny(r.principal - r.extra, c)), r.init ? "" : fact(t("利息"), mny(r.interest, c)), fact(t("Escrow"), mny(r.escrow, c)),
    r.extra ? fact(t("额外本金"), mny(r.extra, c)) : "", r.fee ? fact(t("滞纳金"), mny(r.fee, c)) : "", r.balance == null ? "" : fact(t("还款后余额"), mny(r.balance, c)),
    fact(t("来源"), esc(r.init ? t("初始 Escrow") : r.source === "manual" ? t("手动（按对账单）") : t("摊还表"))), r.stale ? fact(t("状态"), t("和摊还表不一样（未保存）")) : ""].join("");
  const pay = p ? [fact(t("缴费日期"), esc(fmtDate(p.paid_on))), fact(t("金额"), mny(p.amount, c)), p.late_fee ? fact(t("滞纳金"), mny(p.late_fee, c)) : "", fact(t("付款账户 / 卡"), acct ? esc(acct.name) : ""),
    fact(t("状态"), esc(p.status || "")), fact(t("备注"), esc(p.notes || ""))].join("") : "";
  const link = p?.purchase_id ? [fact(t("已关联花费"), linkedText(r, c)), fact(t("利息 + Escrow 那一行"), mny(r.total - r.principal, c)), r.principal ? fact(t("本金那一行"), mny(r.principal, c)) : "", fact(t("合计"), mny(r.total, c))].join("") : "";
  const txn = [fact(t("类型"), esc(x?.type || "—")), fact(t("拆分来源"), esc(x?.split_source || "—")), x?.extra_principal ? fact(t("额外本金"), mny(x.extra_principal, c)) : "", fact(t("备注"), esc(x?.notes || ""))].join("");
  return [card("split", "🧮", t("摊还拆分"), split, r.init ? "" : pageHref("override")), card("pay", "🧾", t("缴费记录"), pay, p ? `${href("bill", e.bill.id)}?sec=pay&edit=${encodeURIComponent(r.id)}` : ""),
    card("link", "🔗", t("关联的花费"), link, p ? pageHref("link") : ""), card("txn", "📒", t("借贷流水"), txn)].join("");
}
const crumb = (e, r, act) => `<nav class="crumb" aria-label="${esc(t("返回"))}"><a href="${esc(viewHref(e.id, "pays"))}">← ${esc(e.name)} / ${esc(t("每期还款拆分"))}</a>${act ? ` <a href="${esc(debtHref(e.id, `&pay=${encodeURIComponent(r.id)}`))}">/ ${esc(fmtDate(r.paid_on))}</a>` : ""}</nav>`;

/** 这一期的页面；找不到（缴费被删了、还没读完）给出说明 */
export function payPage(e, payId, act) {
  const pt = ui().pt;
  if (!pt || pt.id !== e.id) { loadPayTable(e.id); return `<section class="section">${crumb(e, null, false)}<p class="muted" role="status">${t("正在读取缴费记录…")}</p></section>`; }
  const r = (pt.data?.rows || []).find((x) => x.id === payId);
  if (!r) return `<section class="section">${crumb(e, null, false)}<div class="panel empty"><strong>${t("找不到这一期")}</strong><p class="muted">${t("这笔缴费可能已经被删除。")}</p></div></section>`;
  const title = `${fmtDate(r.paid_on)}${r.init ? ` · ${t("初始 Escrow")}` : ` · ${t("第 {k} 期", { k: r.k })}`}`;
  if (act === "override" && !r.init) return `<section class="section">${crumb(e, r, true)}<div class="section-head"><h2>${esc(t("按对账单改"))}</h2></div>${overrideForm(e, r)}</section>`;
  if (act === "link") return `<section class="section">${crumb(e, r, true)}<div class="section-head"><h2>${esc(t("关联一笔花费"))}</h2></div>${payLinkForm(e, r)}</section>`;
  return `<section class="section">${crumb(e, r, false)}
    <div class="section-head"><h2>${esc(title)} <small class="muted">${mny(r.total, e.currency)}</small></h2>${moreMenu(payMenu(e, r, true), { label: `${title} · ${t("更多操作")}` })}</div>
    <div class="prof-grid bill-detail-grid one-col">${sections(e, r)}</div></section>`;
}
