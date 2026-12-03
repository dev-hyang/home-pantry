/* 录入购物：记住「这件东西上次放在哪」（2026-12-02.18）。
 * 新建物品成功后，把 名称 → 点位 id 记在这台设备上；下次再录同名的新物品，位置先预选上次的（还在、还启用才算）。
 * 只记名称和点位 id，不记金额、商店；最多 300 条，最近用的留下。 */
import { normName } from "../core/item-match.js";
import { state } from "../core/state.js";

const KEY = "hp_scan_places_v1", MAX = 300;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };

/** 上次这个名称放的点位 / 房间 id（没记过返回 ""） */
export const rememberedPlace = (name) => load()[normName(name)] || "";

/** 新物品建好后调用：[[名称, 点位 id], …] */
export function rememberPlaces(pairs) {
  if (!pairs.length) return;
  const m = load();
  for (const [name, id] of pairs) { const k = normName(name); if (!k || !id) continue; delete m[k]; m[k] = id; }   // 先删再放：排到最后 = 最近用的
  const keys = Object.keys(m); if (keys.length > MAX) keys.slice(0, keys.length - MAX).forEach((k) => delete m[k]);
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* 存满了就算了：只是少了一个预选 */ }
}

/** 点位 id → { owner: "p:…" / "a:…", room, spot }；点位已经没了或被停用返回 null */
export function placeInfo(id) {
  const places = state.places || [], p = id && places.find((x) => x.id === id);
  if (!p || p.enabled === false) return null;
  const room = p.kind === "spot" ? places.find((x) => x.id === p.parent_id) : p;
  if (!room) return null;
  const owner = room.property_id ? `p:${room.property_id}` : room.asset_id ? `a:${room.asset_id}` : "";
  return owner ? { owner, room: room.id, spot: p.kind === "spot" ? p.id : "" } : null;
}
