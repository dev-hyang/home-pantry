/* Closing statement 页的操作：添加 / 删除一行、改去向、保存单据合计、「也录对方那一栏」开关。事件按 .closing-page 圈住，改完存库再重读重画。 */
import { toast } from "../core/util.js";
import { t } from "../core/i18n.js";
import { Store } from "../core/store.js";
import { render } from "../app/render.js";
import { closingOf, closingUi, reloadClosing } from "./deal-closing.js";
import { guessBucket } from "./closing-lib.js";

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
async function saveHead(f) {
  const fd = new FormData(f), h = { form_type: String(fd.get("form_type") || "") || null, note: null };
  for (const k of ["seller_debits", "seller_credits", "cash_to_seller", "buyer_debits", "buyer_credits", "buyer_cash"]) h[k] = numOrNull(fd.get(k));
  await run(Store.saveClosingHead(f.dataset.closingHead, h)); toast(t("已保存"));
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-closing-add], [data-closing-add-cancel], [data-closing-del]"); if (!el || !el.closest(".closing-page")) return;
    if ("closingAdd" in el.dataset) { closingUi.add = true; return render(false); }
    if ("closingAddCancel" in el.dataset) { closingUi.add = false; return render(false); }
    run(Store.deleteClosingItem(el.dataset.closingDel));
  });
  document.addEventListener("change", (e) => {
    const el = e.target; if (!el.closest?.(".closing-page")) return;
    if ("closingOther" in el.dataset) { closingUi.other = el.checked; return render(false); }
    if (el.dataset.closingBucket) {   // 改一行的去向（自动分类猜错时）
      const it = closingOf({ id: dealOf(el) }).items.find((x) => x.id === el.dataset.closingBucket); if (it) run(Store.saveClosingItem({ ...it, bucket: el.value }));
    }
  });
  document.addEventListener("submit", (e) => {
    const f = e.target; if (!f?.closest?.(".closing-page")) return;
    if (f.dataset.closingItem) { e.preventDefault(); addItem(f); } else if (f.dataset.closingHead) { e.preventDefault(); saveHead(f); }
  });
}
