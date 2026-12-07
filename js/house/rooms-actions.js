/* 房间与存放位置的操作（2026-11-30.9）：生成 / 更新房间清单、自己加房间 / 点位、删除自建的、改名 / 楼层 / 启用（change 事件）。
 * 点击走 click.js 的 room- 前缀，改动走 change.js 里带 data-room-edit 的控件；写 places 表后只重读 places，不整轮 refresh。 */
import { $, confirmDelete, toast, uid } from "../core/util.js";
import { Store } from "../core/store.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { CUSTOM_TYPE_OF } from "../core/rooms-data.js";
import { diffPlaces, planRooms } from "../core/rooms-logic.js";
import { propPlaces, roomsPanel } from "./rooms-ui.js";
import { editing, stopEditing } from "./spot-row.js";
import { askRoom, askSpot, askSplit } from "./place-dialog.js";
import { canSplit, splitDirs, splitSpots } from "../core/spot-split.js";
import { shown } from "./room-card.js";
import { syncVehicle } from "../pantry/place-picker.js";
import { vehiclePanel } from "./vehicle-places.js";
import { houseDraft } from "./house-draft.js";
import { checkDelete, confirmDisable, placeUsage } from "./place-usage.js";

const reload = async () => { state.places = (await Store.listPlaces()) || []; };
/** 只重画「房间清单」这一块（整页重画会被表单保护拦住，而且会冲掉房间构成里还没保存的改动）；展开的房间卡片和滚动位置保持不变 */
function repaint() {
  const el = document.querySelector(".rooms-panel"); if (!el) return;
  const open = [...el.querySelectorAll("details.room-card[open]")].map((d) => d.dataset.room), y = window.scrollY;
  const shut = [...el.querySelectorAll("details.room-group:not([open])")].map((d) => d.dataset.group);   // 分组折叠只在本页保持，不跨次记
  const veh = el.dataset.veh && state.assets.find((x) => x.id === el.dataset.veh);   // 车辆页里的「区域与点位」
  el.outerHTML = veh ? vehiclePanel(veh) : roomsPanel(houseDraft());
  for (const r of open) document.querySelector(`details.room-card[data-room="${r}"]`)?.setAttribute("open", "");
  for (const g of shut) document.querySelector(`details.room-group[data-group="${g}"]`)?.removeAttribute("open");
  window.scrollTo(0, y);
}
/** 展开一个房间（连它的分组），同组里别的房间折叠回去——折叠不丢没保存的编辑（草稿在 editing.drafts） */
function openCard(id) {
  const card = document.querySelector(`details.room-card[data-room="${id}"]`); if (!card) return;
  card.closest("details.room-group")?.setAttribute("open", "");
  card.closest(".room-grid")?.querySelectorAll("details.room-card[open]").forEach((d) => { if (d !== card) d.removeAttribute("open"); });
  card.setAttribute("open", "");
}
/** 在同一个房间里把点位上移 / 下移一格：先按现有顺序重新编号（旧数据 sort 可能有重复），再交换，只写变了的 */
async function shiftSpot(id, dir) {
  const p = state.places.find((q) => q.id === id); if (!p) return;
  const sibs = state.places.filter((q) => q.parent_id === p.parent_id).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)), i = sibs.findIndex((q) => q.id === id), j = i + dir;
  if (j < 0 || j >= sibs.length) return;
  [sibs[i], sibs[j]] = [sibs[j], sibs[i]];
  for (const [n, q] of sibs.entries()) if (q.sort !== n) await Store.savePlace({ id: q.id, sort: n });
  await reload();
}
/** 同一个归属（同一套房产 / 同一辆车）里的房间 */
const sameOwner = (p) => state.places.filter((q) => q.kind === "room" && (p.asset_id ? q.asset_id === p.asset_id : !q.asset_id && q.property_id === p.property_id)).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
const ownerOf = (p) => (p.asset_id ? { asset_id: p.asset_id } : { property_id: p.property_id });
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

