/* 每期还款拆分：一期一行的记录卡片。右上角 ⋯ 和长按（电脑右键）是同一份菜单（payMenu 生成一次，两处都用）。
 * 「按对账单改」「关联一笔花费」的表单在这一期下面展开。 */
import { debtHref } from "./debt-logic.js";
import { esc, fmtDate } from "../core/util.js";
import { href } from "../core/router.js";
import { lpAttr } from "../core/long-press.js";
import { moreMenu } from "../core/more-menu.js";
import { pageLimit, pageMoreBtn } from "../core/pager.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { loadPayTable, overrideForm, savedListHtml } from "./debt-detail.js";
import { payLinkForm } from "./debt-detail-tables.js";
import { fact, mny, ui } from "./debt-common.js";

const PAY_PAGE = false;   // 「这一期详情」页做好后打开（下一个版本）
const billPay = (r) => state.billPayments.find((p) => p.id === r.id);
/** 这一期的菜单项（⋯ 和长按共用）；detail = 进这一期详情页 */
export function payMenu(e, r) {
  const d = (debt, label, extra = {}, more = {}) => ({ label, data: { debt, id: e.id, pay: r.id, ...extra }, ...more });
  const diff = !r.init && r.source === "schedule" && r.escrowDiff != null && r.escrowDiff > 0.005 ? r.escrowDiff : 0;
  return [
    PAY_PAGE ? { label: t("这一期详情"), href: debtHref(e.id, `&pay=${encodeURIComponent(r.id)}`), first: true } : null,
    r.init ? null : d("pay-edit", t("按对账单改")),
    !r.init && r.source === "manual" ? d("override-clear", t("按摊还表（取消手动）")) : null,
    diff ? d("mark-extra", t("多 {a} 记为额外本金", { a: mny(diff, e.currency) }), { amt: diff }) : null,
    !r.init && r.extra > 0 && r.source === "schedule" ? d("mark-extra", t("取消额外本金"), { amt: 0 }) : null,
    billPay(r) ? { label: t("手动编辑这笔缴费"), href: `${href("bill", e.bill.id)}?sec=pay&edit=${encodeURIComponent(r.id)}` } : null,
    billPay(r) ? d("pay-link", t("关联一笔花费")) : null,
    r.init ? d("init-escrow-clear", t("取消初始 Escrow 标记")) : d("init-escrow", t("标记为初始 Escrow（不是月供）")),
    billPay(r) ? d("pay-del", t("删除这笔缴费"), {}, { danger: true }) : null,
  ].filter(Boolean);
}
function badges(r) {
  const b = (tone, text) => `<span class="ui-badge" data-size="sm" data-tone="${tone}">${esc(text)}</span>`;
  return [r.init ? b("soon", t("初始 Escrow")) : r.source === "manual" ? b("soon", t("手动")) : b("neutral", t("摊还表")), r.stale ? b("out", t("未保存")) : ""].join("");
}
function facts(e, r) {
  const c = e.currency, diff = r.expEscrow != null && Math.abs(r.escrowDiff) >= 0.005 ? ` <small class="muted">${r.escrowDiff > 0 ? "+" : "−"}${mny(Math.abs(r.escrowDiff), c)} ${t("对比计划")}</small>` : "";
  return [r.init ? "" : fact(t("本金"), mny(r.principal - r.extra, c)), r.init ? "" : fact(t("利息"), mny(r.interest, c)), fact(t("Escrow"), `${mny(r.escrow, c)}${diff}`),
    r.extra ? fact(t("额外本金"), mny(r.extra, c)) : "", r.fee ? fact(t("滞纳金"), mny(r.fee, c)) : "", r.balance == null ? "" : fact(t("还款后余额"), mny(r.balance, c))].join("");
}
export function payRowHtml(e, r, open) {
  const items = payMenu(e, r), title = `${fmtDate(r.paid_on)}${r.init ? "" : ` · ${t("第 {k} 期", { k: r.k })}`}`;
  const tip = r.ok ? t("实付 = 本金 + 利息 + Escrow{f}", { f: r.fee ? t(" + 滞纳金") : "" }) : t("实付不够本息：先付利息，再付本金");
  return `<li class="ui-row fa-row dr-row dd-pay-row${r.stale ? " dd-stale" : ""}${open ? " dd-open" : ""}" ${lpAttr(items, title)}>
    <div class="dr-top"><${PAY_PAGE ? `a class="dr-name" href="${esc(debtHref(e.id, `&pay=${encodeURIComponent(r.id)}`))}"` : 'b class="dr-name"'}>${esc(title)}${!r.init && r.paid_on !== r.due && r.due ? ` <small class="muted">${t("应还 {d}", { d: fmtDate(r.due) })}</small>` : ""}</${PAY_PAGE ? "a" : "b"}>
      <span class="dr-amt"><b>${mny(r.total, e.currency)}</b><small class="${r.ok ? "dd-ok" : "dd-warn"}" title="${esc(tip)}">${r.ok ? "✓" : "⚠"} ${t("实付")}<span class="sr-only"> ${esc(tip)}</span></small></span>
      ${moreMenu(items, { label: `${title} · ${t("更多操作")}` })}</div>
    <div class="dr-badges">${badges(r)}</div>
    <div class="dr-facts">${facts(e, r)}</div></li>`;
}
/** 逐期列表（含「像初始 Escrow」的提示、展开的表单、分页） */
export function payTableHtml(e) {
  if (!e.bill) return `<p class="muted">${t("没挂账单：在下面关联一条账单，月供提醒和缴费记录就用那条账单。")}</p>`;
  if (!e.split) return `<p class="muted">${t("填了利率和本金（或某天的余额）后，账单的每笔缴费会自动拆成本金 / 利息。")}</p>${savedListHtml(e)}`;
  const pt = ui().pt;
  if (!pt || pt.id !== e.id) { loadPayTable(e.id); return `<p class="muted" role="status">${t("正在读取缴费记录…")}</p>`; }
  if (pt.err) return `<p class="form-error" role="alert">${esc(pt.err)}</p>`;
  const rows = pt.data?.rows || [];
  if (!rows.length) return `<p class="muted">${t("这条账单还没有缴费记录。")}</p>`;
  const lim = pageLimit(`debt-pay-${e.id}`), shown = rows.slice(0, lim), c = e.currency, stale = rows.filter((r) => r.stale).length;
  const edit = ui().editPay ? rows.find((r) => r.id === ui().editPay) : null, linking = ui().linkPay ? rows.find((r) => r.id === ui().linkPay) : null;
  const cand = pt.data?.initCandidate && rows.find((r) => r.id === pt.data.initCandidate);
  const candHint = cand ? `<p class="notice" role="status">${t("{d} 那笔 {a} 像是开户时存进 Escrow 的钱，不是月供：它占了一期，后面的期数会差一个月。", { d: fmtDate(cand.paid_on), a: mny(cand.total, c) })}
    <button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-debt="init-escrow" data-id="${esc(e.id)}" data-pay="${esc(cand.id)}">${t("标记为初始 Escrow")}</button></p>` : "";
  const form = (r) => (edit?.id === r.id ? overrideForm(e, edit) : linking?.id === r.id ? payLinkForm(e, linking) : "");
  return `${candHint}${stale ? `<p class="notice" role="status">${t("{n} 期已存的拆分和摊还表不一样（表里是按摊还表算的）：点「按摊还表重新拆分」写入。", { n: stale })}</p>` : ""}
    <ul class="fa-list dd-rows dd-pay-list" aria-label="${esc(t("每期还款拆分"))}">${shown.map((r) => payRowHtml(e, r, !!form(r)) + (form(r) ? `<li class="dd-inline-li">${form(r)}</li>` : "")).join("")}</ul>
    ${rows.length > lim ? `<p class="muted dd-note">${t("显示最近 {a} 期，共 {n} 期", { a: lim, n: rows.length })}</p>` : ""}${pageMoreBtn(`debt-pay-${e.id}`, rows.length, shown.length)}`;
}
