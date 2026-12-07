/* 房间清单的生成与对照（2026-11-30.9，位置重构）：按「地区 + 房型 + 几房几卫 + 设施」算出一套房产该有哪些房间、每个房间默认有哪些点位。
 * 纯函数、不依赖界面和数据库（Node 测试直接引用）；模板在 rooms-data.js。
 *   planRooms  —— 房屋资料 → 房间清单（不含用户改名、停用；只是「应该有哪些」）
 *   diffPlaces —— 已存的房间 / 点位 与 清单对照：该新增哪些（不删、不覆盖用户改过的）；清单里不再有的只列出来，让用户自己决定停用
 *   placeLabel —— 显示名：同类房间在不同楼层时加楼层前缀（1 楼客卫 / 2 楼客卫），用户改过的名字原样显示 */
import { ROOM_TYPES } from "./rooms-data.js";
import { ATTIC_FINISH, BASEMENT_FINISH, FLOOR_ATTIC, FLOOR_BASEMENT, floorPrefix, levelCount, levelTag, livingLevels } from "./rooms-levels.js";

/** 房屋资料里没填「房间构成」时的默认值（按地区 + 房型）：不填也有一份合理的清单 */
export function defaultLayout(region = "na", houseType = "sfh") {
  if (region === "cn") return { beds: 3, baths: 2, half_baths: 0, floors: 1, dining: true, nook: false, family: false, study: true, laundry: false, mudroom: true, attic: false, storage: false, balcony: true, storage_unit: false, walk_in: false };
  if (houseType === "sfh") return { beds: 3, baths: 2, half_baths: 1, floors: 2, dining: true, nook: false, family: true, study: true, laundry: true, mudroom: true, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: true };
  if (houseType === "townhome") return { beds: 3, baths: 2, half_baths: 1, floors: 2, dining: true, nook: false, family: false, study: false, laundry: true, mudroom: false, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: false };
  return { beds: 2, baths: 2, half_baths: 0, floors: 1, dining: true, nook: false, family: false, study: false, laundry: true, mudroom: false, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: false };
}

