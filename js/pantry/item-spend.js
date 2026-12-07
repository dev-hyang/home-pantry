/* 物品详情页的「关联花费」：这件物品什么时候、在哪、买了几件、花了多少钱（purchases 里 item_id 精确对上的）。
 * 和「库存记录」是两回事：库存记录是数量变化（只留 90 天），这里是钱（全部历史，最多读 200 笔）。
 * 数据按需读（Store.itemPurchases → spend-data 的 cached，读完发 spend-data-loaded 重画），不进 state。花费变了自动过期重读。 */
import { Store } from "../core/store.js";
import { cached } from "../core/spend-data.js";
import { esc, fmt, fmtDate } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { spendSummary, unitPrice } from "./item-spend-lib.js";
import { findHtml } from "./item-spend-find.js";

const LIMIT = 200, SHOWN = 8;
const ROWS = cached((id) => Store.itemPurchases(id, LIMIT), { max: 12, fallback: [] });
const cash = (v, cur) => (cur ? Units.money(v, cur) : Units.money(v));

function summaryHTML(sum) {
  if (!sum.length) return "";
  return `<div class="isp-sum">${sum.map((s) => `<dl class="isp-kpis" aria-label="${esc(s.currency || "")}">
    <div><dt>${esc(t("买过"))}</dt><dd>${esc(t("{n} 次", { n: s.n }))}</dd></div>
    <div><dt>${esc(t("共花"))}</dt><dd>${esc(cash(s.sum, s.currency))}</dd></div>
    ${s.qty ? `<div><dt>${esc(t("共买"))}</dt><dd>${esc(t("{n} 件", { n: fmt(s.qty) }))}</dd></div>` : ""}
    ${s.avg != null ? `<div><dt>${esc(t("平均单价"))}</dt><dd>${esc(cash(s.avg, s.currency))}</dd></div>` : ""}</dl>`).join("")}</div>`;
}
function rowHTML(p) {
  const up = Number(p.quantity) === 1 ? null : unitPrice(p), neg = Number(p.amount) < 0;   // 数量 1：单价就是金额，不重复
  const qty = p.quantity != null && Number(p.quantity) > 0 ? `${fmt(Number(p.quantity))}${p.unit ? ` ${esc(t(p.unit))}` : ""}` : "";
  return `<li class="isp-row${neg ? " is-refund" : ""}"><span class="isp-when">${esc(fmtDate(p.purchased_at))}</span>
    <span class="isp-what"><a class="isp-link" href="${esc(`${href("bills", "spend")}?form=${encodeURIComponent(p.id)}`)}" aria-label="${esc(t("查看这笔花费：{s} {d}", { s: p.store || t("没记商店"), d: fmtDate(p.purchased_at) }))}">${p.store ? esc(p.store) : `<span class="muted">${esc(t("没记商店"))}</span>`}</a>${neg ? ` <span class="ui-badge" data-tone="neutral" data-size="sm">${esc(t("退款"))}</span>` : ""}</span>
    <span class="isp-qty num">${qty}</span>
    <span class="isp-amt num"><b>${p.amount == null ? "—" : esc(cash(Number(p.amount), p.currency))}</b>${up != null ? `<small class="muted">${esc(t("单价 {p}", { p: cash(up, p.currency) }))}</small>` : ""}</span></li>`;
}

/** it：这件物品。还没读到时显示「读取中…」，读到后整页重画 */
export function itemSpendPanel(it) {
  const rows = ROWS.get(it.id, it.id), err = ROWS.err(it.id);
  const head = `<header class="prof-head"><span class="mi" aria-hidden="true">💳</span><div class="prof-t"><h3 id="idc-spend">${esc(t("关联花费"))}</h3>
    <small class="muted">${esc(t("什么时候、在哪里、买了几件、花了多少（只算记在这件物品上的）"))}</small></div></header>`;
  let body;
  if (rows == null) body = `<p class="muted prof-empty" role="status">${esc(t("读取中…"))}</p>`;
  else if (err) body = `<p class="muted prof-empty">${esc(t("读取失败，稍后再试"))}</p>`;
  else if (!rows.length) body = `<p class="muted prof-empty">${esc(t("还没有记在这件物品上的花费"))}</p>`;
  else {
    const first = rows.slice(0, SHOWN).map(rowHTML).join(""), rest = rows.slice(SHOWN).map(rowHTML).join("");
    body = `${summaryHTML(spendSummary(rows))}<ul class="isp-list">${first}</ul>
      ${rest ? `<details class="isp-more"><summary>${esc(t("再看 {n} 笔", { n: rows.length - SHOWN }))}</summary><ul class="isp-list">${rest}</ul></details>` : ""}
      ${rows.length >= LIMIT ? `<p class="muted isp-note">${esc(t("只统计最近 {n} 笔", { n: LIMIT }))}</p>` : ""}`;
  }
  return `<section class="panel prof-card item-spend" aria-labelledby="idc-spend">${head}${body}${rows == null ? "" : findHtml(it)}</section>`;   // 「找同名花费」：读完才出现（读取中不放按钮）
}
