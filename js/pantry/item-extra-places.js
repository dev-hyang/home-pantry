/* 物品表单的「也放在」（迁移 131）：主位置（放在哪里）之外，这件物品还放在哪些房间 / 点位——卫生纸：主卫储物柜 + 客卫储物柜。
 * 多选下拉，选项 = 这件物品所属房产（或车辆）的全部房间和点位，主位置自己不列；数量仍是这件物品的总数。
 * 存在 item_places 表（一行一个位置，删房间 / 点位自动清掉），读写走 Store.listItemPlaces / setItemPlaces。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { placePath } from "../core/rooms-logic.js";
import { extraPlaceIds } from "../core/place-text.js";
import { ownerKey } from "./owner.js";

const places = () => state.places || [];
const byRoom = (a, b) => (a.sort ?? 0) - (b.sort ?? 0);
const ownerOf = (key) => (key.startsWith("p:") ? places().filter((p) => p.property_id === key.slice(2)) : key.startsWith("a:") ? places().filter((p) => p.asset_id === key.slice(2)) : []);

/** 这件物品可以选的「也放在」：同一归属的启用中的房间和点位（房间在前，点位跟在所属房间后面），主位置除外；已选的即使停用了也留着 */
export function extraChoices(v) {
  const key = ownerKey(v) || (state.propertyId ? `p:${state.propertyId}` : ""), keep = new Set(extraPlaceIds(v)), mine = ownerOf(key);
  const rooms = mine.filter((p) => p.kind === "room" && (p.enabled !== false || keep.has(p.id))).sort(byRoom);
  const out = [];
  for (const r of rooms) {
    out.push(r);
    out.push(...places().filter((s) => s.parent_id === r.id && (s.enabled !== false || keep.has(s.id))).sort(byRoom));
  }
  return out.filter((p) => p.id !== v.place_id);
}

/** 「也放在」字段；没有房间清单（还没法选位置）时不显示 */
export function extraPlacesField(v) {
  const list = extraChoices(v);
  if (!list.length) return "";
  const picked = new Set(extraPlaceIds(v)), label = (p) => placePath(p, places(), lang === "en", (s) => t(s));
  return `<div class="span-2 pick-field"><span class="pick-lbl" id="extraPlacesLbl">${t("也放在")}</span>
    <select multiple name="extra_places" data-search aria-label="${esc(t("也放在"))}" data-empty="${esc(t("没有"))}">
      ${list.map((p) => `<option value="${esc(p.id)}" data-label="${esc(label(p))}" ${picked.has(p.id) ? "selected" : ""}>${esc(label(p))}</option>`).join("")}
    </select>
    <small class="muted">${t("这件东西还放在哪些地方（可多选）；数量仍是总数，位置筛选和搜索都会找到。")}</small></div>`;
}

/** 保存表单时：读选中的位置（去掉主位置、不认识的）；没有这个字段（没有房间清单）返回 null = 不动 */
export function readExtraPlaces(fe, primaryId) {
  if (!fe.extra_places) return null;
  const known = new Set(places().map((p) => p.id));
  return [...new Set([...fe.extra_places.selectedOptions].map((o) => o.value))].filter((id) => known.has(id) && id !== primaryId).sort();
}

/** 保存物品后同步「也放在」：和现有的不一样才写；写失败（迁移 131 还没执行）不挡保存 */
export async function saveExtraPlaces(itemId, ids) {
  if (!ids || [...ids].join("|") === [...extraPlaceIds({ id: itemId })].sort().join("|")) return;
  try { await Store.setItemPlaces(itemId, ids); state.itemPlaces = (await Store.listItemPlaces()) || []; } catch (e) { console.warn("[item_places]", e.message); }
}
