/* 存放位置选择器（2026-11-30.12，位置重构）：物品 / 设备表单里的「放在哪里」= 归属（房产或车辆）→ 房间 → 点位。
 *   · 选项来自 places 表（房屋资料 → 房间与存放位置）：选了哪套房产，就只列那套的房间；点位随房间变。
 *   · 这套房产 / 车辆还没有房间清单时，退回原来的平铺「存放位置」下拉，不挡着录入（旧数据也照样能改）。
 *   · 选了车辆又没有「车内」时自动建一个（后备箱、手套箱、座椅下……）。
 *   · 存的是 place_id（点位优先，没选点位就是房间）；location 文字同时写成「房间 · 点位」，旧页面、筛选、备份照样读得到。 */
import { esc, uid } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { Store } from "../core/store.js";
import { VEHICLE_ROOMS } from "../core/rooms-data.js";
import { placePath } from "../core/rooms-logic.js";
import { activeProperties } from "../core/lifecycle.js";
import { locationField, resolveLocation } from "../core/locations.js";
import { ownerKey, ownerOptions, showOwner } from "./owner.js";
import { refreshUnitRows } from "./unit-place.js";

const places = () => state.places || [];
const mine = (key) => (key.startsWith("p:") ? places().filter((p) => p.property_id === key.slice(2)) : key.startsWith("a:") ? places().filter((p) => p.asset_id === key.slice(2)) : []);
const roomsOf = (key, keepId = "") => mine(key).filter((p) => p.kind === "room" && (p.enabled !== false || p.id === keepId)).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const spotsOf = (roomId, keepId = "") => places().filter((p) => p.parent_id === roomId && (p.enabled !== false || p.id === keepId)).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const tr = (s) => t(s);
const roomOptions = (key, roomId) => `<option value="">${t("未选房间")}</option>${roomsOf(key, roomId).map((r) => `<option value="${r.id}" ${r.id === roomId ? "selected" : ""}>${esc(placePath(r, places(), lang === "en", tr))}</option>`).join("")}`;
const nameOf = (p) => (lang === "en" ? p.name_en || tr(p.name) : p.name_en ? p.name : tr(p.name));
/** 第一项 = 房间本身（不选具体点位）：直接写房间名，比通用的「整个房间」好懂 */
const spotOptions = (roomId, spotId) => `<option value="">${esc(roomId ? nameOf(places().find((p) => p.id === roomId) || { name: "—" }) : "—")}</option>${roomId ? spotsOf(roomId, spotId).map((s) => `<option value="${s.id}" ${s.id === spotId ? "selected" : ""}>${esc(nameOf(s))}</option>`).join("") : ""}`;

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
      <label>${t("房间")}<select name="place_room" data-search>${roomOptions(cur, roomId)}</select></label>
      <label>${t("点位")}<select name="place_spot" data-search>${spotOptions(roomId, spotId)}</select></label>
      ${old ? `<div class="span-2">${old}</div>` : ""}
    </div>
    <div class="place-legacy" ${hasRooms ? "hidden" : ""}>${locationField(v.location)}<small class="muted place-note">${t("这一处还没有房间清单：在 房屋资料 → 房间与存放位置 里生成后，这里就能选房间和点位。")}</small></div>
  </div>`;
}

/** 保存表单时取位置：选了房间 / 点位就存 place_id 并把 location 写成文字；房间清单还没有就走旧的下拉；返回 { place_id, location } */
export async function readPlace(fe, it) {
  const box = fe.place_room?.closest("[data-place-picker]");
  const roomId = fe.place_room?.value || "", spotId = fe.place_spot?.value || "";
  const roomsMode = box && !box.querySelector(".place-rooms").hidden;
  if (roomsMode && roomId) {
    const p = places().find((x) => x.id === (spotId || roomId));
    return { place_id: p?.id || null, location: p ? placePath(p, places(), false, (s) => s) : null };
  }
  if (roomsMode) return { place_id: null, location: it?.place_id ? null : it?.location || null };   // 清空了房间：原来有 place_id 的位置文字也清掉；旧文字位置保持不变
  return { place_id: null, location: fe.location ? await resolveLocation(fe) : it?.location || null };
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
  const rooms = form.querySelector(".place-rooms"), legacy = form.querySelector(".place-legacy"), has = roomsOf(key).length > 0;
  const rs = form.elements.place_room, ss = form.elements.place_spot;
  rs.innerHTML = roomOptions(key, ""); ss.innerHTML = spotOptions("", "");
  rooms.hidden = !has; legacy.hidden = has;
}
async function onChange(e) {
  const form = e.target.form, box = form?.querySelector?.("[data-place-picker]"); if (!box) return;
  if (e.target.name === "place_owner") { const key = e.target.value; if (key.startsWith("a:")) await ensureVehicle(key.slice(2)); fill(form, key); refreshUnitRows(form); }
  else if (e.target.name === "place_room") form.elements.place_spot.innerHTML = spotOptions(e.target.value, "");
}
if (typeof document !== "undefined") document.addEventListener("change", (e) => { onChange(e).catch((err) => console.warn("[place]", err.message)); });
