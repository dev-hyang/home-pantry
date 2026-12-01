/* 房间与存放位置的操作（2026-11-30.9）：生成 / 更新房间清单、自己加房间 / 点位、删除自建的、改名 / 楼层 / 启用（change 事件）。
 * 点击走 click.js 的 room- 前缀，改动走 change.js 里带 data-room-edit 的控件；写 places 表后只重读 places，不整轮 refresh。 */
import { $, confirmDelete, toast, uid } from "../core/util.js";
import { Store } from "../core/store.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { CUSTOM_TYPE_OF } from "../core/rooms-data.js";
import { diffPlaces, planRooms } from "../core/rooms-logic.js";
import { propPlaces, roomsPanel } from "./rooms-ui.js";
import { editing } from "./spot-row.js";
import { houseDraft } from "./house-draft.js";

const reload = async () => { state.places = (await Store.listPlaces()) || []; };
/** 只重画「房间清单」这一块（整页重画会被表单保护拦住，而且会冲掉房间构成里还没保存的改动）；展开的房间卡片和滚动位置保持不变 */
function repaint() {
  const el = document.querySelector(".rooms-panel"); if (!el) return;
  const open = [...el.querySelectorAll("details.room-card[open]")].map((d) => d.dataset.room), y = window.scrollY;
  el.outerHTML = roomsPanel(houseDraft());
  for (const r of open) document.querySelector(`details.room-card[data-room="${r}"]`)?.setAttribute("open", "");
  window.scrollTo(0, y);
}
/** 在同一个房间里把点位上移 / 下移一格：先按现有顺序重新编号（旧数据 sort 可能有重复），再交换，只写变了的 */
async function shiftSpot(id, dir) {
  const p = state.places.find((q) => q.id === id); if (!p) return;
  const sibs = propPlaces().filter((q) => q.parent_id === p.parent_id).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)), i = sibs.findIndex((q) => q.id === id), j = i + dir;
  if (j < 0 || j >= sibs.length) return;
  [sibs[i], sibs[j]] = [sibs[j], sibs[i]];
  for (const [n, q] of sibs.entries()) if (q.sort !== n) await Store.savePlace({ id: q.id, sort: n });
  await reload();
}
const nextSort = (list) => list.reduce((m, p) => Math.max(m, p.sort ?? 0), -1) + 1;

/** 按房屋资料里的房间构成生成：只新增缺的房间和点位（不删、不覆盖用户改过的） */
async function generate(saveForm) {
  const f = $("#houseForm"); if (f && saveForm) await saveForm(f, { silent: true });   // 先把表单里的房间构成存进房屋资料
  const prof = state.houseProfile;
  if (!prof) { toast(t("先在「地区、房型与用途」里保存一次房屋资料。")); return false; }
  const mine = propPlaces(), plan = planRooms({ region: prof.region, houseType: prof.house_type, features: prof.features || [], layout: prof.layout });
  const d = diffPlaces(mine, plan), rows = [];
  let sort = nextSort(mine.filter((p) => p.kind === "room"));
  const base = { property_id: state.propertyId };
  for (const r of d.addRooms) {
    const id = uid();
    rows.push({ ...base, id, kind: "room", type: r.type, key: r.key, name: r.name, name_en: r.en, floor: r.floor ?? null, sort: sort++, enabled: true });
    r.spots.forEach((s, i) => rows.push({ ...base, id: uid(), parent_id: id, kind: "spot", type: null, key: s.key, name: s.name, name_en: s.en, built_in: s.builtIn, sort: i, enabled: true }));
  }
  for (const a of d.addSpots) rows.push({ ...base, id: uid(), parent_id: a.roomId, kind: "spot", key: a.spot.key, name: a.spot.name, name_en: a.spot.en, built_in: a.spot.builtIn, sort: nextSort(mine.filter((p) => p.parent_id === a.roomId)), enabled: true });
  if (!rows.length) { toast(t("房间清单已经是最新的。")); return true; }
  await Store.addPlaces(rows); await reload();
  toast(t("已新增 {r} 个房间、{s} 个点位", { r: d.addRooms.length, s: rows.filter((x) => x.kind === "spot").length }));
  return true;
}

