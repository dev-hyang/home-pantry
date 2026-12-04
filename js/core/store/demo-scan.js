/* 演示模式：录入购物记录（和云端的 scan_batches 同一个意思，存在 db.scan_batches）。 */
import { uid } from "../util.js";

export const demoScan = {
  async addScanBatch(row) { const id = uid(); (this.db.scan_batches ||= []).push({ ...row, id, created_at: new Date().toISOString(), undone_at: null }); this.persist(); return id; },
  async listScanBatches(limit = 30) { return (this.db.scan_batches || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, limit).map((x) => ({ ...x })); },
  async getScanBatch(id) { const b = (this.db.scan_batches || []).find((x) => x.id === id); return b ? { ...b } : null; },
  async updateScanBatch(id, patch) { const b = (this.db.scan_batches || []).find((x) => x.id === id); if (b) Object.assign(b, patch); this.persist(); },
  async findRestockLog(itemId, purchaseId, aroundIso) {
    const t0 = new Date(aroundIso).getTime(), logs = this.db.logs.filter((l) => l.item_id === itemId && l.reason === "restock" && !l.voided_at);
    return logs.find((l) => purchaseId && l.purchase_id === purchaseId) || logs.find((l) => Math.abs(new Date(l.created_at).getTime() - t0) <= 15 * 60e3) || null;
  },
};
