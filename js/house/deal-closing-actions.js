/* Closing statement 页的操作：添加 / 删除一行、改去向、保存单据合计、「也录对方那一栏」开关。事件按 .closing-page 圈住，改完存库再重读重画。 */
import { toast, todayISO } from "../core/util.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { Store } from "../core/store.js";
import { render } from "../app/render.js";
import { closingOf, closingUi, reloadClosing } from "./deal-closing.js";
import { guessBucket, summarize } from "./closing-lib.js";

const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const numOrNull = (v) => (v == null || String(v).trim() === "" ? null : r2(v));
const dealOf = (el) => el.closest(".closing-page")?.dataset.deal;
const run = async (p) => { try { await p; await reloadClosing(); } catch (e) { toast(t("保存失败：{msg}", { msg: e.message })); } };

/** 添加一行：描述和大于 0 的金额必填；去向选「自动判断」就按描述猜（自己那一栏）；对方栏恒为「历史参考」 */
async function addItem(f) {
  const fd = new FormData(f), deal_id = f.dataset.closingItem, label = String(fd.get("label") || "").trim().slice(0, 120), amount = r2(fd.get("amount"));
  const err = f.querySelector(".tax-item-err");
  if (!label || !(amount > 0)) { if (err) err.textContent = t("请填「内容」和大于 0 的「金额」。"); (label ? f.elements.amount : f.elements.label).focus(); return; }
  const side = fd.get("side") === "buyer" ? "buyer" : "seller", sort = Math.max(0, ...closingOf({ id: deal_id }).items.map((x) => +x.sort || 0)) + 1;
  closingUi.add = false;
  await run(Store.saveClosingItem({ deal_id, side, section: String(fd.get("section") || "misc"), label, amount, direction: fd.get("direction") === "credit" ? "credit" : "debit",
    bucket: side === "buyer" ? "ref" : String(fd.get("bucket") || "") || guessBucket(label), on_date: String(fd.get("on_date") || "") || null, sort, note: null }));
}
/** 保存单据合计：表单有两个（卖方 + 单据类型、买方），只改表单里有的项，另一个表单里的值保留 */
async function saveHead(f) {
  const id = f.dataset.closingHead, h = { ...closingOf({ id }).head };
  for (const [k, v] of new FormData(f).entries()) h[k] = k === "form_type" ? String(v || "") || null : numOrNull(v);
  closingUi.editHead = false;   // 保存后回到只读显示
  await run(Store.saveClosingHead(id, h)); toast(t("已保存"));
}
/** ⋯ 菜单「把到手现金记到收入账本」：打开收入的「记一笔」表单，预填日期（交割日，不晚于今天）、金额（单据上的到手现金，没填就用按明细算的）、类型「卖房所得」、关联房产、付款方（产权公司）；你核对后自己保存 */
async function recordIncome(dealId) {
  const deal = (state.deals || []).find((d) => d.id === dealId); if (!deal) return;
  const { items, head } = closingOf(deal), cash = head.cash_to_seller ?? summarize(items, { price: deal.price }).computedDue, today = todayISO();
  const [{ inc }, { incFormHref }] = await Promise.all([import("../income/logic.js"), import("../income/shared.js")]);
  const I = inc(); I.scanOpen = false;
  I.form = { rec: { received_on: deal.closing_on && deal.closing_on <= today ? deal.closing_on : today, amount: cash > 0 ? cash : undefined, kind: "property_sale", property_id: deal.property_id,
    source_name: deal.title_company || undefined, notes: t("卖房到手现金（Closing statement）") } };
  location.hash = incFormHref("new");
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const inc = e.target.closest?.('[data-action="closing-income"]'); if (inc && inc.closest(".closing-page")) { e.preventDefault(); inc.closest("details")?.removeAttribute("open"); return recordIncome(inc.dataset.deal); }
    const el = e.target.closest?.("[data-closing-add], [data-closing-add-cancel], [data-closing-del], [data-closing-faq], [data-closing-edit-head], [data-closing-edit-cancel]"); if (!el || !el.closest(".closing-page")) return;
    if ("closingEditHead" in el.dataset) { closingUi.editHead = true; return render(false); }
    if ("closingEditCancel" in el.dataset) { closingUi.editHead = false; return render(false); }
    if ("closingFaq" in el.dataset) { const d = el.closest(".closing-page").querySelector(".closing-faq"); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } return; }   // 展开底部的说明并滚过去（不重画，正在填的表单不丢）
    if ("closingAdd" in el.dataset) { closingUi.add = el.dataset.closingAdd === "buyer" ? "buyer" : "seller"; return render(false); }
    if ("closingAddCancel" in el.dataset) { closingUi.add = false; return render(false); }
    run(Store.deleteClosingItem(el.dataset.closingDel));
  });
  document.addEventListener("change", (e) => {
    const el = e.target; if (!el.closest?.(".closing-page")) return;
    if ("closingBuyerTotals" in el.dataset) { const f = el.closest(".closing-page").querySelector(".closing-buyer-fields"); if (f) f.hidden = !el.checked; return; }   // 勾上才展开对方栏的合计（不重画，别的表单里没保存的输入不丢）
    if (el.dataset.closingBucket) {   // 改一行的去向（自动分类猜错时）
      const it = closingOf({ id: dealOf(el) }).items.find((x) => x.id === el.dataset.closingBucket); if (it) run(Store.saveClosingItem({ ...it, bucket: el.value }));
    }
  });
  document.addEventListener("toggle", (e) => { const d = e.target, k = d?.dataset?.closingOpen; if (k && d.closest(".closing-page")) closingUi.open[k] = d.open; }, true);   // 折叠区展开 / 收起：记住，重画不会收起
  document.addEventListener("submit", (e) => {
    const f = e.target; if (!f?.closest?.(".closing-page")) return;
    if (f.dataset.closingItem) { e.preventDefault(); addItem(f); } else if (f.dataset.closingHead) { e.preventDefault(); saveHead(f); }
  });
}
