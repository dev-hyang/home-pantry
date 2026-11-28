/* 花费详情页里「撤销替换」：撤销时顺便问一句——这张小票的明细（对账单整笔被它替换时记下的那几项）还在，留着会和回来的整笔重复记两遍。
 * 让用户选：只撤销（明细保留，自己处理）/ 撤销并一起删除这几项（库存不动，和平时手动删一笔花费一样）。
 * 明细只认「和当前这笔同一家店、同一天」的：旧数据里 superseded_by 可能混进别的小票的花费，不能误删。 */
import { Store } from "../core/store.js";
import { esc, money, num, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { spendChanged } from "../core/spend-data.js";

const norm = (s) => String(s ?? "").trim().toLowerCase();
const day = (v) => String(v || "").slice(0, 10);

/** 这笔整笔对应的小票明细里，现在还在的（同店同日） */
async function liveItems(r, anchor) {
  const got = await Promise.all((r.superseded_by || []).slice(0, 60).map((id) => Store.getPurchase(id).catch(() => null)));
  return got.filter((p) => p && norm(p.store) === norm(anchor.store) && day(p.purchased_at) === day(anchor.purchased_at));
}

function askChoice(r, items) {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "ask-dlg ask-confirm";
    dlg.setAttribute("aria-labelledby", "supUndoTitle");
    const list = items.slice(0, 6).map((p) => `<li>${esc(p.name)} <span class="muted">${esc(money(num(p.amount)))}</span></li>`).join("") + (items.length > 6 ? `<li class="muted">${esc(t("…共 {n} 项", { n: items.length }))}</li>` : "");
    const body = items.length
      ? `<p class="ask-body">${esc(t("这一笔对账单整笔（{m}）会回到花费里。这张小票的 {n} 项明细还在，留着会和它重复记两遍：", { m: money(num(r.amount)), n: items.length }))}</p><ul class="sup-undo-list">${list}</ul>`
      : `<p class="ask-body">${esc(t("这一笔对账单整笔（{m}）会回到花费里，统计会重新算上它。", { m: money(num(r.amount)) }))}</p>`;
    dlg.innerHTML = `<form class="ask-form" novalidate><h3 id="supUndoTitle">${esc(t("撤销替换？"))}</h3>${body}
      <div class="ui-acts ask-acts"><button type="button" class="ui-btn" data-tone="ghost" data-ask="cancel">${esc(t("取消"))}</button>
        ${items.length ? `<button type="button" class="ui-btn" data-tone="ghost" data-ask="keep">${esc(t("只撤销，明细保留"))}</button><button type="button" class="ui-btn" data-tone="danger-solid" data-ask="delete">${esc(t("撤销并删除这 {n} 项", { n: items.length }))}</button>`
          : `<button type="button" class="ui-btn" data-tone="primary" data-ask="keep">${esc(t("撤销替换"))}</button>`}</div></form>`;
    document.body.appendChild(dlg);
    let done = false;
    const finish = (v) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelectorAll("[data-ask]").forEach((b) => b.addEventListener("click", () => finish(b.dataset.ask === "cancel" ? null : b.dataset.ask)));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); finish(null); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) finish(null); });
    dlg.showModal();
    dlg.querySelector('[data-ask="cancel"]').focus();
  });
}

/** 撤销一笔替换；anchor = 当前打开的这笔小票花费。返回 "kept" | "deleted" | null（取消 / 失败） */
export async function undoWithChoice(r, anchor) {
  const items = await liveItems(r, anchor), choice = await askChoice(r, items);
  if (!choice) return null;
  try {
    await Store.restoreSuperseded([r.id]);
    if (choice === "delete" && items.length) await Store.deletePurchases(items.map((p) => p.id));
  } catch (e) { toast(t("撤销失败：{msg}", { msg: e.message })); return null; }
  spendChanged();
  toast(choice === "delete" ? t("已撤销替换，并删除了这张小票的 {n} 项", { n: items.length }) : t("已撤销替换"));
  return choice === "delete" ? "deleted" : "kept";
}
