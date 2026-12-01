/* 楼层选项（2026-12-01）：房间卡片里「楼层」下拉该列哪些层。纯函数，Node 测试直接引用。
 * 约定：地上住人的层 = 1…N（房间构成里的「楼层数」）；地下室 = -1、阁楼 = 10（places.floor 允许 -3…20，不用改数据库）。
 * 下拉只列这套房子真有的层；房间当前已选的值始终保留（哪怕房间构成后来改小了），免得被悄悄清空。 */

export const FLOOR_BASEMENT = -1;
export const FLOOR_ATTIC = 10;

/** 这套房子有哪些「层」，按从下到上排：[-1?, 1…N, 10?]。levels = { basement: 地下室住人？, attic: 阁楼住人？ } */
export function levelList(L, levels = {}) {
  const n = Math.max(1, Number(L?.floors) || 1);
  return [...(levels.basement ? [FLOOR_BASEMENT] : []), ...Array.from({ length: n }, (_, i) => i + 1), ...(levels.attic ? [FLOOR_ATTIC] : [])];
}

/** 下拉里的选项值：levelList + 房间当前的值（没有时补上）；current 为空（未设）不补 */
export function floorOptions(L, current, levels = {}) {
  const list = levelList(L, levels);
  if (current != null && current !== "" && !list.includes(Number(current))) list.push(Number(current));
  return list.sort((a, b) => a - b);
}

/** 一层的名字：tr = 翻译函数（界面里传 t；「地下室」「阁楼」「{n} 楼」都已有英文） */
export function floorName(n, tr) {
  if (n === FLOOR_BASEMENT) return tr("地下室");
  if (n === FLOOR_ATTIC) return tr("阁楼");
  return tr("{n} 楼", { n });
}
