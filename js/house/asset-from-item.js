/* 「家居耐用品 → 设备档案」升级时的自动带入：物品本身只有名称、位置、备注，没有品牌 / 型号 / 价格；
 * 价格和购买日期从记在这件物品上的最早一笔花费里取（读回来后，只在这两栏用户还没填 / 改过时才填）。 */
import { Store } from "../core/store.js";
import { localDay } from "../core/spend-data.js";
import { unitPrice } from "../pantry/item-spend-lib.js";

/** 最早一笔金额 > 0 的花费（退款不算）；没有返回 null */
export const firstBuy = (rows) => (rows || []).filter((p) => Number(p.amount) > 0 && p.purchased_at).sort((a, b) => String(a.purchased_at).localeCompare(String(b.purchased_at)))[0] || null;
/** 这笔花费里一件的价格：数量 > 1 取单价，否则取金额 */
export const buyPrice = (p) => unitPrice(p) ?? Number(p.amount);

/** 表单画好后调用（表单页不会因后台数据重画，所以直接改输入框）；成功填了就把表单里的 [data-from-buy] 提示显示出来 */
export function fillFromItemPurchases(itemId) {
  if (!itemId) return;
  setTimeout(async () => {
    const f = document.getElementById("assetForm"); if (!f) return;
    const price0 = f.elements.purchase_price?.value, date0 = f.elements.installed_on?.value;
    let rows = [];
    try { rows = await Store.itemPurchases(itemId, 200); } catch { return; }
    const p = firstBuy(rows), form = document.getElementById("assetForm"); if (!p || !form) return;
    let n = 0;
    const price = form.elements.purchase_price, date = form.elements.installed_on;
    if (price && !price.value && price.value === price0) { price.value = String(buyPrice(p)); n++; }
    if (date && !date.value && date.value === date0) { date.value = localDay(p.purchased_at); n++; }
    if (n) form.querySelector("[data-from-buy]")?.removeAttribute("hidden");
  }, 0);
}
