/* 物品 / 设备现在的位置文字：只认 place_id（2026-12-06.8 起不再兜底旧的 location 文字）——按房间 / 点位算，跟着语言、改名、楼层走；没有位置 = ""。 */
import { lang, t } from "./i18n.js";
import { state } from "./state.js";
import { placePath } from "./rooms-logic.js";
import { num } from "./util.js";

const placeOf = (it) => (it?.place_id && (state.places || []).find((x) => x.id === it.place_id)) || null;

/** 物品「也放在」（迁移 131）：item id → 另外放的 place id 列表；按 state.itemPlaces 缓存（数组换了才重建） */
let extraMemo = { src: null, map: new Map() };
export function extraPlaceIds(it) {
  const src = state.itemPlaces || [];
  if (extraMemo.src !== src) { const map = new Map(); for (const x of src) (map.get(x.item_id) || map.set(x.item_id, []).get(x.item_id)).push(x.place_id); extraMemo = { src, map }; }
  return (it?.id && extraMemo.map.get(it.id)) || [];
}
/** 设备「位置与数量」的行（迁移 133）：asset id → [{ id, place_id, qty, note }]，按 sort；按 state.assetPlaces 缓存 */
let apMemo = { src: null, map: new Map() };
export function assetPlaceRows(assetId) {
  const src = state.assetPlaces || [];
  if (apMemo.src !== src) { const map = new Map(); for (const x of [...src].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))) (map.get(x.asset_id) || map.set(x.asset_id, []).get(x.asset_id)).push(x); apMemo = { src, map }; }
  return (assetId && apMemo.map.get(assetId)) || [];
}
/** 一个位置 id 的显示文字（找不到 = ""） */
export const placeLabelById = (id) => { const p = id && (state.places || []).find((x) => x.id === id); return p ? textOf(p) : ""; };
/** 「位置与数量」的行 [{ place_id, loc（位置显示文字，跟着改名 / 语言走）, qty, note }]：已保存的设备读 state.assetPlaces；还没保存的（表单草稿 / 召回换新的默认值）读 a.units */
export const unitRowsOf = (a) => (a?.id ? assetPlaceRows(a.id) : Array.isArray(a?.units) ? a.units : []).filter((u) => u && (u.place_id || u.note || num(u.qty) > 0)).map((u) => ({ ...u, loc: placeLabelById(u.place_id) }));
/** 一处位置的显示文字（全站唯一的写法）：房间下有启用的具体点位时，指到房间本身 = 「地下室 · 未指定」；没有点位的房间就是房间名。只是显示，不存任何东西 */
export function placeLabel(p) {
  const base = placePath(p, state.places, lang === "en", (s) => t(s));
  return p?.kind === "room" && (state.places || []).some((s) => s.parent_id === p.id && s.enabled !== false) ? `${base} · ${t("未指定")}` : base;
}
const textOf = placeLabel;

/** 只要主位置的文字（位置筛选的选项名、按位置分组这类要一个稳定的名字的地方用） */
export const placeTextMain = (it) => { const p = placeOf(it); return p ? textOf(p) : ""; };
/** 位置文字：主位置，物品另有「也放在」的话接在后面（主卫 · 储物柜；客卫 · 储物柜）；没有位置 = "" */
export function placeText(it) {
  const p = placeOf(it), more = extraPlaceIds(it).filter((id) => id !== it.place_id).map((id) => (state.places || []).find((x) => x.id === id)).filter(Boolean);
  return [p, ...more].map(textOf).filter(Boolean).join("；");
}

/** 位置筛选用的稳定键："p:<id>"（改名、换楼层、换语言都不变）；没有位置 = "" */
export const locKey = (it) => { const p = placeOf(it); return p ? `p:${p.id}` : ""; };

const roomInfo = (p) => {
  const places = state.places || [], room = p.kind === "spot" ? places.find((x) => x.id === p.parent_id) || p : p;
  return { room: placePath(room, places, lang === "en", (s) => t(s)), isRoom: p.kind !== "spot" };
};
/** 一件物品位置所在的房间：{ room: 房间显示文字, isRoom: 位置就是房间本身（没指到具体点位） }；没有位置返回 null。文字都按现在的名字 / 语言算，所以改名后筛选里立刻是新名字 */
export function locRoom(it) { const p = placeOf(it); return p ? roomInfo(p) : null; }

/** 一件物品的全部位置（主位置在前，再是「也放在」）：[{ key, label, room, isRoom }]，位置筛选的选项和匹配用 */
export function itemPlaceInfos(it) {
  const ps = [placeOf(it), ...extraPlaceIds(it).filter((id) => id !== it?.place_id).map((id) => (state.places || []).find((x) => x.id === id))].filter(Boolean);
  return ps.map((p) => ({ key: `p:${p.id}`, label: textOf(p), ...roomInfo(p) }));
}
/** 位置筛选的匹配键：主位置 + 也放在（物品在所选位置之一就算） */
export const itemLocKeys = (it) => itemPlaceInfos(it).map((x) => x.key);

/** 列表 / 详情里显示的位置（和 placeText 同一个；留着旧名字给各处调用） */
export const visibleLocation = placeText;
