/* 存放位置选择器（2026-11-30.12，位置重构）：物品 / 设备表单里的「放在哪里」= 归属（房产或车辆）→ 房间 → 点位。
 *   · 选项来自 places 表（房屋资料 → 房间与存放位置）：选了哪套房产，就只列那套的房间；点位随房间变。
 *   · 这套房产 / 车辆还没有房间清单时：提示 +「＋ 新增房间」按钮（弹窗，place-quick-add.js）；房间 / 点位下拉最后一项也是「＋ 新增…」，不用离开表单。
 *   · 选了车辆又没有「车内」时自动建一个（后备箱、手套箱、座椅下……）。
 *   · 存的是 place_id（点位优先，没选点位就是房间）；location 文字同时写成「房间 · 点位」，旧页面、筛选、备份照样读得到。 */
import { esc, uid } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { VEHICLE_ROOMS } from "../core/rooms-data.js";
import { placePath } from "../core/rooms-logic.js";
import { activeProperties } from "../core/lifecycle.js";
import { ownerKey, ownerOptions, showOwner } from "./owner.js";
import { refreshUnitRows } from "./unit-place.js";
import { NEW_ROOM, NEW_SPOT, quickAddRoom, quickAddSpot } from "./place-quick-add.js";

const places = () => state.places || [];
const mine = (key) => (key.startsWith("p:") ? places().filter((p) => p.property_id === key.slice(2)) : key.startsWith("a:") ? places().filter((p) => p.asset_id === key.slice(2)) : []);
export const roomsOf = (key, keepId = "") => mine(key).filter((p) => p.kind === "room" && (p.enabled !== false || p.id === keepId)).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const spotsOf = (roomId, keepId = "") => places().filter((p) => p.parent_id === roomId && (p.enabled !== false || p.id === keepId)).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const tr = (s) => t(s);
export const roomOptions = (key, roomId) => `<option value="">${t("未选房间")}</option>${roomsOf(key, roomId).map((r) => `<option value="${r.id}" ${r.id === roomId ? "selected" : ""}>${esc(placePath(r, places(), lang === "en", tr))}</option>`).join("")}`;
export const nameOf = (p) => (lang === "en" ? p.name_en || tr(p.name) : p.name_en ? p.name : tr(p.name));
/** 第一项 = 房间本身（不选具体点位）：直接写房间名，比通用的「整个房间」好懂 */
export const spotOptions = (roomId, spotId) => `<option value="">${esc(roomId ? nameOf(places().find((p) => p.id === roomId) || { name: "—" }) : "—")}</option>${roomId ? spotsOf(roomId, spotId).map((s) => `<option value="${s.id}" ${s.id === spotId ? "selected" : ""}>${esc(nameOf(s))}</option>`).join("") : ""}`;

/** 表单里的房间 / 点位下拉：最后多一项「＋ 新增房间…」「＋ 新增点位…」（选了会弹窗，不会真的存成值）；扫描页等别处用上面不带这一项的 */
const formRooms = (key, roomId) => roomOptions(key, roomId) + (key ? `<option value="${NEW_ROOM}">${t("＋ 新增房间…")}</option>` : "");
const formSpots = (roomId, spotId, key) => spotOptions(roomId, spotId) + (roomId && key ? `<option value="${NEW_SPOT}">${t("＋ 新增点位…")}</option>` : "");

