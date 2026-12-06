/* 表单里直接新增房间 / 点位（2026-12-06）：物品 / 设备表单的「放在哪里」下拉最后一项是「＋ 新增房间…」「＋ 新增点位…」，没有房间清单时提示旁边也有「＋ 新增房间」按钮。
 * 弹窗是房屋资料里「添加房间 / 添加点位」同一个（house/place-dialog.js），写 places 表后只重读 places，表单里已经填的内容不动。
 * 归属 key：房产 "p:<id>" / 车辆 "a:<id>"（和 place-picker 一致）；全家共用（没有归属）不能建房间，要先选一套房产或一辆车。 */
import { toast, uid } from "../core/util.js";
import { Store } from "../core/store.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { CUSTOM_TYPE_OF } from "../core/rooms-data.js";
import { askRoom, askSpot } from "../house/place-dialog.js";

export const NEW_ROOM = "__new_room", NEW_SPOT = "__new_spot";
const ownerOf = (key) => (key.startsWith("a:") ? { asset_id: key.slice(2) } : { property_id: key.slice(2) });
const mineRooms = (key) => (state.places || []).filter((p) => p.kind === "room" && (key.startsWith("a:") ? p.asset_id === key.slice(2) : p.property_id === key.slice(2)));
const nextSort = (list) => list.reduce((m, p) => Math.max(m, p.sort ?? 0), -1) + 1;
const reload = async () => { state.places = (await Store.listPlaces()) || []; };
const fail = (err) => { toast(t("保存失败：{msg}", { msg: err.message })); return null; };

/** 新增一个房间（车辆叫「区域」）；返回新房间 id，取消 / 失败返回 null */
export async function quickAddRoom(key) {
  if (!key) { toast(t("请先选「放在哪里」：哪套房产或哪辆车。")); return null; }
  const vehicle = key.startsWith("a:"), v = await askRoom({ vehicle }); if (!v) return null;
  const id = uid();
  try {
    await Store.addPlaces([{ id, ...ownerOf(key), kind: "room", type: vehicle ? null : CUSTOM_TYPE_OF[v.group] ?? null, key: null, name: v.zh, name_en: v.en || null, sort: nextSort(mineRooms(key)), enabled: true }]);
    await reload();
  } catch (err) { return fail(err); }
  toast(t("已添加「{name}」", { name: v.zh }));
  return id;
}
/** 在某个房间里新增一个点位；返回 { id, roomId }（点位可以建在别的房间里，所以带上房间），取消 / 失败返回 null */
export async function quickAddSpot(key, roomId) {
  const rooms = mineRooms(key).filter((p) => p.enabled !== false).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const v = await askSpot(rooms.map((r) => ({ id: r.id, label: r.name })), roomId, { vehicle: key.startsWith("a:") }); if (!v) return null;
  const id = uid();
  try {
    await Store.addPlaces([{ id, ...ownerOf(key), parent_id: v.roomId, kind: "spot", type: null, key: null, name: v.zh, name_en: v.en || null, built_in: v.built_in, sort: nextSort((state.places || []).filter((p) => p.parent_id === v.roomId)), enabled: true }]);
    await reload();
  } catch (err) { return fail(err); }
  toast(t("已添加「{name}」", { name: v.zh }));
  return { id, roomId: v.roomId };
}
