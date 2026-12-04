/* 录入购物页的「录入记录」：每次确认入库留的一条记录（scan_batches），全家可见，含金额。
 * 列表在页面底部，点开看逐行：哪些入库了、哪些只记了花费。撤销在 scan-undo.js。
 * 数据异步读：先画占位，读到后只换这一块（不整页重画，免得冲掉正在填的文字 / 照片）。 */
import { Store } from "../core/store.js";
import { esc, fmt, fmtDate, fmtDateTime, money } from "../core/util.js";
import { t } from "../core/i18n.js";

export const H = { list: null, loading: false, error: "" };   // list = null 表示还没读
export const forgetHistory = () => { H.list = null; };

const KIND = { stock: ["ok", "入库"], stock_new: ["ok", "新建并入库"], spend: ["caution", "只记花费"], fee: ["caution", "费用"], fix: ["accent", "更正花费"] };
const badge = (tone, text) => `<span class="ui-badge" data-size="sm" data-tone="${tone}">${esc(t(text))}</span>`;

function lineHtml(l) {
  const [tone, label] = KIND[l.k] || KIND.spend, qty = l.q != null ? `${fmt(l.q)} ${t(l.u || "")}`.trim() : "";
  return `<li class="scan-hist-line"><span class="shl-name">${esc(l.n)}${l.s ? `<small class="muted"> · ${esc(l.s)}</small>` : ""}</span>
    <span class="shl-qty muted">${esc(qty)}</span>${badge(tone, label)}<span class="shl-amt">${l.a != null ? money(l.a) : ""}</span></li>`;
}
function rowHtml(b) {
  const undone = !!b.undone_at, lines = Array.isArray(b.lines) ? b.lines : [];
  const chips = [b.stocked ? badge("ok", t("入库 {n}", { n: b.stocked })) : "", b.spend_only ? badge("caution", t("只记花费 {n}", { n: b.spend_only })) : "",
    b.new_items ? badge("accent", t("新建物品 {n}", { n: b.new_items })) : "", undone ? badge("danger", t("已撤销")) : ""].join("");
  const when = b.purchased_on ? fmtDate(b.purchased_on) : fmtDateTime(b.created_at);
  return `<li class="scan-hist-item ${undone ? "is-undone" : ""}"><details data-batch="${esc(b.id)}">
    <summary><span class="sh-main"><b>${esc(b.stores || t("（没写店名）"))}</b><small class="muted">${esc(when)} · ${esc(b.created_by_name || t("家人"))}${b.receipts > 1 ? ` · ${esc(t("{n} 张小票", { n: b.receipts }))}` : ""}</small></span>
      <span class="sh-chips">${chips}</span><span class="sh-total">${b.total != null ? money(b.total) : ""}</span></summary>
    <ul class="scan-hist-lines">${lines.map(lineHtml).join("") || `<li class="muted">${esc(t("没有逐行明细"))}</li>`}</ul>
    <p class="muted scan-hist-foot">${esc(t("录入于 {d}", { d: fmtDateTime(b.created_at) }))}</p>
    ${undone ? "" : `<div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="scan-hist-undo" data-id="${esc(b.id)}">${esc(t("撤销这次录入"))}</button></div>`}
  </details></li>`;
}
export function historyHtml() {
  if (H.list === null && !H.loading) load();
  const body = H.list === null ? `<p class="muted">${esc(t("读取中…"))}</p>`
    : H.error ? `<p class="form-error" role="alert">${esc(H.error)}</p>`
    : H.list.length ? `<ul class="scan-hist-list">${H.list.map(rowHtml).join("")}</ul>` : `<p class="muted">${esc(t("还没有录入记录。从现在起，每次确认入库都会留一条。"))}</p>`;
  return `<section class="section scan-hist" id="scanHist"><div class="section-head"><h2>${esc(t("录入记录"))}</h2><p>${esc(t("每次确认入库都会留一条，全家都能看到；录之前先看一眼，免得重复录。"))}</p></div><div class="panel">${body}</div></section>`;
}
/** 读一次，读完只换这一块 */
async function load() {
  H.loading = true; H.error = "";
  try { H.list = await Store.listScanBatches(30); } catch (e) { H.list = []; H.error = t("录入记录读取失败：{msg}", { msg: e.message }); }
  H.loading = false;
  const el = document.getElementById("scanHist");
  if (el) { const open = new Set([...el.querySelectorAll("details[open]")].map((d) => d.dataset.batch)); el.outerHTML = historyHtml(); open.forEach((id) => document.querySelector(`#scanHist details[data-batch="${CSS.escape(id)}"]`)?.setAttribute("open", "")); }
}
