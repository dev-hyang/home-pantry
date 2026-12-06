// 生成 supabase/migrations/data_2026-12-06_location_sync.sql（+ _REVERT.sql + 控制台预览）：位置数据一次对齐，以后位置只认 place_id。
// 用法（在 home-pantry 目录）：node scripts/gen-data-location-sync.mjs <快照目录>   快照 = snap_places / snap_props / snap_items / snap_assets .json（从线上库 select 出来）
//   A. 还没有 place_id、只有旧泛称文字的物品（卫生间 / 储物间 / 衣柜 / 厨房 / 厨房柜）：按 121 当时定的对照表补 place_id（只补没归属的）；
//   B. 有 place_id 但 location 文字是改名前的旧快照：文字改成现在的显示名（和应用同一套 placePath，含「1 楼客卫」这类楼层前缀）。
// 主房 G = 房间 / 点位最多的那个房产（现在默认房产没有房间清单，位置都在 Gardenia家）。
// 不删任何数据；只更新 location / place_id（A 里空的 property_id 顺手补成主房）；可重复执行（B 带 is distinct from；A 只动 place_id 为空的行）。
// 撤回：data_2026-12-06_location_sync_REVERT.sql 按 id 把 place_id / location 恢复成迁移前的值。
import { readFileSync, writeFileSync } from "node:fs";
import { placePath } from "../js/core/rooms-logic.js";

const dir = process.argv[2]; if (!dir) throw new Error("用法：node scripts/gen-data-location-sync.mjs <快照目录>");
const snap = (n) => JSON.parse(readFileSync(`${dir}/snap_${n}.json`, "utf8"));
const places = snap("places"), props = snap("props"), items = snap("items"), assets = snap("assets");
const cnt = (id) => places.filter((p) => p.property_id === id).length, G = [...props].sort((x, y) => cnt(y.id) - cnt(x.id))[0], mine = places.filter((p) => p.property_id === G.id);
const room = (k) => mine.find((p) => p.kind === "room" && p.key === k), spot = (rk, sk) => { const r = room(rk); return r && mine.find((p) => p.kind === "spot" && p.parent_id === r.id && p.key === sk); };
const byId = new Map(places.map((p) => [p.id, p])), text = (p) => placePath(p, places, false, (s) => s), q = (s) => `'${String(s).replace(/'/g, "''")}'`;
/** 旧泛称 → [房间 key, 点位 key | null]（和 121 的对照一致，用户当时已定） */
const MAP = { 卫生间: ["bath_primary", null], 储物间: ["storage", null], 衣柜: ["bed_primary", "closet"], 厨房: ["kitchen", null], 厨房柜: ["kitchen", "base_cab"] };

const out = [`-- 130：位置数据一次对齐（见 scripts/gen-data-location-sync.mjs 文件头）。只更新 location / place_id；撤回用 data_2026-12-06_location_sync_REVERT.sql。`, "begin;"], rev = ["begin;"], log = [];
const placeOf = new Map();   // 物品 id → 迁移后的 place（A 补的算上）
let a = 0, b = 0, bAssets = 0;
for (const [old, [rk, sk]] of Object.entries(MAP)) {
  const target = sk ? spot(rk, sk) : room(rk), rows = items.filter((i) => i.location === old && !i.place_id && !i.owner_asset_id && (!i.property_id || i.property_id === G.id));
  if (!rows.length) continue;
  if (!target) throw new Error(`找不到 ${old} 对应的房间 / 点位（${rk}/${sk}）`);
  out.push(`update public.items set place_id = ${q(target.id)}, location = ${q(text(target))}, property_id = coalesce(property_id, ${q(G.id)}) where location = ${q(old)} and place_id is null and owner_asset_id is null and (property_id is null or property_id = ${q(G.id)});   -- ${old} → ${text(target)}（${rows.length} 件）`);
  for (const r of rows) { rev.push(`update public.items set place_id = null, location = ${q(old)}, property_id = ${r.property_id ? q(r.property_id) : "null"} where id = ${q(r.id)};`); placeOf.set(r.id, target); }
  a += rows.length; log.push(`A  ${old} → ${text(target)}：${rows.length} 件`);
}
const sync = (table, rows) => {
  const groups = new Map();
  for (const r of rows) { const p = placeOf.get(r.id) || byId.get(r.place_id); if (!p || placeOf.has(r.id)) continue; const t = text(p); if (r.location === t) continue; const k = `${p.id}|${t}`; (groups.get(k) || groups.set(k, { p, t, rows: [] }).get(k)).rows.push(r); }
  for (const { p, t, rows: rs } of groups.values()) {
    out.push(`update public.${table} set location = ${q(t)} where place_id = ${q(p.id)} and location is distinct from ${q(t)};   -- ${rs.length} 条：${[...new Set(rs.map((r) => r.location))].join(" / ")} → ${t}`);
    for (const r of rs) rev.push(`update public.${table} set location = ${r.location == null ? "null" : q(r.location)} where id = ${q(r.id)};`);
    log.push(`B  ${table}：${[...new Set(rs.map((r) => r.location))].join(" / ")} → ${t}：${rs.length} 条`);
    if (table === "items") b += rs.length; else bAssets += rs.length;
  }
};
sync("items", items); sync("assets", assets);
out.push("commit;"); rev.push("commit;");
writeFileSync("supabase/migrations/data_2026-12-06_location_sync.sql", out.join("\n") + "\n");
writeFileSync("supabase/migrations/data_2026-12-06_location_sync_REVERT.sql", rev.join("\n") + "\n");
console.log(log.join("\n"), `\n合计：A 补 place_id ${a} 件；B 改文字 物品 ${b} 件 / 设备 ${bAssets} 台`);