/** 表单里的「放在哪里」：opts.fixedOwner = 设备（归属固定为它所在的房产）；opts.preset = 从某套房产 / 车辆的页面点「添加」带来的归属 */
export function placeFields(v, { preset = "", fixedOwner = null, ownerPick = "" } = {}) {
  const only = activeProperties().length === 1 ? `p:${activeProperties()[0].id}` : "";
  let cur = fixedOwner || (v.id ? ownerKey(v) : ownerKey(v) || preset || (state.propertyId ? `p:${state.propertyId}` : "")) || (showOwner() ? "" : only);
  const sel = v.place_id ? places().find((p) => p.id === v.place_id) : null, roomId = sel ? (sel.kind === "spot" ? sel.parent_id : sel.id) : "", spotId = sel?.kind === "spot" ? sel.id : "";
  if (ownerPick) cur = (sel ? (sel.asset_id ? `a:${sel.asset_id}` : sel.property_id ? `p:${sel.property_id}` : "") : "") || preset || ownerPick;   // 设备：已有位置看位置属于谁，新建用带来的 / 默认的
  const hasRooms = roomsOf(cur).length > 0;
  const pickOpts = ownerPick ? ownerOptions().filter(([val]) => val === ownerPick || val === cur || val.startsWith("a:")) : [];   // 设备只能放在自己的房产或某辆车里，没有「全家共用」
  const ownerSel = ownerPick && pickOpts.length > 1 ? `<label class="span-2">${t("放在哪里")}<select name="place_owner" data-nosearch>${pickOpts.map(([val, l]) => `<option value="${esc(val)}" ${cur === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`
    : fixedOwner || ownerPick || !showOwner() ? `<input type="hidden" name="place_owner" value="${esc(cur)}">`
    : `<label class="span-2">${t("放在哪里")}<select name="place_owner" data-nosearch><option value="">${t("全家共用")}</option>${ownerOptions().map(([val, l]) => `<option value="${esc(val)}" ${cur === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  const old = v.id && v.location && !v.place_id ? `<small class="muted">${t("现在的位置：{loc}（旧写法）。选一个房间 / 点位会替换它。", { loc: esc(v.location) })}</small>` : "";
  return `${ownerSel}<div class="span-2 place-picker" data-place-picker>
    <div class="place-rooms form-grid" ${hasRooms ? "" : "hidden"}>
      <label>${t("房间")}<select name="place_room" data-search data-cur="${esc(roomId)}">${formRooms(cur, roomId)}</select></label>
      <label>${t("点位")}<select name="place_spot" data-search data-cur="${esc(spotId)}">${formSpots(roomId, spotId, cur)}</select></label>
      ${old ? `<div class="span-2">${old}</div>` : ""}
    </div>
    <div class="place-norooms" ${hasRooms ? "hidden" : ""}><small class="muted place-note">${t("这一处还没有房间清单：先加一个房间，就能选房间和点位；也可以去 房屋资料 → 房间与存放位置 按房型一次生成。")}</small>
      <button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-place-add-room>${t("＋ 新增房间")}</button></div>
  </div>`;
}

/** 保存表单时取位置：选了房间 / 点位就存 place_id 并把 location 写成文字；房间清单还没有就走旧的下拉；返回 { place_id, location } */
export async function readPlace(fe, it) {
  const box = fe.place_room?.closest("[data-place-picker]");
  const real = (v) => (v && !v.startsWith("__") ? v : "");   // 「＋ 新增…」只是动作，不是值
  const roomId = real(fe.place_room?.value), spotId = real(fe.place_spot?.value);
  const roomsMode = box && !box.querySelector(".place-rooms").hidden;
  if (roomsMode && roomId) {
    const p = places().find((x) => x.id === (spotId || roomId));
    return { place_id: p?.id || null, location: p ? placePath(p, places(), false, (s) => s) : null };
  }
  if (roomsMode) return { place_id: null, location: it?.place_id ? null : it?.location || null };   // 清空了房间：原来有 place_id 的位置文字也清掉；旧文字位置保持不变
  return { place_id: null, location: it?.location || null };   // 这一处还没有房间清单：不改位置（先去房屋资料生成）
}

/** 这辆车按模板还缺的区域 / 点位（按 key 比，用户改过名的不算缺；模板点位只能停用不能删，所以不会把删掉的补回来） */
function vehicleRows(assetId) {
  const have = mine(`a:${assetId}`), base = { asset_id: assetId }, rows = [], top = (l) => l.reduce((m, p) => Math.max(m, p.sort ?? 0), -1) + 1;
  let roomSort = top(have.filter((p) => p.kind === "room"));
  for (const r of VEHICLE_ROOMS) {
    const room = have.find((p) => p.kind === "room" && p.key === r.key), rid = room?.id || uid();
    if (!room) rows.push({ ...base, id: rid, kind: "room", type: r.type, key: r.key, name: r.zh, name_en: r.en, sort: roomSort++, enabled: true });
    const kids = have.filter((p) => p.parent_id === rid), keys = new Set(kids.map((p) => p.key));
    let spotSort = top(kids);
    for (const s of r.spots) if (!keys.has(s.id)) rows.push({ ...base, id: uid(), parent_id: rid, kind: "spot", key: s.id, name: s.zh, name_en: s.en, built_in: false, sort: spotSort++, enabled: true });
  }
  return rows;
}
export const vehicleMissing = (assetId) => vehicleRows(assetId).length;
/** 补全这辆车的默认区域 / 点位（车辆页「补全默认点位」）；返回新增了几行 */
export async function syncVehicle(assetId) {
  const rows = vehicleRows(assetId); if (!rows.length) return 0;
  await Store.addPlaces(rows); state.places = (await Store.listPlaces()) || [];
  return rows.length;
}
/** 选了车辆又还没有任何区域时，自动建默认的（表单里选车就能直接选后备箱等点位） */
export async function ensureVehicle(assetId) { if (!mine(`a:${assetId}`).length) await syncVehicle(assetId); }
function fill(form, key) {
  const rooms = form.querySelector(".place-rooms"), legacy = form.querySelector(".place-norooms"), has = roomsOf(key).length > 0;
  const rs = form.elements.place_room, ss = form.elements.place_spot;
  rs.innerHTML = formRooms(key, ""); ss.innerHTML = formSpots("", "", key); rs.dataset.cur = ""; ss.dataset.cur = "";
  rooms.hidden = !has; legacy.hidden = has;
}
async function onChange(e) {
  const form = e.target.form, box = form?.querySelector?.("[data-place-picker]"); if (!box) return;
  if (e.target.name === "place_owner") { const key = e.target.value; if (key.startsWith("a:")) await ensureVehicle(key.slice(2)); fill(form, key); refreshUnitRows(form); }
  else if (e.target.name === "place_room") await onRoom(form, e.target);
  else if (e.target.name === "place_spot") await onSpot(form, e.target);
}
const ownerOfForm = (form) => form.elements.place_owner?.value || "";
/** 选了房间：「＋ 新增房间…」弹窗新建，新建的自动选上（取消就回到原来选的）；否则点位跟着房间变 */
async function onRoom(form, sel) {
  const ss = form.elements.place_spot, key = ownerOfForm(form);
  if (sel.value === NEW_ROOM) {
    const id = await quickAddRoom(key), want = id || sel.dataset.cur || "";
    sel.innerHTML = formRooms(key, want); sel.value = want; refreshUnitRows(form);
  }
  sel.dataset.cur = sel.value; ss.innerHTML = formSpots(sel.value, "", key); ss.dataset.cur = "";
}
/** 选了点位：「＋ 新增点位…」弹窗新建（可建在别的房间里，房间下拉跟着换）；取消回到原来选的 */
async function onSpot(form, sel) {
  const rs = form.elements.place_room, key = ownerOfForm(form);
  if (sel.value === NEW_SPOT) {
    const r = await quickAddSpot(key, rs.value);
    if (r) { rs.innerHTML = formRooms(key, r.roomId); rs.value = r.roomId; rs.dataset.cur = r.roomId; refreshUnitRows(form); }
    const want = r ? r.id : sel.dataset.cur || "";
    sel.innerHTML = formSpots(rs.value, want, key); sel.value = want;
  }
  sel.dataset.cur = sel.value;
}
/** 没有房间清单时的「＋ 新增房间」按钮：建好后显示房间 / 点位下拉并选上新房间 */
async function onAddRoomBtn(btn) {
  const form = btn.closest("form"), key = form ? ownerOfForm(form) : ""; if (!form) return;
  const id = await quickAddRoom(key); if (!id) return;
  fill(form, key); const rs = form.elements.place_room;
  rs.innerHTML = formRooms(key, id); rs.value = id; rs.dataset.cur = id; form.elements.place_spot.innerHTML = formSpots(id, "", key); refreshUnitRows(form);
}
if (typeof document !== "undefined") {
  document.addEventListener("change", (e) => { onChange(e).catch((err) => console.warn("[place]", err.message)); });
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-place-add-room]"); if (b) onAddRoomBtn(b).catch((err) => console.warn("[place]", err.message)); });
}
