// 生成 supabase/migrations/121_places_backfill.sql + 121_preview.sql：把已有物品 / 设备的旧「位置文字」对应到房间 / 点位，并默认挂到主房产（车内 → 车辆）。
// 用法（在 home-pantry 目录）：node scripts/gen-121.mjs <快照目录>   快照 = snap_places.json / snap_props.json / snap_assets.json / snap_veh.json（从线上库只读导出）
// 对照表 MAP：第 4 项 = 是否还需要用户拍板；2026-11-30 用户已定：冷冻 → 地下室冷冻柜、常温 → 食品储藏柜、卧室 → 主卧、衣柜 → 主卧衣柜、卫生间 → 主卫、儿童房 → 2 楼次卧 1。
// 只给还没有 place_id 的物品写；已有归属（property_id / owner_asset_id）的不改；location 文字同时改成「房间 · 点位」（旧页面、筛选照样读得到）。不删任何数据。
import { readFileSync, writeFileSync } from "node:fs";
import { placePath } from "../js/core/rooms-logic.js";

const dir = process.argv[2]; if (!dir) throw new Error("用法：node scripts/gen-121.mjs <快照目录>");
const snap = (n) => JSON.parse(readFileSync(`${dir}/snap_${n}.json`, "utf8"));
const places = snap("places"), props = snap("props"), assets = snap("assets"), veh = snap("veh");
const G = props.find((p) => p.is_default) || props[0];
const mine = places.filter((p) => p.property_id === G.id);
const room = (key) => mine.find((p) => p.kind === "room" && p.key === key);
const spot = (rk, sk) => { const r = room(rk); return r && mine.find((p) => p.kind === "spot" && p.parent_id === r.id && p.key === sk); };
const target = (rk, sk) => (sk ? spot(rk, sk) : room(rk));
const text = (p) => placePath(p, mine, false, (s) => s);

/** [旧位置文字, 房间 key, 点位 key | null, 是否需要用户拍板, 说明] */
const MAP = [
  ["冷藏", "kitchen", "fridge", false, "食品冷藏 → 厨房 · 冰箱冷藏"],
  ["冷冻", "basement", "freezer", false, "冷冻食品 → 地下室 · 冷冻柜（你的决定：先全放地下室冷柜）"],
  ["常温", "kitchen", "pantry_cab", false, "常温 → 厨房 · 食品储藏柜（你的决定）"],
  ["厨房柜", "kitchen", "base_cab", false, "厨房柜 → 厨房 · 下橱柜（要细分上柜 / 水槽下再改）"],
  ["厨房", "kitchen", null, false, "厨房"],
  ["储物间", "storage", null, false, "储物间"],
  ["衣柜", "bed_primary", "closet", false, "衣柜 → 主卧 · 衣柜（你的决定）"],
  ["卧室", "bed_primary", null, false, "卧室 → 主卧（你的决定）"],
  ["儿童房", "bed_f2_1", null, false, "儿童房 → 2 楼次卧 1（你的决定）"],
  ["卫生间", "bath_primary", null, false, "卫生间 → 主卫（你的决定）"],
  ["车库", "garage", null, false, "车库"],
  ["地下室", "basement", null, false, "地下室"],
  ["工具间", "garage", "tool_wall", false, "工具间 → 车库 · 工具墙（你家没有独立工具间）"],
  ["书房", "study", null, false, "书房"],
  ["客厅", "living", null, false, "客厅"],
];
/** 设备：旧位置文字 / 设备类型 → 房间。type 对应设备档案的类型 id；只填明显的 */
const ASSET_BY_LOC = [["常温", "kitchen", null], ["车库", "garage", null], ["地下室", "basement", null], ["书房", "study", null], ["客厅", "living", null], ["阳台", "patio", null]];
const ASSET_BY_TYPE = [[["microwave", "range", "dishwasher", "range_hood", "garbage_disposal", "refrigerator"], "kitchen"], [["washer", "dryer"], "laundry"], [["furnace", "water_heater", "sump_pump", "humidifier", "ejector_pump", "pressure_tank", "prv"], "basement"]];

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const uuid = () => crypto.randomUUID();
const rows = MAP.map(([loc, rk, sk, decide, note]) => { const p = target(rk, sk); if (!p) throw new Error(`找不到 ${rk}/${sk}`); return { loc, p, decide, note, text: text(p) }; });

// 车辆「车内」：线上库里车辆还没有房间时一并建好
const v = veh[0], haveCabin = v && places.some((p) => p.asset_id === v.id);
const cabinId = uuid(), cabin = v && !haveCabin ? { id: cabinId, spots: ["后备箱", "手套箱", "座椅下", "车门储物格", "中控储物"] } : null;
const vehicleRoom = v ? (haveCabin ? places.find((p) => p.asset_id === v.id && p.kind === "room") : null) : null;
const vehicleRoomId = vehicleRoom?.id || cabin?.id;

