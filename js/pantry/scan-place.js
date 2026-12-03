/* 录入购物每一行的「存放位置」（2026-12-02.17 起；.18 加了房产 / 车辆）：
 *  · 选「新建物品」的行：多出「放在哪里（房产 / 车辆）→ 房间 → 点位」，和物品表单同一份清单。选车辆就是车辆自己的点位（后备箱、手套箱…）。
 *  · 默认值：这件东西上次放的地方（同名，记在本机）→ 当前查看的房产（没有就默认 / 自住的那套）+ 按分类猜的房间；猜不到留空。
 *  · 选「已有物品」的行：不能改，只在行下面灰字写「现放在：…」。
 *  · 只有一套房产又没有车时不显示「放在哪里」；这一处还没有房间清单就提示去房屋资料生成，新物品照旧用分类默认的位置文字。
 * 存的是 place_id（点位优先，没选点位就是房间）；location 文字同时写成「房间 · 点位」，和物品表单一致。交互在 scan-place-events.js。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { activeProperties } from "../core/lifecycle.js";
import { defaultLocation } from "../core/storage-cond.js";
import { placePath } from "../core/rooms-logic.js";
import { visibleLocation } from "../core/place-text.js";
import { ownerOptions } from "./owner.js";
import { roomOptions, roomsOf, spotOptions } from "./place-picker.js";
import { placeInfo, rememberedPlace } from "./scan-place-memory.js";

/** 新物品默认放在哪：当前查看的房产 → 默认房产 → 自住的 → 第一套 → 第一辆车；什么都没有返回 "" */
export function defaultOwner() {
  const ps = activeProperties(), pick = ps.find((p) => p.id === state.propertyId) || ps.find((p) => p.is_default) || ps.find((p) => (p.role || "owner_occupied") === "owner_occupied") || ps[0];
  return pick ? `p:${pick.id}` : ownerOptions()[0]?.[0] || "";
}

/** 分类自带的位置词（「厨房」「储物间」…）能对上某个房间就返回它 */
export function guessRoom(key, cat) {
  const loc = defaultLocation(cat);
  if (loc.length < 2) return null;
  return roomsOf(key).find((r) => [r.name, r.name_en, t(r.name)].some((n) => n && (n === loc || n.includes(loc) || loc.includes(n)))) || null;
}

/** 这一行一开始选什么：重画后用用户选过的；第一次画：上次放的 → 默认房产 + 按分类猜 */
function initial(x) {
  if (x.owner !== undefined) return { owner: x.owner, room: x.room || "", spot: x.spot || "" };
  const mem = placeInfo(rememberedPlace(x.name)); if (mem) return mem;
  const owner = defaultOwner();
  return { owner, room: guessRoom(owner, x.category)?.id || "", spot: "" };
}

/** 一行里的「放在哪里 / 房间 / 点位」（只在「新建物品」的行显示，样式在 styles.css 的 .scan-place） */
export function placeFieldHtml(x) {
  const opts = ownerOptions(); if (!opts.length) return "";
  const { owner, room, spot } = initial(x), has = roomsOf(owner).length > 0, tc = x.placeTouched ? ' data-touched="1"' : "";
  const ownerSel = opts.length > 1 ? `<label class="span-2 scan-place scan-owner">${t("放在哪里")}<select name="place_owner" data-nosearch${tc}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === owner ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : `<input type="hidden" name="place_owner" value="${esc(owner)}">`;
  return `${ownerSel}
          <label class="span-2 scan-place" ${has ? "" : "hidden"}>${t("房间")}<select name="place_room" data-search${tc}>${roomOptions(owner, room)}</select></label>
          <label class="span-2 scan-place" ${has ? "" : "hidden"}>${t("点位")}<select name="place_spot" data-search>${spotOptions(room, spot)}</select></label>
          <small class="span-2 scan-place scan-place-note muted" ${has ? "hidden" : ""}>${t("这一处还没有房间清单：在 房屋资料 → 房间与存放位置 里生成后，这里就能选房间和点位。")}</small>`;
}

/** 选了已有物品时：行下面灰字写它现在放在哪里（没位置就不显示） */
export const havePlaceHtml = (x) => { const it = x.match && x.match !== "skip" ? state.items.find((i) => i.id === x.match) : null, loc = it ? visibleLocation(it) : ""; return `<p class="muted scan-have" role="status" ${loc ? "" : "hidden"}>${loc ? esc(t("现放在：{loc}", { loc })) : ""}</p>`; };

/** 重画前把这一行选的 房产 / 房间 / 点位 存回 x（没有这些下拉的行不动） */
export function syncPlace(row, x) {
  const q = (n) => row.querySelector(`[name="${n}"]`), room = q("place_room"); if (!room) return;
  x.owner = q("place_owner")?.value || ""; x.room = room.value; x.spot = q("place_spot")?.value || "";
  x.placeTouched = !!(room.dataset.touched || q("place_owner")?.dataset.touched);
}

/** 确认入库时读这一行的位置：选了房间 / 点位 → { place_id, location, property_id, owner_asset_id }；没选 → {}（新物品用分类默认的位置文字） */
export function readRowPlace(row) {
  const roomId = row.querySelector('[name="place_room"]')?.value || "", spotId = row.querySelector('[name="place_spot"]')?.value || "";
  if (!roomId) return {};
  const places = state.places || [], p = places.find((x) => x.id === (spotId || roomId)), room = places.find((x) => x.id === roomId) || p;
  return p ? { place_id: p.id, location: placePath(p, places, false, (s) => s), property_id: room.property_id || null, owner_asset_id: room.asset_id || null } : {};
}
