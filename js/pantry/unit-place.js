/* 「位置与数量」每一行的位置下拉：用设备所在房产（或车辆）的房间清单（房屋资料 → 房间与存放位置），和表单上面「放在哪里」同一套。
 * 一个下拉：按房间分组，组里是「房间本身」和它的点位；值存成「房间 · 点位」文字（和 items / assets 的 location 文字同一种写法，放在 units JSON 里，不用迁移）。
 * 这套房产还没有房间清单时不给选，提示先去生成；旧的文字位置（旧写法）照样显示、不丢，重新选一个就换成新的。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { placePath } from "../core/rooms-logic.js";

const places = () => state.places || [];
const owned = (key) => (key.startsWith("p:") ? places().filter((p) => p.property_id === key.slice(2)) : key.startsWith("a:") ? places().filter((p) => p.asset_id === key.slice(2)) : []);
const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0);
const stored = (p) => placePath(p, places(), false, (s) => s);   // 存进库的文字（不翻译）
const shown = (p) => placePath(p, places(), lang === "en", (s) => t(s));

/** 这件设备的归属：房产 p:<id> 或车辆 a:<id>（已有位置看位置属于谁，否则取它的房产 / 当前房产） */
export function unitOwnerKey(v) {
  const sel = v?.place_id ? places().find((p) => p.id === v.place_id) : null;
  return sel?.asset_id ? `a:${sel.asset_id}` : `p:${sel?.property_id || v?.property_id || state.propertyId}`;
}
const formOwnerKey = () => document.querySelector("#assetForm [name=place_owner]")?.value || `p:${state.propertyId}`;
export const hasRooms = (key) => owned(key).some((p) => p.kind === "room" && p.enabled !== false);

/** 下拉的选项：未指定 + 旧写法（选中的值不在清单里时保留）+ 按房间分组的 房间 / 点位 */
export function unitLocOptions(key, selected = "") {
  const mine = owned(key), rooms = mine.filter((p) => p.kind === "room" && p.enabled !== false).sort(bySort);
  let found = !selected;
  const opt = (p) => { const v = stored(p); if (v === selected) found = true; return `<option value="${esc(v)}" ${v === selected ? "selected" : ""}>${esc(shown(p))}</option>`; };
  const groups = rooms.map((r) => `<optgroup label="${esc(shown(r))}">${opt(r)}${places().filter((s) => s.parent_id === r.id && s.enabled !== false).sort(bySort).map(opt).join("")}</optgroup>`).join("");
  return `<option value="">${t("未指定")}</option>${found ? "" : `<option value="${esc(selected)}" selected>${esc(selected)}${t("（旧写法）")}</option>`}${groups}`;
}
/** 一行里的位置下拉（key 缺省 = 表单当前的归属） */
export const unitLocSelect = (loc = "", key = formOwnerKey()) => `<select name="unit_loc" aria-label="${t("位置")}">${unitLocOptions(key, loc)}</select>`;
export const unitPlaceNote = (key) => `<p class="hint" id="unitPlaceNote" ${hasRooms(key) ? "hidden" : ""}>${t("这一处还没有房间清单：先在 房屋资料 → 房间与存放位置 里生成，才能选位置。")}</p>`;

/** 换了归属（房产 / 车辆）：每一行的选项换成新归属的房间清单；值在新清单里就保留，否则回到「未指定」（旧写法的文字照旧保留） */
export function refreshUnitRows(form) {
  const key = form.elements.place_owner?.value || formOwnerKey();
  form.querySelectorAll("select[name=unit_loc]").forEach((s) => {
    const cur = s.value; s.innerHTML = unitLocOptions(key, cur);
    if (cur && s.value !== cur) s.value = "";
  });
  const note = form.querySelector("#unitPlaceNote"); if (note) note.hidden = hasRooms(key);
}
