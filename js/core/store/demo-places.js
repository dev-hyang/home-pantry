/* 演示模式（数据存在浏览器里）：房间与点位。和云端同样的方法名。 */
import { uid } from "../util.js";

export const demoPlaces = {
  async listPlaces() { return (this.db.places || []).map((x) => ({ ...x })); },
  async addPlaces(rows) {
    const now = new Date().toISOString(); this.db.places = this.db.places || [];
    for (const r of rows) this.db.places.push({ enabled: true, built_in: false, floor: null, sort: 0, ...r, id: r.id || uid(), created_at: now, updated_at: now });
    this.persist();
  },
  async savePlace(p) {
    const i = (this.db.places || []).findIndex((x) => x.id === p.id); if (i < 0) throw new Error("房间不存在");
    this.db.places[i] = { ...this.db.places[i], ...p, updated_at: new Date().toISOString() }; this.persist();
  },
  async deletePlace(id) {
    const gone = new Set([id, ...(this.db.places || []).filter((x) => x.parent_id === id).map((x) => x.id)]);
    this.db.places = (this.db.places || []).filter((x) => !gone.has(x.id));
    for (const it of [...(this.db.items || []), ...(this.db.assets || [])]) if (gone.has(it.place_id)) it.place_id = null;
    for (const r of this.db.asset_places || []) if (gone.has(r.place_id)) r.place_id = null;   // 设备的位置行：位置变空，数量备注保留（云端是 on delete set null）
    this.db.item_places = (this.db.item_places || []).filter((x) => !gone.has(x.place_id));   // 也放在：随房间 / 点位一起清掉（云端是 on delete cascade）
    this.persist();
  },
};
