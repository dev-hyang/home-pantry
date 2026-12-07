/* 「按方位拆分」（2026-12-07.4）：把笼统的「内墙面 / 外墙面 / 墙角」拆成东西南北（墙角是东北、东南、西南、西北）的自建点位。
 * 纯函数、不依赖界面（Node 测试直接引用）。方位是每套房子自己的事，模板不预设，要的房间再拆。 */
const WALL_DIRS = [["N", "北", "North"], ["E", "东", "East"], ["S", "南", "South"], ["W", "西", "West"]];
const CORNER_DIRS = [["NE", "东北", "Northeast"], ["SE", "东南", "Southeast"], ["SW", "西南", "Southwest"], ["NW", "西北", "Northwest"]];

/** 能拆的模板点位 key → 方位清单和命名 */
export const SPLITTABLE = {
  wall_in: { dirs: WALL_DIRS, zh: (d) => `${d}侧内墙面`, en: (d) => `${d} interior wall` },
  wall_out: { dirs: WALL_DIRS, zh: (d) => `${d}侧外墙面`, en: (d) => `${d} exterior wall` },
  corner: { dirs: CORNER_DIRS, zh: (d) => `${d}墙角`, en: (d) => `${d} corner` },
};
export const canSplit = (spot) => !!spot && !spot.asset_id && !!SPLITTABLE[spot.key];
export const splitDirs = (key) => (SPLITTABLE[key]?.dirs || []).map(([id, zh, en]) => ({ id, zh, en }));

/** 选了哪几个方位（id 列表）→ 要新建的点位 [{ zh, en }]；顺序按方位清单；重名（同房间已有同名点位）的跳过 */
export function splitSpots(key, picked, existingNames = []) {
  const def = SPLITTABLE[key]; if (!def) return [];
  const have = new Set(existingNames);
  return def.dirs.filter(([id]) => picked.includes(id)).map(([, zh, en]) => ({ zh: def.zh(zh), en: def.en(en) })).filter((s) => !have.has(s.zh));
}
