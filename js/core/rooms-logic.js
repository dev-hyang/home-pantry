/* 房间清单的生成与对照（2026-11-30.9，位置重构）：按「地区 + 房型 + 几房几卫 + 设施」算出一套房产该有哪些房间、每个房间默认有哪些点位。
 * 纯函数、不依赖界面和数据库（Node 测试直接引用）；模板在 rooms-data.js。
 *   planRooms  —— 房屋资料 → 房间清单（不含用户改名、停用；只是「应该有哪些」）
 *   diffPlaces —— 已存的房间 / 点位 与 清单对照：该新增哪些（不删、不覆盖用户改过的）；清单里不再有的只列出来，让用户自己决定停用
 *   placeLabel —— 显示名：同类房间在不同楼层时加楼层前缀（1 楼客卫 / 2 楼客卫），用户改过的名字原样显示 */
import { ROOM_TYPES } from "./rooms-data.js";

/** 房屋资料里没填「房间构成」时的默认值（按地区 + 房型）：不填也有一份合理的清单 */
export function defaultLayout(region = "na", houseType = "sfh") {
  if (region === "cn") return { beds: 3, baths: 2, half_baths: 0, floors: 1, dining: true, nook: false, family: false, study: true, laundry: false, mudroom: true, attic: false, storage: false, balcony: true, storage_unit: false, walk_in: false };
  if (houseType === "sfh") return { beds: 3, baths: 2, half_baths: 1, floors: 2, dining: true, nook: false, family: true, study: true, laundry: true, mudroom: true, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: true };
  if (houseType === "townhome") return { beds: 3, baths: 2, half_baths: 1, floors: 2, dining: true, nook: false, family: false, study: false, laundry: true, mudroom: false, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: false };
  return { beds: 2, baths: 2, half_baths: 0, floors: 1, dining: true, nook: false, family: false, study: false, laundry: true, mudroom: false, attic: false, storage: false, balcony: false, storage_unit: false, walk_in: false };
}

const num = (v, d, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
/** 同一个字段用户填了就用用户的，没填的用默认值 */
export const layoutOf = (layout, region, houseType) => {
  const d = defaultLayout(region, houseType), l = layout || {}, out = { ...d };
  for (const k of Object.keys(d)) if (l[k] !== undefined && l[k] !== null && l[k] !== "") out[k] = l[k];
  out.beds = num(out.beds, d.beds, 0, 12); out.baths = num(out.baths, d.baths, 0, 12); out.half_baths = num(out.half_baths, d.half_baths, 0, 6); out.floors = num(out.floors, d.floors, 1, 6);
  return out;
};

const spotsOf = (type, region, extra = {}) => (ROOM_TYPES[type]?.spots || [])
  .filter((s) => (s.region === "both" || s.region === region) && (s.id !== "walk_in" || extra.walkIn))
  .map((s) => ({ key: s.id, name: s.zh, en: s.en, builtIn: s.builtIn }));

/** 第 i 个（共 n 个）：n = 1 不编号，n > 1 编号 */
const numbered = (zh, en, i, n) => (n > 1 ? { name: `${zh} ${i}`, en: `${en} ${i}` } : { name: zh, en });

/** 房间清单：[{ key, type, name, en, group, sort, spots: [{ key, name, en, builtIn }] }]。features = 房屋资料里勾的设施 id（basement / garage / lawn / deck） */
export function planRooms({ region = "na", houseType = "sfh", features = [], layout = null } = {}) {
  const L = layoutOf(layout, region, houseType), has = (f) => features.includes(f), rooms = [];
  const add = (key, type, nm, extra) => rooms.push({ key, type, name: nm.name, en: nm.en, group: ROOM_TYPES[type].group, sort: rooms.length, spots: spotsOf(type, region, extra) });
  const T = (type) => ({ name: ROOM_TYPES[type].zh, en: ROOM_TYPES[type].en });
  add("kitchen", "kitchen", T("kitchen")); add("living", "living", T("living"));
  if (L.dining) add("dining", "dining", T("dining"));
  if (L.nook) add("nook", "nook", T("nook"));
  if (L.family) add("family", "family", T("family"));
  if (L.study) add("study", "study", T("study"));
  if (L.beds >= 1) {   // 卧室：1 间叫「卧室」，多间 = 主卧 + 次卧（次卧多于 1 间时编号）
    add("bed_primary", "bedroom", L.beds === 1 ? T("bedroom") : { name: "主卧", en: "Primary bedroom" }, { walkIn: L.walk_in });
    for (let i = 1; i < L.beds; i++) add(`bed${i + 1}`, "bedroom", L.beds - 1 > 1 ? { name: `次卧 ${i}`, en: `Bedroom ${i + 1}` } : { name: "次卧", en: "Bedroom 2" });
  }
  const fullBaths = L.baths, halves = L.half_baths;
  if (fullBaths === 1 && halves === 0) add("bath_primary", "bath", region === "cn" ? { name: "卫生间", en: "Bathroom" } : T("bath"));
  else {
    if (fullBaths >= 1) add("bath_primary", "bath", { name: "主卫", en: "Primary bath" });
    for (let i = 1; i < fullBaths; i++) add(`bath_guest${i}`, "bath", numbered("客卫", "Guest bath", i, fullBaths - 1));
    for (let i = 1; i <= halves; i++) add(`bath_half${i}`, "bath", numbered("半卫", "Half bath", i, halves));
  }
  if (L.laundry) add("laundry", "laundry", T("laundry"));
  if (L.mudroom) add("mudroom", "mudroom", T("mudroom"));
  if (L.floors >= 2) add("stairs", "stairs", T("stairs"));
  if (L.storage) add("storage", "storage", T("storage"));
  if (L.storage_unit) add("storage_unit", "storage_unit", T("storage_unit"));
  if (L.attic) add("attic", "attic", T("attic"));
  if (has("basement")) add("basement", "basement", T("basement"));
  if (L.balcony) add("balcony", "balcony", T("balcony"));
  if (has("garage")) add("garage", "garage", T("garage"));
  if (has("lawn")) add("yard", "yard", T("yard"));
  if (has("deck")) add("patio", "patio", T("patio"));
  return rooms;
}

/** 对照已存的 places 行（kind / key / parent_id / id）和清单：返回要新增的房间（带它的点位）、要补的点位、清单里没有了的模板房间（只提醒，不删） */
export function diffPlaces(existing, plan) {
  const rows = existing || [], rooms = new Map(rows.filter((p) => p.kind === "room" && p.key).map((p) => [p.key, p]));
  const spotKeys = new Set(rows.filter((p) => p.kind === "spot" && p.key).map((p) => `${p.parent_id}:${p.key}`));
  const addRooms = [], addSpots = [];
  for (const r of plan) {
    const have = rooms.get(r.key);
    if (!have) { addRooms.push(r); continue; }
    for (const s of r.spots) if (!spotKeys.has(`${have.id}:${s.key}`)) addSpots.push({ roomId: have.id, roomKey: r.key, spot: s });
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
  return en ? `Floor ${place.floor} ${bare}` : `${place.floor} 楼${bare}`;
}
