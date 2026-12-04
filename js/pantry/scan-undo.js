/* 撤销一次「录入购物」（录入记录里点「撤销这次录入」）。三样可以分别选：
 *   ① 库存扣回：入库的行把加上去的量扣回（优先作废那条入库记录，找不到就记一条「调整」）；退货行加回去
 *   ② 删除这次记的花费
 *   ③ 购物车里被标成「已买到」的恢复成待买
 * 做完记录不删，标成「已撤销」，每一行留下撤销结果。更正之前录的花费、替换对账单整笔这两类不会还原。 */
import { Store } from "../core/store.js";
import { state } from "../core/state.js";
import { normName } from "../core/item-match.js";
import { esc, toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { spendChanged } from "../core/spend-data.js";
import { forgetHistory } from "./scan-history.js";

const isStock = (l) => (l.k === "stock" || l.k === "stock_new") && Number(l.add) && !l.undone;
/** 能撤销的内容概览（弹窗里显示件数） */
export const undoCounts = (lines) => ({ stock: lines.filter(isStock).length, spend: new Set(lines.map((l) => l.p).filter(Boolean)).size, cart: lines.filter((l) => l.c).length, fix: lines.filter((l) => l.k === "fix").length });

async function rollStock(l, batch) {
  const it = (l.i && state.items.find((x) => x.id === l.i)) || state.items.find((x) => normName(x.name) === normName(l.n));   // 新记录都带物品 id；只有旧记录没有 id 时才按名字找
  if (!it) { l.undone = "item-gone"; return; }
  const add = Number(l.add);
  const log = add > 0 && Store.undoReady?.() !== false ? await Store.findRestockLog(it.id, l.p, batch.created_at) : null;
  if (log) await Store.undoRestock(log.id, Math.min(add, Number(log.delta)), 0);
  else await Store.adjust(it.id, -add, "adjust");   // 找不到入库记录 / 退货行：直接按量调整（库存不会扣成负数）
  l.undone = "stock";
}
export async function undoBatch(batch, opt) {
  const lines = (batch.lines || []).map((l) => ({ ...l })), fails = [];
  if (opt.stock) for (const l of lines.filter(isStock)) { try { await rollStock(l, batch); } catch (e) { fails.push(`${l.n}: ${e.message}`); } }
  if (opt.spend) { const ids = [...new Set(lines.map((l) => l.p).filter(Boolean))]; try { if (ids.length) await Store.deletePurchases(ids); spendChanged(); } catch (e) { fails.push(e.message); } }
  if (opt.cart) for (const l of lines.filter((x) => x.c)) { try { await Store.saveShopping({ id: l.c, status: "todo", bought_at: null, amount: null }); } catch (e) { fails.push(`${l.n}: ${e.message}`); } }
  if (fails.length) throw new Error(t("有 {n} 项没撤成：{msg}。已撤的不会重复，可以再试一次。", { n: fails.length, msg: fails.slice(0, 2).join("；") }));
  await Store.updateScanBatch(batch.id, { lines, undone_at: new Date().toISOString(), undone_by: state.user?.id || null });
}
/** 弹确认框；返回 true = 做了（调用方刷新） */
export function openUndoBatch(batch) {
  const c = undoCounts(batch.lines || []);
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog"); dlg.className = "ask-dlg ask-undo-batch"; dlg.setAttribute("aria-labelledby", "askUndoBatch");
    const chk = (name, n, label, hint) => `<label class="check-inline"><input type="checkbox" name="${name}" ${n ? "checked" : "disabled"}><span>${esc(label)}${hint ? `<br><small class="muted">${esc(hint)}</small>` : ""}</span></label>`;
    dlg.innerHTML = `<form class="ask-form" novalidate><h3 id="askUndoBatch">↩ ${esc(t("撤销这次录入"))}</h3>
      <p class="ask-body">${esc(batch.stores || "")} · ${esc(t("入库 {a} 项，只记花费 {b} 项", { a: batch.stocked || 0, b: batch.spend_only || 0 }))}</p>
      <div class="ask-fields">
        ${chk("stock", c.stock, t("库存扣回（{n} 项）", { n: c.stock }), t("新建的物品会保留，只是数量扣回；之后手动改过的数量也会按这次的量扣。"))}
        ${chk("spend", c.spend, t("删除这次记的花费（{n} 笔）", { n: c.spend }))}
        ${chk("cart", c.cart, t("购物车里对应的项恢复成待买（{n} 项）", { n: c.cart }))}
      </div>
      ${c.fix ? `<p class="muted" style="font-size:12.5px">${esc(t("这次还更正了之前录的 {n} 笔花费，撤销不会还原它们。", { n: c.fix }))}</p>` : ""}
      <p class="form-error ask-err" role="alert"></p>
      <div class="ui-acts ask-acts"><button type="button" class="ui-btn" data-tone="ghost" data-ask="cancel">${esc(t("取消"))}</button><button type="submit" class="ui-btn" data-tone="danger-solid">${esc(t("撤销这次录入"))}</button></div></form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector("form"), err = dlg.querySelector(".ask-err"); let done = false;
    const finish = (v) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); const f = form.elements, opt = { stock: f.stock.checked, spend: f.spend.checked, cart: f.cart.checked };
      if (!opt.stock && !opt.spend && !opt.cart) { err.textContent = t("至少勾一项。"); return; }
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true; err.textContent = "";
      try { await undoBatch(batch, opt); forgetHistory(); toast(t("已撤销这次录入")); finish(true); } catch (ex) { btn.disabled = false; err.textContent = ex.message || String(ex); }
    });
    dlg.querySelector('[data-ask="cancel"]').addEventListener("click", () => finish(false));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); finish(false); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) finish(false); });
    dlg.showModal();
  });
}