const num = (v, d, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
/** 同一个字段用户填了就用用户的，没填的用默认值。features（可选）= 房屋资料里勾的设施：有「地下室」且装修过（部分 / 全装修），地下室算一层；阁楼装修成能住人的也算一层 */
export const layoutOf = (layout, region, houseType, features) => {
  const d = defaultLayout(region, houseType), l = layout || {}, out = { ...d };
  for (const k of Object.keys(d)) if (l[k] !== undefined && l[k] !== null && l[k] !== "") out[k] = l[k];
  out.beds = num(out.beds, d.beds, 0, 12); out.baths = num(out.baths, d.baths, 0, 12); out.half_baths = num(out.half_baths, d.half_baths, 0, 6); out.floors = num(out.floors, d.floors, 1, 6);
  out.basement_finish = BASEMENT_FINISH.includes(l.basement_finish) ? l.basement_finish : "unfinished";
  out.attic_finish = ATTIC_FINISH.includes(l.attic_finish) ? l.attic_finish : "storage";
  const lv = livingLevels(out, features);
  // 每层分布（每层几间卧室 / 几个全卫 / 几个半卫 + 主卧在几楼）：总层数 ≥ 2 且填过才有；有了就以它为准，总数 = 各层之和（含住人的地下室 / 阁楼）
  const cell = (c) => ({ beds: num(c?.beds, 0, 0, 12), baths: num(c?.baths, 0, 0, 12), half_baths: num(c?.half_baths, 0, 0, 6) });
  const fp = Array.isArray(l.floor_plan) && levelCount(out, lv) >= 2 ? Array.from({ length: out.floors }, (_, i) => cell(l.floor_plan[i])) : null;
  if (fp) {
    const extra = [...(lv.basement ? [{ floor: FLOOR_BASEMENT, ...cell(l.basement_plan) }] : []), ...(lv.attic ? [{ floor: FLOOR_ATTIC, ...cell(l.attic_plan) }] : [])];
    const all = [...fp, ...extra], sum = (k) => all.reduce((n, f) => n + f[k], 0);
    out.floor_plan = fp; out.extra_levels = extra; out.beds = sum("beds"); out.baths = sum("baths"); out.half_baths = sum("half_baths");
    const pf = num(l.primary_floor, 0, 0, out.floors), best = fp.reduce((b, f, i) => (f.beds >= (fp[b]?.beds ?? -1) ? i : b), 0) + 1;   // 没指定主卧楼层：卧室最多的那层（一样多取高的）
    out.primary_floor = pf >= 1 && fp[pf - 1].beds > 0 ? pf : best;
    if (!fp.some((f) => f.beds > 0) && extra.some((f) => f.beds > 0)) out.primary_floor = extra.reduce((b, f) => (f.beds > b.beds ? f : b)).floor;   // 地上层都没有卧室：主卧放在卧室最多的地下室 / 阁楼
  } else { delete out.floor_plan; delete out.primary_floor; out.extra_levels = []; }
  return out;
};

/** 没有每层分布时的建议：一楼放 1 间卧室（4 间以上）/ 1 个全卫（3 个以上）/ 所有半卫，其余放二楼；界面里预填，用户再改 */
export function splitFloors(L) {
  const F = Math.max(2, L.floors || 2), fp = Array.from({ length: F }, () => ({ beds: 0, baths: 0, half_baths: 0 }));
  const gBeds = L.beds >= 4 ? 1 : 0, gBaths = L.baths >= 3 ? 1 : 0;
  fp[0] = { beds: gBeds, baths: gBaths, half_baths: L.half_baths || 0 }; fp[1] = { beds: L.beds - gBeds, baths: L.baths - gBaths, half_baths: 0 };
  return fp;
}

const spotsOf = (type, region, extra = {}) => (ROOM_TYPES[type]?.spots || [])
  .filter((s) => (s.region === "both" || s.region === region) && (s.id !== "walk_in" || extra.walkIn))
  .map((s) => ({ key: s.id, name: s.zh, en: s.en, builtIn: s.builtIn }));

/** 第 i 个（共 n 个）：n = 1 不编号，n > 1 编号 */
const numbered = (zh, en, i, n) => (n > 1 ? { name: `${zh} ${i}`, en: `${en} ${i}` } : { name: zh, en });

/** 房间清单：[{ key, type, name, en, group, sort, spots: [{ key, name, en, builtIn }] }]。features = 房屋资料里勾的设施 id（basement / garage / lawn / deck） */
export function planRooms({ region = "na", houseType = "sfh", features = [], layout = null } = {}) {
  const L = layoutOf(layout, region, houseType, features), lv = livingLevels(L, features), has = (f) => features.includes(f), rooms = [];
  const add = (key, type, nm, extra) => rooms.push({ key, type, name: nm.name, en: nm.en, group: ROOM_TYPES[type].group, floor: extra?.floor ?? null, sort: rooms.length, spots: spotsOf(type, region, extra) });
  const T = (type) => ({ name: ROOM_TYPES[type].zh, en: ROOM_TYPES[type].en });
  add("kitchen", "kitchen", T("kitchen")); add("living", "living", T("living"));
  if (L.dining) add("dining", "dining", T("dining"));
  if (L.nook) add("nook", "nook", T("nook"));
  if (L.family) add("family", "family", T("family"));
  if (L.study) add("study", "study", T("study"));
  if (L.floor_plan) planByFloor(L, region, add, T);   // 每层分布：房间自带楼层
  else if (L.beds >= 1) {   // 卧室：1 间叫「卧室」，多间 = 主卧 + 次卧（次卧多于 1 间时编号）
    add("bed_primary", "bedroom", L.beds === 1 ? T("bedroom") : { name: "主卧", en: "Primary bedroom" }, { walkIn: L.walk_in });
    for (let i = 1; i < L.beds; i++) add(`bed${i + 1}`, "bedroom", L.beds - 1 > 1 ? { name: `次卧 ${i}`, en: `Bedroom ${i + 1}` } : { name: "次卧", en: "Bedroom 2" });
  }
  const fullBaths = L.baths, halves = L.half_baths;
  if (L.floor_plan) { /* 卫生间已在 planByFloor 里生成 */ }
  else if (fullBaths === 1 && halves === 0) add("bath_primary", "bath", region === "cn" ? { name: "卫生间", en: "Bathroom" } : T("bath"));
  else {
    if (fullBaths >= 1) add("bath_primary", "bath", { name: "主卫", en: "Primary bath" });
    for (let i = 1; i < fullBaths; i++) add(`bath_guest${i}`, "bath", numbered("客卫", "Guest bath", i, fullBaths - 1));
    for (let i = 1; i <= halves; i++) add(`bath_half${i}`, "bath", numbered("半卫", "Half bath", i, halves));
  }
  if (L.laundry) add("laundry", "laundry", T("laundry"));
  if (L.mudroom) add("mudroom", "mudroom", T("mudroom"));
  if (L.floors >= 2 || lv.basement || lv.attic) add("stairs", "stairs", T("stairs"));
  if (L.storage) add("storage", "storage", T("storage"));
  if (L.storage_unit) add("storage_unit", "storage_unit", T("storage_unit"));
  if (L.attic && !lv.attic) add("attic", "attic", T("attic"));   // 阁楼装修成能住人的：住人的房间在每层分布里，不再单独生成储物的阁楼
  if (has("basement")) add("basement", "basement", T("basement"), lv.basement ? { floor: FLOOR_BASEMENT } : undefined);   // 部分 / 全装修也留一个小的设备储物间（楼层 = 地下室）
  if (L.balcony) add("balcony", "balcony", T("balcony"));
  if (has("garage")) add("garage", "garage", T("garage"));
  if (has("lawn")) add("yard", "yard", T("yard"));
  if (has("deck")) add("patio", "patio", T("patio"));
  if (houseType === "sfh" || houseType === "townhome") add("exterior", "exterior", T("exterior"));   // 外墙面是整栋房子的，不挂在某个房间里
  return rooms;
}

/** 每层分布：主卧在 primary_floor；各层的次卧 / 客卫 / 半卫在本层内编号（一层只有一间就不编号），房间带 floor，显示名由 placeLabel 加「1 楼」「地下室」前缀。
 *  层 = 地上 1…N + 住人的地下室（floor -1）/ 阁楼（floor 10）；房间 key 里地下室记 b、阁楼记 a（key 不能有减号） */
function planByFloor(L, region, add, T) {
  const levels = [...L.floor_plan.map((f, i) => ({ ...f, floor: i + 1 })), ...(L.extra_levels || [])], pf = L.primary_floor;
  if (L.beds >= 1) add("bed_primary", "bedroom", L.beds === 1 ? T("bedroom") : { name: "主卧", en: "Primary bedroom" }, { walkIn: L.walk_in, floor: pf });
  for (const f of levels) {
    const tag = levelTag(f.floor), others = f.beds - (f.floor === pf && L.beds >= 1 ? 1 : 0);
    for (let k = 1; k <= others; k++) add(`bed_f${tag}_${k}`, "bedroom", numbered("次卧", "Bedroom", k, others), { floor: f.floor });
  }
  const single = L.baths === 1 && L.half_baths === 0;
  let primaryDone = false;
  const order = [...levels].sort((a, b) => (b.floor === pf) - (a.floor === pf));   // 主卫放在主卧那层，没有就放第一个有卫生间的层（sort 稳定：其余保持 1…N、阁楼的顺序）
  for (const f of order) {
    const tag = levelTag(f.floor); let full = f.baths;
    if (full > 0 && !primaryDone && !single) { add("bath_primary", "bath", { name: "主卫", en: "Primary bath" }, { floor: f.floor }); primaryDone = true; full -= 1; }
    if (single && full > 0) { add("bath_primary", "bath", region === "cn" ? { name: "卫生间", en: "Bathroom" } : T("bath"), { floor: f.floor }); full = 0; }
    for (let k = 1; k <= full; k++) add(`bath_f${tag}_${k}`, "bath", numbered("客卫", "Guest bath", k, full), { floor: f.floor });
  }
  for (const f of levels) for (let k = 1; k <= f.half_baths; k++) add(`bath_half_f${levelTag(f.floor)}_${k}`, "bath", numbered("半卫", "Half bath", k, f.half_baths), { floor: f.floor });
}

/** 对照已存的 places 行（kind / key / parent_id / id）和清单：返回要新增的房间（带它的点位）、要补的点位、清单里没有了的模板房间（只提醒，不删） */
export function diffPlaces(existing, plan) {
  const rows = existing || [], rooms = new Map(rows.filter((p) => p.kind === "room" && p.key).map((p) => [p.key, p]));
  const spotKeys = new Set(rows.filter((p) => p.kind === "spot" && p.key).map((p) => `${p.parent_id}:${p.key}`));
  // 被用户挪到别的房间的模板点位（所在房间的模板里没有这个 key）：算「已经有了」，原房间不再补一个。按个数抵扣，两个房间都有冷冻柜、只挪走一个时，另一个照常保留
  const planSpots = new Map(plan.map((r) => [r.key, new Set(r.spots.map((s) => s.key))])), roomKeyById = new Map(rows.filter((p) => p.kind === "room").map((p) => [p.id, p.key]));
  const moved = new Map();
  for (const p of rows) if (p.kind === "spot" && p.key && !planSpots.get(roomKeyById.get(p.parent_id))?.has(p.key)) moved.set(p.key, (moved.get(p.key) || 0) + 1);
  const addRooms = [], addSpots = [];
  for (const r of plan) {
    const have = rooms.get(r.key);
    if (!have) { addRooms.push(r); continue; }
    for (const s of r.spots) {
      if (spotKeys.has(`${have.id}:${s.key}`)) continue;
      if (moved.get(s.key) > 0) { moved.set(s.key, moved.get(s.key) - 1); continue; }
      addSpots.push({ roomId: have.id, roomKey: r.key, spot: s });
    }
  }
  const planKeys = new Set(plan.map((r) => r.key));
  const retired = [...rooms.values()].filter((p) => !planKeys.has(p.key) && p.enabled !== false);
  return { addRooms, addSpots, retired };
}

/** 显示名：同类房间分布在多个楼层时加楼层前缀（「1 楼客卫」「2 楼客卫」），每层只有一间时去掉编号；en = true 用英文名 */
export function placeLabel(place, all, en = false) {
  const base = String((en ? place.name_en || place.name : place.name) || "");
  if (place.kind !== "room" || place.floor == null || !place.type) return base;
  const stem = (n) => String(n || "").replace(/\s+\d+$/, ""), mine = stem(place.name);   // 「客卫 1」「客卫 2」是一类，「主卫」是另一类
  const same = (all || []).filter((p) => p.kind === "room" && p.type === place.type && p.floor != null && stem(p.name) === mine);
  if (new Set(same.map((p) => p.floor)).size < 2) return base;
  const onFloor = same.filter((p) => p.floor === place.floor).length;
  const bare = onFloor === 1 ? base.replace(/\s+\d+$/, "") : base;
  return floorPrefix(place.floor, en) + bare;
}

/** 房间 / 点位的完整显示名：点位 =「房间 · 点位」（厨房 · 水槽下柜），房间 = 房间名（同类在不同楼层时带「1 楼」前缀）。
 *  all = 全部 places；tr = 翻译函数（只是兜底：房间 / 点位的英文名存在自己的 name_en 里）；en = 英文界面 */
export function placePath(place, all, en = false, tr = (s) => s) {
  if (!place) return "";
  const owner = (p) => p.property_id || p.asset_id || null, list = all || [];
  const rooms = list.filter((r) => r.kind === "room" && owner(r) === owner(place.kind === "spot" ? list.find((x) => x.id === place.parent_id) || place : place));
  const nm = (p) => (en ? p.name_en || tr(p.name) : p.name_en ? p.name : tr(p.name));
  const roomText = (r) => placeLabel({ ...r, name: r.name_en ? r.name : tr(r.name) }, rooms, en);
  if (place.kind === "spot") { const room = list.find((x) => x.id === place.parent_id); return [room ? roomText(room) : "", nm(place)].filter(Boolean).join(" · "); }
  return roomText(place);
}