export async function roomsAction(action, el, { saveForm }) {
  if (action === "room-generate") { if (await generate(saveForm)) repaint(); return; }
  if (action === "room-add") {
    const box = el.closest(".spot-add")?.querySelector("[data-room-new]"), name = (box?.value || "").trim(); if (!name) return;
    const grp = el.closest(".spot-add")?.querySelector("[data-room-new-group]")?.value;
    await Store.addPlaces([{ id: uid(), property_id: state.propertyId, kind: "room", type: CUSTOM_TYPE_OF[grp] ?? null, key: null, name, sort: nextSort(propPlaces().filter((p) => p.kind === "room")), enabled: true }]);
    await reload(); return repaint();
  }
  if (action === "room-spot-add") {
    const rid = el.dataset.id, box = el.closest(".spot-add")?.querySelector("[data-spot-new]"), name = (box?.value || "").trim(); if (!name) return;
    await Store.addPlaces([{ id: uid(), property_id: state.propertyId, parent_id: rid, kind: "spot", type: null, key: null, name, built_in: false, sort: nextSort(propPlaces().filter((p) => p.parent_id === rid)), enabled: true }]);
    await reload(); repaint(); document.querySelector(`details[data-room="${rid}"]`)?.setAttribute("open", ""); return;
  }
  if (action === "room-spot-edit" || action === "room-spot-move") {
    editing.id = el.dataset.id; editing.focus = action === "room-spot-move" ? "[data-spot-room]" : "[data-spot-zh]"; repaint();
    const p = state.places.find((q) => q.id === editing.id); if (p) document.querySelector(`details[data-room="${p.parent_id}"]`)?.setAttribute("open", "");
    document.querySelector(`[data-spot="${editing.id}"] ${editing.focus}`)?.focus(); return;
  }
  if (action === "room-spot-up" || action === "room-spot-down") { await shiftSpot(el.dataset.id, action === "room-spot-up" ? -1 : 1); return repaint(); }
  if (action === "room-spot-cancel") { editing.id = null; return repaint(); }
  if (action === "room-spot-toggle") {
    const p = state.places.find((q) => q.id === el.dataset.id); if (!p) return;
    await Store.savePlace({ id: p.id, enabled: p.enabled === false }); await reload(); return repaint();
  }
  if (action === "room-spot-save") {
    const row = el.closest("[data-spot]"), id = el.dataset.id, p = state.places.find((q) => q.id === id); if (!row || !p) return;
    const zh = row.querySelector("[data-spot-zh]").value.trim(), en = row.querySelector("[data-spot-en]").value.trim();
    if (!zh) { toast(t("中文名不能空")); return; }
    const patch = { id, name: zh, name_en: en || null }, to = row.querySelector("[data-spot-room]")?.value;
    if (to && to !== p.parent_id && !p.key) { patch.parent_id = to; patch.sort = nextSort(propPlaces().filter((q) => q.parent_id === to)); }
    await Store.savePlace(patch); editing.id = null;
    if (patch.parent_id) document.querySelector(`details[data-room="${patch.parent_id}"]`)?.setAttribute("open", ""); await reload(); return repaint();
  }
  if (action === "room-del") {
    const p = state.places.find((x) => x.id === el.dataset.id); if (!p || p.key) return;   // 模板来的只能停用，不能删（再生成会补回来）
    if (!confirmDelete(p.kind === "room" ? t("删除这个房间和里面的点位？放在里面的物品会变成「没有具体位置」。") : t("删除这个点位？"))) return;
    await Store.deletePlace(p.id); await reload(); return repaint();
  }
}

/** 改名 / 楼层 / 启用：存到 places，只重画当前页（别的房间卡片的展开状态不动） */
export async function roomsChange(e) {
  const el = e.target, id = el.dataset.placeId, kind = el.dataset.roomEdit, p = state.places.find((x) => x.id === id); if (!p) return;
  const patch = { id };
  if (kind === "name") { const v = el.value.trim(); if (!v) { el.value = p.name; return; } patch.name = v; if (p.key) patch.name_en = null; }   // 自己改的名字原样显示，不再套模板的英文名
  else if (kind === "name_en" && !p.key) patch.name_en = el.value.trim() || null;
  else if (kind === "floor") patch.floor = el.value === "" ? null : Number(el.value);
  else if (kind === "group" && !p.key) patch.type = CUSTOM_TYPE_OF[el.value] ?? null;   // 只有自建房间能换分组；模板房间的类型由模板定
  else if (kind === "on") patch.enabled = el.checked;
  await Store.savePlace(patch);
  Object.assign(p, patch);
  repaint();
}
