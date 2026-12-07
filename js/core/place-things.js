/* 一个房间 / 点位里放了什么（2026-12-07.4）：「3 件在用」点开后的清单——物品和设备混排，可搜索、筛选、排序、分页。
 * 纯函数、不依赖界面（Node 测试直接引用）；数据由调用方传进来。统计口径和 place-usage.js 一致：房间 = 它自己 + 下面所有点位，
 * 物品算主位置和「也放在」，设备算主位置和「位置与数量」的每一行。 */

/** data = { places, items, assets, itemPlaces, assetPlaces }；返回 [{ kind, id, name, cat, qty, unit, created, spotIds }]，spotIds = 它在这个范围里的哪几个位置 */
export function thingsAt(place, data) {
  if (!place) return [];
  const { places = [], items = [], assets = [], itemPlaces = [], assetPlaces = [] } = data, scope = new Set([place.id, ...places.filter((p) => p.parent_id === place.id).map((p) => p.id)]);
  const extra = new Map(), rows = new Map();
  for (const x of itemPlaces) (extra.get(x.item_id) || extra.set(x.item_id, []).get(x.item_id)).push(x.place_id);
  for (const x of assetPlaces) (rows.get(x.asset_id) || rows.set(x.asset_id, []).get(x.asset_id)).push(x.place_id);
  const hit = (ids) => [...new Set(ids.filter((id) => id && scope.has(id)))];
  const out = [];
  for (const it of items) { const s = hit([it.place_id, ...(extra.get(it.id) || [])]); if (s.length) out.push({ kind: "item", id: it.id, name: it.name || "", cat: it.category || "", qty: it.quantity ?? null, unit: it.unit || "", created: it.created_at || "", spotIds: s }); }
  for (const a of assets) { const s = hit([a.place_id, ...(rows.get(a.id) || [])]); if (s.length) out.push({ kind: "asset", id: a.id, name: a.name || "", cat: a.type || "", qty: null, unit: "", created: a.created_at || "", spotIds: s }); }
  return out;
}

/** q = 搜索词（名字 / 分类名里包含，不分大小写）；kind = item | asset | ""；cat = 分类（物品的 category / 设备的 type）；spot = 点位 id；label(row) = 分类的显示名（搜索时一起匹配） */
export function filterThings(rows, { q = "", kind = "", cat = "", spot = "" } = {}, label = () => "") {
  const k = String(q).trim().toLowerCase();
  return rows.filter((r) => (!kind || r.kind === kind) && (!cat || r.cat === cat) && (!spot || r.spotIds.includes(spot)) && (!k || `${r.name} ${label(r)}`.toLowerCase().includes(k)));
}

/** new = 最近创建在前（默认）；old = 最早创建在前；name = 名字 A–Z / 拼音；没有创建时间的排最后；同样的按名字 */
export function sortThings(rows, sort = "new") {
  const byName = (a, b) => a.name.localeCompare(b.name, "zh");
  const time = (r) => Date.parse(r.created) || 0, cmp = sort === "name" ? byName : sort === "old" ? (a, b) => (time(a) || Infinity) - (time(b) || Infinity) || byName(a, b) : (a, b) => time(b) - time(a) || byName(a, b);
  return [...rows].sort(cmp);
}

export const THING_PAGE_SIZES = [5, 10, 15];
/** 第 page 页（从 1 数，超出范围就夹住）：{ rows, page, pages, total, from, to } */
export function pageOf(rows, page = 1, size = 10) {
  const total = rows.length, pages = Math.max(1, Math.ceil(total / size)), p = Math.min(Math.max(1, Math.floor(page) || 1), pages), from = total ? (p - 1) * size : 0;
  return { rows: rows.slice(from, from + size), page: p, pages, total, from: total ? from + 1 : 0, to: Math.min(total, from + size) };
}

/** 默认每页几条：按窗口高度算弹窗里能放几行（弹窗最高约 88% 屏高，减掉标题 / 搜索 / 筛选 / 翻页（电脑约 300px，手机筛选条折行更高约 330px）；电脑一行 44px（名字和小字排在同一行），手机物品名 + 小字两行约 62px），取 5 / 10 / 15 里放得下的最大一档 */
export function defaultPageSize(width, height) {
  const narrow = width <= 640, fixed = narrow ? 330 : 300, rowH = narrow ? 62 : 44, fit = Math.floor((Math.min(height * 0.88, 960) - fixed) / rowH);
  return [...THING_PAGE_SIZES].reverse().find((n) => n <= fit) || THING_PAGE_SIZES[0];
}