/** 按方位拆分：新建几个自建点位（房屋自带、同一房间），笼统的那个没人用就停用（模板点位不能删，停用后更新房间清单也不会补回来）；有物品在用就留着，让用户自己搬 */
async function splitSpot(id) {
  const p = state.places.find((q) => q.id === id); if (!canSplit(p)) return;
  const picked = await askSplit(shown(p, state.places), splitDirs(p.key)); if (!picked) return;
  const sibs = state.places.filter((q) => q.parent_id === p.parent_id), fresh = splitSpots(p.key, picked, sibs.map((q) => q.name));
  if (!fresh.length) { toast(t("这些方位已经有了。")); return; }
  let sort = nextSort(sibs);
  await Store.addPlaces(fresh.map((s) => ({ id: uid(), ...ownerOf(p), parent_id: p.parent_id, kind: "spot", type: null, key: null, name: s.zh, name_en: s.en, built_in: true, sort: sort++, enabled: true })));
  const used = placeUsage()(p).total > 0;
  if (!used) await Store.savePlace({ id: p.id, enabled: false });
  await reload(); repaint(); openCard(p.parent_id);
  toast(used ? t("已拆出 {n} 个点位；「{name}」里还有东西，先保留", { n: fresh.length, name: shown(p, state.places) }) : t("已拆出 {n} 个点位，原来的笼统点位已停用", { n: fresh.length }));
}

