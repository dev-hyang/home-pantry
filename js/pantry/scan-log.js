/* 录入购物记录（迁移 128 的 scan_batches）：确认入库时逐行记下「入库了什么、只记了花费什么」，
 * 给「录入记录」列表看，也给「撤销这次录入」用。记录是附带的：写不进去不能让入库失败（调用方 catch）。
 * kind：stock 入库到已有物品 · stock_new 新建物品并入库 · spend 只记花费 · fee 费用行（税 / 运费等） · fix 更正之前录的那一笔花费 */
import { Store } from "../core/store.js";
import { myName } from "../settings/family-lite.js";
import { forgetHistory } from "./scan-history.js";

const r2 = (v) => Math.round(v * 100) / 100;
/** 一行的记录。add = 实际加到库存的量（物品单位，退货为负）；cartId = 顺手标成「已买到」的购物车项 */
export function lineOf(x, kind, { item = null, purchaseId = null, add = null, cartId = null } = {}) {
  const spend = kind === "spend" || kind === "fee";   // 只记花费 / 费用行没有「数量」，不显示
  return { n: x.name, q: spend ? null : x.qty || null, u: spend ? null : x.unit || null, a: x.amount ?? null, s: x.store || null, k: kind, i: item?.id || null, p: purchaseId || null, add, c: cartId || null };
}
/** 汇总成 scan_batches 一行 */
export function batchRow(lines, { boxes, record, currency }) {
  const stores = [...new Set(lines.map((l) => l.s).filter(Boolean))], dates = boxes.map((b) => b.date).filter(Boolean).sort();
  const total = lines.reduce((s, l) => s + (l.k === "fix" ? 0 : l.a || 0), 0);
  return { created_by_name: myName() || null, stores: stores.join(" · ").slice(0, 200) || null, purchased_on: dates[0] || null, receipts: Math.max(1, boxes.length), record,
    stocked: lines.filter((l) => l.k === "stock" || l.k === "stock_new").length, spend_only: lines.filter((l) => l.k === "spend" || l.k === "fee").length,
    new_items: lines.filter((l) => l.k === "stock_new").length, total: record === "stock" ? null : r2(total), currency, lines };
}
export async function saveBatch(lines, meta) {
  if (!lines.length) return null;
  if (meta.record === "stock") lines.forEach((l) => { l.a = null; });   // 只入库没有记花费，金额不显示
  try { const id = await Store.addScanBatch(batchRow(lines, meta)); forgetHistory(); return id; } catch (e) { console.warn("[scan batch]", e.message); return null; }
}
