/* 云端模式：录入购物记录（迁移 128 的 scan_batches）。记录是附带的：表还没建 / 写失败都不能让入库失败，调用方要 catch。 */
const MISSING = /scan_batches|schema cache|does not exist|could not find/i;
const COLS = "id,created_at,created_by,created_by_name,stores,purchased_on,receipts,record,stocked,spend_only,new_items,total,currency,lines,undone_at";

export const cloudScan = {
  async addScanBatch(row) {
    const r = await this.sb.from("scan_batches").insert({ ...row, household_id: this.hid }).select("id").single();
    if (r.error) throw new Error(r.error.message);
    return r.data.id;
  },
  /** 最近的录入记录（新的在前）；没有表 = 空 */
  async listScanBatches(limit = 30) {
    const r = await this.sb.from("scan_batches").select(COLS).eq("household_id", this.hid).order("created_at", { ascending: false }).limit(limit);
    if (r.error) { if (MISSING.test(r.error.message || "")) return []; throw new Error(r.error.message); }
    return r.data || [];
  },
  async getScanBatch(id) {
    const r = await this.sb.from("scan_batches").select(COLS).eq("id", id).maybeSingle();
    if (r.error) throw new Error(r.error.message);
    return r.data || null;
  },
  /** 撤销后回写：lines（每行的撤销结果）+ undone_at / undone_by */
  async updateScanBatch(id, patch) { this.must(await this.sb.from("scan_batches").update(patch).eq("id", id)); },
  /** 这次入库对应的那条 restock 日志（没作废的）：优先按花费 id，其次按「同一物品、批次时间前后 15 分钟内」找 */
  async findRestockLog(itemId, purchaseId, aroundIso) {
    const t0 = new Date(aroundIso).getTime(), lo = new Date(t0 - 15 * 60e3).toISOString(), hi = new Date(t0 + 15 * 60e3).toISOString();
    if (purchaseId) {
      const r = await this.sb.from("stock_logs").select("id,delta").eq("household_id", this.hid).eq("item_id", itemId).eq("purchase_id", purchaseId).eq("reason", "restock").is("voided_at", null).limit(1);
      if (!r.error && r.data?.length) return r.data[0];
    }
    const r = await this.sb.from("stock_logs").select("id,delta").eq("household_id", this.hid).eq("item_id", itemId).eq("reason", "restock").is("voided_at", null).gte("created_at", lo).lte("created_at", hi).order("created_at", { ascending: false }).limit(1);
    return !r.error && r.data?.length ? r.data[0] : null;
  },
};
