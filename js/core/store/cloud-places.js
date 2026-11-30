/* 云端模式：房间与点位（places，迁移 120）。房间 parent_id 为空，点位挂在房间下；id 由前端生成，所以房间和它的点位可以一次写入。 */
import { state } from "../state.js";

const FIELDS = ["id", "property_id", "asset_id", "parent_id", "kind", "type", "key", "name", "name_en", "floor", "built_in", "enabled", "sort"];
const pickPlace = (p) => Object.fromEntries(FIELDS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
/** 批量插入时每一行的键必须一样（PostgREST 把缺的键当成 NULL，not null 的列会报错）：补全默认值再写 */
const DEFAULTS = { property_id: null, asset_id: null, parent_id: null, type: null, key: null, name_en: null, floor: null, built_in: false, enabled: true, sort: 0 };
const fullRow = (p) => ({ ...DEFAULTS, ...pickPlace(p) });

export const cloudPlaces = {
  async listPlaces() { return this.must(await this.sb.from("places").select("*").eq("household_id", this.hid).order("sort").order("id")); },
  /** 一次写入多行（新房间 + 它们的点位）；已存在的 id / key 由库里的唯一索引拦住 */
  async addPlaces(rows) {
    if (!rows.length) return;
    this.must(await this.sb.from("places").insert(rows.map((r) => ({ ...fullRow(r), household_id: this.hid, updated_by: state.user.id }))));
  },
  async savePlace(p) { this.must(await this.sb.from("places").update({ ...pickPlace(p), id: undefined, updated_by: state.user.id }).eq("id", p.id)); },
  async deletePlace(id) { this.must(await this.sb.from("places").delete().eq("id", id)); },   // 点位随房间一起删（on delete cascade）；物品的 place_id 置空
};