const upd = rows.map((r) => `  update public.items i set place_id = ${q(r.p.id)}, location = ${q(r.text)}, property_id = coalesce(i.property_id, ${q(G.id)}) where i.location = ${q(r.loc)} and i.place_id is null and i.owner_asset_id is null and (i.property_id is null or i.property_id = ${q(G.id)});   -- ${r.note}`).join("\n");
const vehSql = v ? `
  -- 车辆「车内」${cabin ? `（还没有房间，先建房间和点位）\n  insert into public.places (id, household_id, asset_id, kind, type, key, name, name_en, sort, enabled)\n    select ${q(cabin.id)}, a.household_id, a.id, 'room', 'cabin', 'cabin', '车内', 'Inside the car', 0, true from public.assets a where a.id = ${q(v.id)} on conflict do nothing;\n${cabin.spots.map((s, i) => `  insert into public.places (id, household_id, asset_id, parent_id, kind, key, name, built_in, sort, enabled)\n    select ${q(uuid())}, a.household_id, a.id, ${q(cabin.id)}, 'spot', ${q(["trunk", "glovebox", "under_seat", "door_pocket", "console"][i])}, ${q(s)}, false, ${i}, true from public.assets a where a.id = ${q(v.id)} on conflict do nothing;`).join("\n")}\n` : "\n"}  update public.items i set owner_asset_id = ${q(v.id)}, property_id = null, place_id = ${q(vehicleRoomId)}, location = '车内' where i.location = '车内' and i.place_id is null and i.owner_asset_id is null;` : "";
const assetLoc = ASSET_BY_LOC.map(([loc, rk]) => { const p = room(rk); return p ? `  update public.assets a set place_id = ${q(p.id)}, location = ${q(text(p))} where a.kind <> 'vehicle' and a.property_id = ${q(G.id)} and a.place_id is null and a.location = ${q(loc)};` : ""; }).filter(Boolean).join("\n");
const assetType = ASSET_BY_TYPE.map(([types, rk]) => { const p = room(rk); return p ? `  update public.assets a set place_id = ${q(p.id)}, location = ${q(text(p))} where a.kind <> 'vehicle' and a.property_id = ${q(G.id)} and a.place_id is null and (a.location is null or a.location = '') and a.type in (${types.map(q).join(", ")});` : ""; }).filter(Boolean).join("\n");

const head = `-- 121 已有物品 / 设备的位置对应到房间 / 点位（2026-11-30，位置重构，设计见 docs/design-places.md）
--   · 物品：旧「位置文字」（冷藏、厨房柜、储物间……）按对照表对应到 ${G.name} 的房间 / 点位，写 place_id，location 文字同步改成「房间 · 点位」；
--     没有归属的物品默认挂到 ${G.name}（property_id），「车内」挂到车辆 ${v?.name || ""}（owner_asset_id）。已有归属的不改。
--   · 设备：旧位置文字 / 设备类型对应到房间（微波炉 → 厨房、洗衣机 → 洗衣房……），只填明显的，其余留空。
--   · 不删任何数据；只对还没有 place_id 的行写；只跑一次（表注释记着）。前置：120。生成：scripts/gen-121.mjs。
--   撤回：update public.items set place_id = null where place_id is not null;（location 旧文字请从迁移前的快照恢复）
`;
const body = `do $$
begin
  if exists (select 1 from pg_catalog.pg_description d join pg_catalog.pg_class c on c.oid = d.objoid
              where c.relname = 'items' and d.objsubid = 0 and d.description like '%places backfill 121 done%') then return; end if;
${upd}${vehSql}
  -- 其余没有归属的物品也挂到 ${G.name}
  update public.items i set property_id = ${q(G.id)} where i.property_id is null and i.owner_asset_id is null;
${assetLoc}
${assetType}
  execute format('comment on table public.items is %L', coalesce(obj_description('public.items'::regclass, 'pg_class'), '') || '; places backfill 121 done');
end $$;
`;
const values = rows.map((r) => `    (${q(r.loc)}, ${q(r.text)}, ${r.decide})`).join(",\n");
const preview = `-- 121 预览（只读）：每个旧位置会对应到哪里、多少件物品；decide = true 的是需要你拍板的去向。
with m(loc, target, decide) as (values
${values}
)
select m.loc as "旧位置", m.target as "对应到", m.decide as "需要你定", count(i.id) as "物品数"
  from m left join public.items i on i.location = m.loc and i.place_id is null and i.owner_asset_id is null
 group by 1, 2, 3 order by 3 desc, 4 desc;
`;
writeFileSync(new URL("../supabase/migrations/121_places_backfill.sql", import.meta.url), head + body);
writeFileSync(new URL("../supabase/migrations/121_preview.sql", import.meta.url), preview);
const sp = new URL("../supabase/schema.sql", import.meta.url); let s = readFileSync(sp, "utf8"); const nl = s.includes("\r\n") ? "\r\n" : "\n";
if (!s.includes("--   121  121：")) s = s.replace(/(--   120  120：[^\r\n]*\r?\n)/, (m) => m + "--   121  121：已有物品 / 设备的位置对应到房间 / 点位，物品默认挂到主房产（位置重构，scripts/gen-121.mjs 生成）" + nl);
const mark = "-- ───────────── 迁移 121：位置对应到房间 / 点位 ─────────────";
const at = s.indexOf(mark); if (at >= 0) s = s.slice(0, at).replace(/\s+$/, "") + nl;
s = s.replace(/\s+$/, "") + nl + nl + mark + nl + (head + body).replace(/\r?\n/g, nl); writeFileSync(sp, s);
console.log(`121: ${rows.length} 个旧位置 → 对应表；其中 ${rows.filter((r) => r.decide).length} 个需要用户拍板`);
