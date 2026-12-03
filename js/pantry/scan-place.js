/* 录入购物每一行的「存放位置」（2026-12-02.17）：
 *  · 选「新建物品」的行：多出「房间 + 点位」两个下拉（和物品表单同一份房间 / 点位清单）；默认按分类猜（分类自带的位置词能对上某个房间就预选），猜不到就留空。
 *  · 选「已有物品」的行：不能改，只在行下面灰字写「现放在：…」，选错物品时看一眼就知道。
 *  · 这一处还没有房间清单（或有多套房产又没选当前房产）：不显示选择，新物品照旧用分类默认的位置文字。
 * 存的是 place_id（点位优先，没选点位就是房间）；location 文字同时写成「房间 · 点位」，和物品表单一致。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { activeProperties } from "../core/lifecycle.js";
import { defaultLocation } from "../core/storage-cond.js";
import { placePath } from "../core/rooms-logic.js";
import { visibleLocation } from "../core/place-text.js";
import { roomOptions, roomsOf, spotOptions } from "./place-picker.js";

/** 新物品放在哪套房产里：只有一套就是它；多套时用当前查看的那套；都没有就不给选 */
export function scanOwner() {
  const ps = activeProperties();
  return ps.length === 1 ? `p:${ps[0].id}` : state.propertyId && ps.some((p) => p.id === state.propertyId) ? `p:${state.propertyId}` : "";
}

/** 分类自带的位置词（「厨房」「储物间」…）能对上某个房间就返回它 */
function guessRoom(key, cat) {
  const loc = defaultLocation(cat);
  if (loc.length < 2) return null;
  return roomsOf(key).find((r) => [r.name, r.name_en, t(r.name)].some((n) => n && (n === loc || n.includes(loc) || loc.includes(n)))) || null;
}

/** 一行里的「房间 / 点位」两个下拉（只在「新建物品」的行显示，样式在 styles.css 的 .scan-place） */
export function placeFieldHtml(x) {
  const key = scanOwner();
  if (!key || !roomsOf(key).length) return "";
  const room = x.room ?? guessRoom(key, x.category)?.id ?? "";
  return `<label class="span-2 scan-place">${t("房间")}<select name="place_room" data-search>${roomOptions(key, room)}</select></label>
          <label class="span-2 scan-place">${t("点位")}<select name="place_spot" data-search>${spotOptions(room, x.spot || "")}</select></label>`;
}

/** 选了已有物品时：行下面灰字写它现在放在哪里（没位置就不显示） */
export const havePlaceHtml = (x) => { const it = x.match && !["skip"].includes(x.match) ? state.items.find((i) => i.id === x.match) : null, loc = it ? visibleLocation(it) : ""; return `<p class="muted scan-have" role="status" ${loc ? "" : "hidden"}>${loc ? esc(t("现放在：{loc}", { loc })) : ""}</p>`; };

/** 重画前把这一行选的房间 / 点位存回 x（没有这两个下拉的行不动） */
export function syncPlace(row, x) {
  const room = row.querySelector('[name="place_room"]'), spot = row.querySelector('[name="place_spot"]');
  if (room) { x.room = room.value; x.spot = spot?.value || ""; }
}

/** 确认入库时读这一行的位置：选了房间 / 点位 → { place_id, location, property_id }；没选 → {}（新物品用分类默认的位置文字） */
export function readRowPlace(row) {
  const roomId = row.querySelector('[name="place_room"]')?.value || "", spotId = row.querySelector('[name="place_spot"]')?.value || "";
  if (!roomId) return {};
  const places = state.places || [], p = places.find((x) => x.id === (spotId || roomId)), room = places.find((x) => x.id === roomId);
  return p ? { place_id: p.id, location: placePath(p, places, false, (s) => s), property_id: room?.property_id || p.property_id || null } : {};
}

/** 点位下拉换成当前房间的点位 */
function refreshSpots(r, room) {
  const spot = r.querySelector('[name="place_spot"]'); if (!spot) return;
  spot.innerHTML = spotOptions(room.value, ""); spot.dispatchEvent(new Event("change"));
}
const row = (e) => e.target.closest?.("#scanForm .scan-row");
function refreshHave(r) {
  const tg = r.querySelector('[name="target"]')?.value || "", it = tg.startsWith("__") ? null : state.items.find((i) => i.id === tg), loc = it ? visibleLocation(it) : "", p = r.querySelector(".scan-have");
  if (p) { p.hidden = !loc; p.textContent = loc ? t("现放在：{loc}", { loc }) : ""; }
}
document.addEventListener("change", (e) => {
  const r = row(e); if (!r) return;
  if (e.target.name === "place_room") {   // 换了房间：点位换成这个房间的；自己选过房间就不再跟着分类变
    if (e.isTrusted) e.target.dataset.touched = "1";
    refreshSpots(r, e.target);
  } else if (e.target.name === "cat") {   // 换了分类：没自己选过房间的，按新分类重新猜
    const room = r.querySelector('[name="place_room"]'), key = scanOwner(); if (!room || room.dataset.touched === "1" || !key) return;
    room.value = guessRoom(key, e.target.value)?.id || ""; room.dispatchEvent(new Event("change"));   // 可搜索下拉的文字跟着变（不冒泡）
    refreshSpots(r, room);
  }
  setTimeout(() => refreshHave(r), 0);   // 「放进库存」被程序改（名称对上了已有物品）时不会触发 change，所以输入后也在下一拍读一次
});
document.addEventListener("input", (e) => { const r = row(e); if (r && e.target.name === "name") setTimeout(() => refreshHave(r), 0); });
