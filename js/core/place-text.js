/* 物品 / 设备现在的位置文字（2026-11-30.12）：有 place_id 就按房间 / 点位算（跟着语言、改名、楼层走），否则是旧的 location 文字。 */
import { lang, t } from "./i18n.js";
import { state } from "./state.js";
import { placePath } from "./rooms-logic.js";
import { isTempLoc } from "./storage-cond.js";

export function placeText(it) {
  const p = it?.place_id && (state.places || []).find((x) => x.id === it.place_id);
  return p ? placePath(p, state.places, lang === "en", (s) => t(s)) : it?.location ? t(it.location) : "";
}

/** 位置筛选用的稳定键：有 place_id 且这个位置还在 → "p:<id>"（改名、换楼层、换语言都不变）；否则是旧的 location 文字 "t:<文字>"；没有位置 = "" */
export const locKey = (it) => {
  const p = it?.place_id && (state.places || []).find((x) => x.id === it.place_id);
  return p ? `p:${p.id}` : it?.location ? `t:${it.location}` : "";
};
/** 一件物品位置所在的房间：{ room: 房间显示文字, isRoom: 位置就是房间本身（没指到具体点位） }；没有位置返回 null。文字都按现在的名字 / 语言算，所以改名后筛选里立刻是新名字 */
export function locRoom(it) {
  const places = state.places || [], p = it?.place_id && places.find((x) => x.id === it.place_id);
  if (p) {
    const room = p.kind === "spot" ? places.find((x) => x.id === p.parent_id) || p : p;
    return { room: placePath(room, places, lang === "en", (s) => t(s)), isRoom: p.kind !== "spot" };
  }
  const txt = it?.location;
  return txt ? { room: t(txt.split(" · ")[0]), isRoom: !txt.includes(" · ") } : null;
}

/** 列表 / 详情里显示的位置：旧数据里写着「冷藏 / 冷冻 / 常温」的不算位置（那是存放条件，由标签显示） */
export const visibleLocation = (it) => (!it?.place_id && isTempLoc(it?.location) ? "" : placeText(it));
