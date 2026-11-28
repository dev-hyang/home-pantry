/* 小票 ↔ 被它替换的对账单整笔：从小票的花费这一头看「它替换了哪一笔」（以前只能去 银行导入 → 最近导入 找）。
 * 数据：purchases_superseded.superseded_by 里记着替换它的小票花费 id；这里按小票花费 id 反查，结果按 id 缓存，花费变了就清空。
 * 两处用：花费明细每行加一个小标签；花费详情页加一块（可以直接「撤销替换」）。 */
import { Store } from "../core/store.js";
import { esc, fmtShort, money, num } from "../core/util.js";
import { t } from "../core/i18n.js";
import { undoWithChoice } from "./sup-undo.js";
import { go, href } from "../core/router.js";

const CACHE = new Map();   // 小票花费 id → [被它替换的对账单整笔]（没有 = []）
window.addEventListener("spend-rows-changed", () => CACHE.clear());

async function load(ids) {
  const miss = [...new Set(ids)].filter((id) => id && !CACHE.has(id));
  if (!miss.length) return;
  let rows = [];
  try { rows = await Store.supersededBy(miss); } catch (e) { console.warn("[sup]", e.message); return; }   // 读失败：不缓存，下次再试
  for (const id of miss) CACHE.set(id, rows.filter((r) => (r.superseded_by || []).includes(id)));
}

/** 花费明细：给这一页里替换过对账单整笔的小票行，在名称后面加一个小标签（只在 DOM 上补，不改列表数据） */
export async function decorateList(host) {
  if (!host) return;
  const lis = [...host.querySelectorAll("li.rec-row")].map((li) => [li, li.querySelector("[data-action=purchase-del]")?.dataset.id]).filter(([, id]) => id);
  await load(lis.map(([, id]) => id));
  for (const [li, id] of lis) {
    const hit = CACHE.get(id) || [], name = li.querySelector(".name");
    if (!hit.length || !name || name.querySelector(".sup-badge")) continue;
    const sum = hit.reduce((s, r) => s + num(r.amount), 0);
    name.insertAdjacentHTML("beforeend", ` <span class="ui-badge sup-badge" data-tone="soft" title="${esc(t("这张小票替换了对账单里的整笔；点开详情可以撤销"))}">${esc(t("替换了对账单 {m}", { m: money(sum) }))}</span>`);
  }
}

const listHtml = (rows) => `<ul class="bank-sup-list">${rows.map((r) => `<li><span class="grow"><b>${esc(r.store || r.name || "")}</b> <small class="muted">${esc(fmtShort(r.purchased_at))} · ${money(num(r.amount))}</small></span><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-sup-undo="${esc(r.id)}" data-batch="${esc(r.import_batch || "")}">${esc(t("撤销替换"))}</button></li>`).join("")}</ul>`;

/** 详情页的占位块：页面画出来后再调 fillDetail(id) 填内容 */
export const detailSlot = (id) => `<div id="supLink" data-id="${esc(id)}"></div>`;
export async function fillDetail(id, anchor) {
  const box = document.getElementById("supLink"); if (!box || box.dataset.id !== id) return;
  await load([id]);
  const rows = CACHE.get(id) || [], again = () => fillDetail(id, anchor);
  if (!rows.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="panel"><h3 style="margin:0 0 6px">${esc(t("替换了对账单里的整笔"))}</h3><p class="muted" style="margin:0 0 8px;font-size:13px">${esc(t("这张小票录入时替换了下面的对账单整笔：它们不再算进花费统计（免得重复），对账单页仍保留。"))}</p>${listHtml(rows)}</div>`;
  box.onclick = async (e) => {
    const b = e.target.closest("[data-sup-undo]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.supUndo); if (!r) return;
    const res = await undoWithChoice(r, anchor);
    if (res === "deleted") go(`${href("bills", "spend")}?tab=records`, { replace: true });   // 当前这笔也删了：回花费列表
    else if (res) again();
  };
}
