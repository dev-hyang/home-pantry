/* 存放条件（2026-11-30.13，位置重构）：冷藏 / 冷冻 / 常温是「怎么存」，不是「放在哪」。由大类自动带出（新鲜蔬果、肉蛋奶豆是冷藏，冷冻食品是冷冻，其余食品常温），
 * 作为标签显示，不用录入；真正的位置是「厨房 · 冰箱冷藏」「地下室 · 冷冻柜」这样的房间 / 点位。旧数据里 location 写着「冷藏」的，显示时不再重复当位置。 */
import { catOf, spaceOf } from "./util.js";

const TEMPS = { 冷藏: "❄️", 冷冻: "🧊", 常温: "🌡️" };
export const isTempLoc = (s) => Object.prototype.hasOwnProperty.call(TEMPS, s);
/** 新物品的默认位置文字：大类自带的位置是温度词时不预选（温度不是位置） */
export const defaultLocation = (cat) => { const l = catOf(cat)?.loc || ""; return isTempLoc(l) ? "" : l; };
/** 存放条件标签：只有日常消耗品里的食品有（由大类带出），其余返回 null */
export function storageCond(it) {
  if (!it || spaceOf(it.category) !== "pantry") return null;
  const l = catOf(it.category)?.loc;
  return isTempLoc(l) ? { icon: TEMPS[l], label: l } : null;
}
