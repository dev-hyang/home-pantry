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

/* ───── 住人的地下室 / 阁楼（2026-12-01.4）─────
 * 地下室有没有，以房屋资料「家里有这些设施」里的 basement 为准（保养任务、排水泵这些都靠它）；装修程度存在 layout.basement_finish：
 *   unfinished 没装修（只放东西）· partial 部分装修（一部分住人，还有设备房）· full 全装修（住人，仍留一个小的设备储物间）。
 * 阁楼：layout.attic 有无阁楼；layout.attic_finish = storage（放东西）/ finished（装修成能住人的）。
 * 「住人」的地下室 / 阁楼才算一层：进每层分布表、进楼层下拉；没装修的只是储物房间。 */
export const BASEMENT_FINISH = ["unfinished", "partial", "full"];
export const ATTIC_FINISH = ["storage", "finished"];

/** 住人的额外层：{ basement, attic }；features = 房屋资料里勾的设施 id */
export function livingLevels(L, features) {
  return {
    basement: !!features?.includes("basement") && (L?.basement_finish === "partial" || L?.basement_finish === "full"),
    attic: !!L?.attic && L?.attic_finish === "finished",
  };
}

/** 总层数 = 地上楼层数 + 住人的地下室 + 住人的阁楼（≥ 2 才需要「每层的房间」表） */
export const levelCount = (L, lv) => (Number(L?.floors) || 1) + (lv?.basement ? 1 : 0) + (lv?.attic ? 1 : 0);

/** 表单字段名 / 房间 key 里用的层标记：地上 = 数字，地下室 = b，阁楼 = a（key 里不能有减号） */
export const levelTag = (floor) => (floor === FLOOR_BASEMENT ? "b" : floor === FLOOR_ATTIC ? "a" : String(floor));

/** 楼层前缀（房间显示名用）：「2 楼」「地下室」「阁楼」/ Floor 2 · Basement · Attic（英文带尾随空格，直接拼房间名） */
export function floorPrefix(floor, en = false) {
  if (floor === FLOOR_BASEMENT) return en ? "Basement " : "地下室";
  if (floor === FLOOR_ATTIC) return en ? "Attic " : "阁楼";
  return en ? `Floor ${floor} ` : `${floor} 楼`;
}

/** 每层分布表的行：地下室（住人才有）在最上面，然后 1…N，阁楼在最下；plan = 这一层的 { beds, baths, half_baths } */
export function levelRows(L) {
  const main = (L.floor_plan || []).map((plan, i) => ({ floor: i + 1, plan }));
  const extra = (L.extra_levels || []).map(({ floor, beds, baths, half_baths }) => ({ floor, plan: { beds, baths, half_baths } }));
  const bs = extra.filter((r) => r.floor === FLOOR_BASEMENT), at = extra.filter((r) => r.floor === FLOOR_ATTIC);
  return [...bs, ...main, ...at];
}

/** 还没填过每层分布时的预填：楼层数 ≥ 2 按 splitFloors 的建议；只有 1 个地上层时，现有的数字全放这一层，地下室 / 阁楼从 0 开始 */
export function suggestPlan(L, splitFloors, lv) {
  const main = L.floors >= 2 ? splitFloors(L) : [{ beds: L.beds, baths: L.baths, half_baths: L.half_baths }];
  const zero = () => ({ beds: 0, baths: 0, half_baths: 0 });
  return { floor_plan: main, ...(lv?.basement ? { basement_plan: zero() } : {}), ...(lv?.attic ? { attic_plan: zero() } : {}) };
}
