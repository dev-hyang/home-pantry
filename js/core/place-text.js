/* 物品 / 设备现在的位置文字（2026-11-30.12）：有 place_id 就按房间 / 点位算（跟着语言、改名、楼层走），否则是旧的 location 文字。 */
import { lang, t } from "./i18n.js";
import { state } from "./state.js";
import { placePath } from "./rooms-logic.js";
import { isTempLoc } from "./storage-cond.js";

export function placeText(it) {
  const p = it?.place_id && (state.places || []).find((x) => x.id === it.place_id);
  return p ? placePath(p, state.places, lang === "en", (s) => t(s)) : it?.location ? t(it.location) : "";
}

/** 列表 / 详情里显示的位置：旧数据里写着「冷藏 / 冷冻 / 常温」的不算位置（那是存放条件，由标签显示） */
export const visibleLocation = (it) => (!it?.place_id && isTempLoc(it?.location) ? "" : placeText(it));