export async function roomsAction(action, el, { saveForm }) {
  if (action === "room-generate") { if (await generate(saveForm)) repaint(); return; }
  if (action === "room-toggle") {   // 展开 / 折叠本身交给 <details>；等它切换完（下一轮），若是展开了，把同组别的房间折叠回去
    const d = el.closest("details");
    setTimeout(() => { if (d?.open) d.closest(".room-grid")?.querySelectorAll("details.room-card[open]").forEach((o) => { if (o !== d) o.removeAttribute("open"); }); }, 0);
    return;
  }
  if (action === "room-veh-sync") { const n = await syncVehicle(el.dataset.id); toast(n ? t("已补上 {n} 个", { n }) : t("已经是最新的")); return repaint(); }
  if (action === "room-add-open") {
    const asset = el.dataset.asset, v = await askRoom({ vehicle: !!asset }); if (!v) return;
    const id = uid(), owner = asset ? { asset_id: asset } : { property_id: state.propertyId };
    const siblings = asset ? state.places.filter((p) => p.asset_id === asset && p.kind === "room") : propPlaces().filter((p) => p.kind === "room");
    await Store.addPlaces([{ id, ...owner, kind: "room", type: asset ? null : CUSTOM_TYPE_OF[v.group] ?? null, key: null, name: v.zh, name_en: v.en || null, sort: nextSort(siblings), enabled: v.on }]);
    await reload(); repaint(); openCard(id); return;
  }
  if (action === "room-spot-add-open") {
    const from = state.places.find((p) => p.id === el.dataset.id), rooms = from ? sameOwner(from) : propPlaces().filter((p) => p.kind === "room").sort((p, q) => p.sort - q.sort), all = rooms.map((r) => ({ id: r.id, label: shown(r, rooms) }));
    const v = await askSpot(all, el.dataset.id, { vehicle: !!from?.asset_id }); if (!v) return;
    await Store.addPlaces([{ id: uid(), ...(from ? ownerOf(from) : { property_id: state.propertyId }), parent_id: v.roomId, kind: "spot", type: null, key: null, name: v.zh, name_en: v.en || null, built_in: v.built_in, sort: nextSort(state.places.filter((p) => p.parent_id === v.roomId)), enabled: true }]);
    await reload(); repaint(); openCard(v.roomId); return;
  }
  if (action === "room-spot-edit" || action === "room-spot-move") {
    const id = el.dataset.id, p = state.places.find((q) => q.id === id); if (!p) return;
    editing.ids.add(id); editing.focus = action === "room-spot-move" ? "[data-spot-room]" : "[data-spot-zh]"; repaint(); openCard(p.parent_id);
    document.querySelector(`[data-spot="${id}"] ${editing.focus}`)?.focus(); return;
  }
  if (action === "room-use-list") { const p = state.places.find((q) => q.id === el.dataset.id); if (p) (await import("./place-things-dialog.js")).openPlaceThings(p); return; }
  if (action === "room-spot-split") return splitSpot(el.dataset.id);
  if (action === "room-spot-up" || action === "room-spot-down") { await shiftSpot(el.dataset.id, action === "room-spot-up" ? -1 : 1); return repaint(); }
  if (action === "room-spot-cancel") { stopEditing(el.dataset.id); return repaint(); }
  if (action === "room-spot-toggle") {
    const p = state.places.find((q) => q.id === el.dataset.id); if (!p) return;
    if (p.enabled !== false && !(await confirmDisable(p))) return;   // 有物品 / 设备在用：先问一句
    await Store.savePlace({ id: p.id, enabled: p.enabled === false }); await reload(); return repaint();
  }
  if (action === "room-spot-save") {
    const row = el.closest("[data-spot]"), id = el.dataset.id, p = state.places.find((q) => q.id === id); if (!row || !p) return;
    const zh = row.querySelector("[data-spot-zh]").value.trim(), en = row.querySelector("[data-spot-en]").value.trim();
    if (!zh) { toast(t("中文名不能空")); return; }
    const patch = { id, name: zh, name_en: en || null }, to = row.querySelector("[data-spot-room]")?.value, kind = row.querySelector("[data-spot-kind]")?.value;
    if (!p.key && kind) patch.built_in = kind === "built_in";
    if (to && to !== p.parent_id && !p.asset_id) { patch.parent_id = to; patch.sort = nextSort(state.places.filter((q) => q.parent_id === to)); }
    await Store.savePlace(patch); stopEditing(id); await reload(); repaint(); openCard(patch.parent_id || p.parent_id); return;
  }
  if (action === "room-del") {
    const p = state.places.find((x) => x.id === el.dataset.id); if (!p || p.key) return;   // 模板来的只能停用，不能删（再生成会补回来）
    const use = await checkDelete(p);   // 有物品 / 设备在用：不让直接删，只能改成停用
    if (use === "cancel") return;
    if (use === "disable") { await Store.savePlace({ id: p.id, enabled: false }); await reload(); return repaint(); }
    if (!confirmDelete(p.kind === "room" ? t("删除这个房间和里面的点位？") : t("删除这个点位？"))) return;
    await Store.deletePlace(p.id); await reload(); return repaint();
  }
}

/** 改名（中文 / 英文分开）/ 楼层 / 启用 / 点位编辑草稿：存到 places，只重画当前页（别的房间卡片的展开状态不动） */
export async function roomsChange(e) {
  const el = e.target, id = el.dataset.placeId, kind = el.dataset.roomEdit, p = state.places.find((x) => x.id === id); if (!p) return;
  if (kind === "draft") { (editing.drafts[id] ||= {})[el.dataset.spotField] = el.value; return; }   // 点位编辑行没保存的输入：记成草稿，不写库
  const patch = { id };
  if (kind === "name") { const v = el.value.trim(); if (!v) { el.value = p.name; return; } patch.name = v; }   // 中文名、英文名各存各的，互不清空
  else if (kind === "name_en") patch.name_en = el.value.trim() || null;
  else if (kind === "floor") patch.floor = el.value === "" ? null : Number(el.value);
  else if (kind === "group" && !p.key) patch.type = CUSTOM_TYPE_OF[el.value] ?? null;   // 只有自建房间能换分组；模板房间的类型由模板定
  else if (kind === "on") { if (!el.checked && !(await confirmDisable(p))) { el.checked = true; return; } patch.enabled = el.checked; }   // 停用有人在用的房间：先确认，取消就把勾勾回去
  await Store.savePlace(patch);
  Object.assign(p, patch);
  repaint();
}
