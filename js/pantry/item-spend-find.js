/* 物品详情「关联花费」里的「找同名花费」：把还没记在任何物品上、名字和这件物品（或别名）一样 / 带这个词的花费找出来，勾选后关联到这件物品。
 * 为什么需要：花费只有 item_id 精确对上才算这件物品的（录入购物选了物品、购物车买到、记一笔同名），
 * 以前新建物品的小票行、手动先记花费后建物品的，item_id 是空的（2026-12-06.18 起新录入的会自动关联，历史的已回填同名的）。
 * 状态只放这个模块里（一次只开一件物品）；勾选记在 S.sel，后台刷新重画也不会冲掉；关联 = 只把空的 item_id 填上，不改别的。 */
import { Store } from "../core/store.js";
import { aliasesOf, normName } from "../core/item-match.js";
import { esc, fmtDate, toast } from "../core/util.js";
import { spendChanged } from "../core/spend-data.js";
import { t } from "../core/i18n.js";
import { matchTerms, splitCandidates } from "./item-spend-lib.js";

const S = { id: null, rows: null, err: "", sel: new Set() };
const redraw = () => window.dispatchEvent(new Event("spend-data-loaded"));   // main.js 收到就重画当前页
const reset = () => { S.id = null; S.rows = null; S.err = ""; S.sel = new Set(); };

const rowHtml = (p) => `<li class="isp-find-row"><label><input type="checkbox" data-isp-pick="${esc(p.id)}" ${S.sel.has(p.id) ? "checked" : ""}>
  <span class="isp-when">${esc(fmtDate(p.purchased_at))}</span>
  <span class="isp-what">${esc(p.name)}${p.store ? ` <span class="muted">· ${esc(p.store)}</span>` : ""}${p.exact ? "" : ` <span class="ui-badge" data-size="sm" data-tone="neutral">${esc(t("名字只是带这个词"))}</span>`}</span>
  <span class="isp-amt num"><b>${p.amount == null ? "—" : esc(Units.money(Number(p.amount), p.currency || undefined))}</b></span></label></li>`;
const closeBtn = () => `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="isp-find-close">${esc(t("收起"))}</button>`;

/** 「关联花费」卡片底部：没展开 = 一个按钮；展开 = 候选列表（名字一样的默认勾上，只是带这个词的默认不勾） */
export function findHtml(it) {
  if (S.id !== it.id) return `<div class="isp-find-bar"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="isp-find" data-id="${esc(it.id)}">🔎 ${esc(t("找同名花费"))}</button></div>`;
  if (S.rows == null) return `<p class="muted prof-empty" role="status">${esc(t("正在找…"))}</p>`;
  if (S.err) return `<p class="muted prof-empty">${esc(t("没找成功，稍后再试"))}</p><div class="isp-find-bar">${closeBtn()}</div>`;
  if (!S.rows.length) return `<p class="muted prof-empty">${esc(t("没有找到名字里带「{name}」、又还没记在任何物品上的花费。", { name: it.name }))}</p><div class="isp-find-bar">${closeBtn()}</div>`;
  return `<div class="isp-find"><p class="muted isp-note">${esc(t("找到 {n} 笔还没记在任何物品上的花费，勾上的会关联到这件物品：", { n: S.rows.length }))}</p>
    <ul class="isp-list">${S.rows.map(rowHtml).join("")}</ul>
    <div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="isp-link" data-id="${esc(it.id)}">${esc(t("关联所选"))}</button>${closeBtn()}</div></div>`;
}

export async function findOpen(it) {
  reset(); S.id = it.id; redraw();
  try {
    const al = aliasesOf(it.id);
    S.rows = splitCandidates(await Store.findUnlinkedPurchases(matchTerms(it.name, al)), matchTerms(it.name, al, false), normName);   // 查的词带中文部分；「一样」只按名字和别名认
    S.sel = new Set(S.rows.filter((r) => r.exact).map((r) => r.id));
  } catch (e) { console.warn("[item-spend-find]", e.message); S.err = e.message || "error"; S.rows = []; }
  redraw();
}
export function findClose() { reset(); redraw(); }
export const findPick = (id, on) => { if (on) S.sel.add(id); else S.sel.delete(id); };
export async function findLink(itemId) {
  const ids = [...S.sel].filter((id) => S.rows?.some((r) => r.id === id));
  if (!ids.length) return toast(t("没有勾选要关联的花费"));
  const n = await Store.linkPurchases(ids, itemId);
  reset(); toast(t("已关联 {n} 笔花费", { n })); spendChanged(); redraw();
}
