/* 物品 / 设备现在的位置文字：只认 place_id（2026-12-06.8 起不再兜底旧的 location 文字）——按房间 / 点位算，跟着语言、改名、楼层走；没有位置 = ""。 */
import { lang, t } from "./i18n.js";
import { state } from "./state.js";
import { placePath } from "./rooms-logic.js";

const placeOf = (it) => (it?.place_id && (state.places || []).find((x) => x.id === it.place_id)) || null;

export function placeText(it) {
  const p = placeOf(it);
  return p ? placePath(p, state.places, lang === "en", (s) => t(s)) : "";
}

/** 位置筛选用的稳定键："p:<id>"（改名、换楼层、换语言都不变）；没有位置 = "" */
export const locKey = (it) => { const p = placeOf(it); return p ? `p:${p.id}` : ""; };

/** 一件物品位置所在的房间：{ room: 房间显示文字, isRoom: 位置就是房间本身（没指到具体点位） }；没有位置返回 null。文字都按现在的名字 / 语言算，所以改名后筛选里立刻是新名字 */
export function locRoom(it) {
  const places = state.places || [], p = placeOf(it);
  if (!p) return null;
  const room = p.kind === "spot" ? places.find((x) => x.id === p.parent_id) || p : p;
  return { room: placePath(room, places, lang === "en", (s) => t(s)), isRoom: p.kind !== "spot" };
}

/** 列表 / 详情里显示的位置（和 placeText 同一个；留着旧名字给各处调用） */
export const visibleLocation = placeText;
