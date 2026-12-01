/* 房屋资料 →「房间与存放位置」（2026-11-30.9）：上半是「房间构成」（几房几卫、几层、有无洗衣房 / 书房……，存在房屋资料的 layout），
 * 下半是这套房产的房间清单（places 表）：按房间构成生成，每个房间可改名、停用、设楼层，点位同样；也可以自己加。
 * 生成 / 改名等动作在 rooms-actions.js；生成逻辑在 core/rooms-logic.js，模板在 core/rooms-data.js。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { CUSTOM_TYPE_OF, ROOM_GROUPS, ROOM_TYPES } from "../core/rooms-data.js";
import { diffPlaces, layoutOf, placeLabel, planRooms, splitFloors } from "../core/rooms-logic.js";
import { floorName, floorOptions, levelCount, livingLevels, suggestPlan } from "../core/rooms-levels.js";
import { finishRow, levelsTable, readLevels } from "./rooms-levels-ui.js";

/** 哪些开关在这个地区 / 房型下有意义（不相关的不显示，免得公寓看到阁楼） */
const TOGGLES = [
  ["dining", "独立餐厅", () => true], ["nook", "早餐角", (r, h) => r === "na" && h !== "apartment"], ["family", "家庭室", (r, h) => r === "na" && ["sfh", "townhome"].includes(h)],
  ["study", "书房 / 办公室", () => true], ["laundry", "洗衣房（独立房间）", () => true], ["mudroom", "玄关", () => true], ["attic", "阁楼", (r, h) => r === "na" && ["sfh", "townhome"].includes(h)],
  ["storage", "储物间", () => true], ["balcony", "阳台", (r, h) => r === "cn" || ["condo", "apartment"].includes(h)], ["storage_unit", "独立储藏间（楼里的 storage unit）", (r, h) => r === "cn" || ["condo", "apartment", "other"].includes(h)],
  ["walk_in", "主卧带步入式衣帽间", () => true],
];
const NUMS = [["beds", "卧室数", 0, 12], ["baths", "卫生间（全卫）", 0, 12], ["half_baths", "半卫（只有马桶和洗手台）", 0, 6], ["floors", "楼层数", 1, 6]];
const ATTIC_OPTIONS = [["storage", "放东西（不算一层）"], ["finished", "装修过，能住人（算一层）"]];
const BASEMENT_OPTIONS = [["unfinished", "没装修（只放东西）"], ["partial", "部分装修（一部分住人，还有设备房）"], ["full", "全装修（住人，留一个小设备间）"]];

/** 房间构成表单（放在房屋资料表单里；字段名 lay_*，读回见 readLayout）。地下室装修情况只在勾了「地下室」设施时出现 */
export function roomsFieldset(d) {
  const feats = d.features || [], hasBasement = feats.includes("basement");
  let L = layoutOf(d.layout, d.region, d.house_type, feats), lv = livingLevels(L, feats);
  const multi = levelCount(L, lv) >= 2;
  if (multi && !L.floor_plan) L = layoutOf({ ...(d.layout || {}), floors: L.floors, ...suggestPlan(L, splitFloors, lv) }, d.region, d.house_type, feats);   // 没填过每层分布：按建议分配预填，用户再改
  const [fk, flabel, flo, fhi] = NUMS.find(([k]) => k === "floors"), others = NUMS.filter(([k]) => k !== "floors");
  const floorsRow = `<div class="inline-field"><label for="layFloors">${t(flabel)}</label><input id="layFloors" name="lay_floors" type="number" inputmode="numeric" min="${flo}" max="${fhi}" value="${L[fk]}"></div>`;   // 楼层数：名称和输入框同一行、垂直居中
  const basementRow = hasBasement ? finishRow({ id: "layBasement", name: "lay_basement_finish", label: "地下室装修情况", value: L.basement_finish, options: BASEMENT_OPTIONS,
    hint: "部分 / 全装修：地下室算一层，下面的「每层的房间」会多一行；设备储物间仍会保留。" }) : "";
  const atticRow = L.attic && TOGGLES.some(([k, , on]) => k === "attic" && on(d.region, d.house_type)) ? finishRow({ id: "layAttic", name: "lay_attic_finish", label: "阁楼", value: L.attic_finish, options: ATTIC_OPTIONS,
    hint: "装修过、能住人的阁楼算一层：「每层的房间」表里会多一行，房间的楼层下拉里也会有「阁楼」。" }) : "";
  return `<fieldset>
    <legend>${t("房间构成")}</legend>
    <p class="hint" style="margin-top:0">${t("填几房几卫、几层，再勾一下有哪些独立房间，下面会自动生成这套房子的房间清单；不填也有一份按房型给的默认值。地下室、车库、草坪、露台来自「家里有这些设施」。")}</p>
    ${floorsRow}${basementRow}
    ${multi ? "" : `<div class="form-grid">${others.map(([k, label, lo, hi]) => `<label>${t(label)}<input name="lay_${k}" type="number" inputmode="numeric" min="${lo}" max="${hi}" value="${L[k]}"></label>`).join("")}</div>`}
    ${multi ? levelsTable(L) : ""}
    <div class="check-grid" style="margin-top:10px">${TOGGLES.filter(([, , on]) => on(d.region, d.house_type)).map(([k, label]) => `<label class="check"><input type="checkbox" name="lay_${k}" ${L[k] ? "checked" : ""}><span>${t(label)}</span></label>`).join("")}</div>
    ${atticRow}
  </fieldset>`;
}
/** 把表单里的房间构成读回 layout（只读页面上有的字段，其余保留原来的值） */
export function readLayout(form, d) {
  const fe = form.elements, out = { ...(d.layout || {}) };
  for (const [k, , lo, hi] of NUMS) if (fe[`lay_${k}`]) { const n = Math.round(Number(fe[`lay_${k}`].value)); out[k] = Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }
  if (fe.lay_basement_finish) out.basement_finish = fe.lay_basement_finish.value;
  if (fe.lay_attic_finish) out.attic_finish = fe.lay_attic_finish.value;
  readLevels(fe, out);   // 每层的房间表（总数 = 各层之和）
  for (const [k] of TOGGLES) if (fe[`lay_${k}`]) out[k] = !!fe[`lay_${k}`].checked;
  return out;
}

/** 当前这套房产的房间（含点位），按 sort */
export const propPlaces = () => (state.places || []).filter((p) => p.property_id && p.property_id === state.propertyId);
/** 显示名：模板自带的有中英文（name_en）；自己起 / 改过的名字走「自定义名称的翻译」（设置 → 存放位置 → 翻译），没填翻译就原样显示 */
const shown = (p, all) => placeLabel({ ...p, name: p.name_en ? p.name : t(p.name) }, all, lang === "en");

/** 自建的房间 / 点位（没有模板 key）：名字固定存中文名 name，另有「英文名」name_en 单独存；模板的仍是英文模式显示 name_en */
const nameVal = (p) => (p.key && lang === "en" ? p.name_en || p.name : p.name);
const enField = (p) => (p.key ? "" : `<input class="name-en" data-room-edit="name_en" data-place-id="${p.id}" maxlength="40" aria-label="${esc(t("英文名"))}" placeholder="${esc(t("英文名（选填）"))}" value="${esc(p.name_en || "")}">`);
function spotRow(s) {
  return `<li class="spot-row ${s.enabled === false ? "is-off" : ""}"><input data-room-edit="name" data-place-id="${s.id}" maxlength="30" aria-label="${esc(t("点位名称"))}" value="${esc(nameVal(s))}">
    <label class="check-inline"><input type="checkbox" data-room-edit="on" data-place-id="${s.id}" ${s.enabled !== false ? "checked" : ""}><span>${t("启用")}</span></label>
    ${s.key ? `<span class="muted">${t(s.built_in ? "房屋自带" : "家具 / 家电")}</span>` : `<button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="room-del" data-id="${s.id}" aria-label="${esc(t("删除点位"))}">${t("删除")}</button>`}${enField(s)}</li>`;
}
function roomCard(r, all, spots, L, LV) {
  const kids = spots.filter((s) => s.parent_id === r.id).sort((a, b) => a.sort - b.sort), off = r.enabled === false;
  return `<details class="room-card ${off ? "is-off" : ""}" data-room="${r.id}"><summary><b>${esc(shown(r, all))}</b>
      <span class="muted">${t("{n} 个点位", { n: kids.filter((s) => s.enabled !== false).length })}${off ? ` · ${t("已停用")}` : ""}</span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
    <div class="room-body">
      <div class="form-grid">
        <label>${t("房间名称")}<input data-room-edit="name" data-place-id="${r.id}" maxlength="30" value="${esc(nameVal(r))}"></label>
        ${r.key ? "" : `<label>${t("英文名")}${enField(r).replace('class="name-en" ', "")}</label>`}
        <label>${t("楼层")}<select data-room-edit="floor" data-place-id="${r.id}"><option value="">${t("未设")}</option>${floorOptions(L, r.floor, LV).map((n) => `<option value="${n}" ${r.floor === n ? "selected" : ""}>${esc(floorName(n, t))}</option>`).join("")}</select></label>
        ${r.key ? "" : `<label>${t("所属分组")}${groupSelect(`data-room-edit="group" data-place-id="${r.id}"`, ROOM_GROUP_OF(r))}</label>`}
        <label class="check-inline"><input type="checkbox" data-room-edit="on" data-place-id="${r.id}" ${!off ? "checked" : ""}><span>${t("启用这个房间")}</span></label>
      </div>
      <ul class="spot-list">${kids.map(spotRow).join("")}</ul>
      <div class="spot-add"><input data-spot-new="${r.id}" maxlength="30" placeholder="${esc(t("新增点位，例如：墙角置物架"))}"><button type="button" class="ui-btn" data-size="sm" data-action="room-spot-add" data-id="${r.id}">${t("＋ 添加点位")}</button></div>
      ${r.key ? "" : `<p style="margin:10px 0 0"><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="room-del" data-id="${r.id}">${t("删除这个房间")}</button></p>`}
    </div></details>`;
}
/** 房间清单：生成按钮（说明会新增几个房间、几个点位）+ 按类型分组的房间卡片 + 自己加房间 */
export function roomsPanel(d) {
  const mine = propPlaces(), rooms = mine.filter((p) => p.kind === "room").sort((a, b) => a.sort - b.sort), spots = mine.filter((p) => p.kind === "spot");
  const L = layoutOf(d.layout, d.region, d.house_type, d.features || []), LV = livingLevels(L, d.features || []);
  const plan = planRooms({ region: d.region, houseType: d.house_type, features: d.features || [], layout: d.layout });
  const diff = diffPlaces(mine, plan), addN = diff.addRooms.length, spotN = diff.addRooms.reduce((n, r) => n + r.spots.length, 0) + diff.addSpots.length;
  const note = !rooms.length ? t("还没有房间：点下面的按钮，按上面的房间构成生成（共 {n} 个房间）。", { n: plan.length })
    : addN || spotN ? t("按现在的房间构成，还可以新增 {r} 个房间、{s} 个点位（不会改动你已有的、改过名的）。", { r: addN, s: spotN })
    : t("房间清单和房间构成一致。");
  const retired = diff.retired.length ? `<p class="hint">${t("房间构成里已经没有：{list}。要的话保留，不要就在下面停用。", { list: diff.retired.map((p) => esc(shown(p, rooms))).join("、") })}</p>` : "";
  const groups = ROOM_GROUPS.map((g) => ({ g, list: rooms.filter((r) => (ROOM_GROUP_OF(r)) === g.id) })).filter((x) => x.list.length);
  return `<fieldset class="rooms-panel">
    <legend>${t("房间清单")}</legend>
    <p class="muted" style="margin-top:0" role="status">${note}</p>${retired}
    <p><button type="button" class="ui-btn" data-tone="primary" data-action="room-generate">${rooms.length ? t("按房间构成更新房间清单") : t("生成房间清单")}</button></p>
    ${groups.map(({ g, list }) => `<h4 class="sub-legend">${esc(t(g.zh))}</h4><div class="room-grid">${list.map((r) => roomCard(r, rooms, spots, L, LV)).join("")}</div>`).join("")}
    <div class="spot-add" style="margin-top:12px"><input data-room-new maxlength="30" placeholder="${esc(t("新增房间，例如：游戏室"))}">${groupSelect("data-room-new-group aria-label=\"" + esc(t("所属分组")) + "\"", "living")}<button type="button" class="ui-btn" data-size="sm" data-action="room-add">${t("＋ 添加房间")}</button></div>
  </fieldset>`;
}
/** 房间属于哪个分组：模板房间按类型；自建的放「储物」旁边的「其他」→ 归到 storage 组 */
/** 分组下拉（自建房间用）：cur = 当前分组 id */
const groupSelect = (attrs, cur) => `<select ${attrs}>${ROOM_GROUPS.map((g) => `<option value="${g.id}" ${g.id === cur ? "selected" : ""}>${esc(t(g.zh))}</option>`).join("")}</select>`;
const ROOM_GROUP_OF = (r) => ROOM_TYPES[r.type]?.group || "storage";

/** 房屋资料「房间与存放位置」分区的编辑页内容 */
export const roomsEditBody = (d) => `${roomsFieldset(d)}${roomsPanel(d)}`;
/** 分区列表页里这一块的摘要 */
export function roomsSummary(d) {
  const mine = propPlaces(), rooms = mine.filter((p) => p.kind === "room" && p.enabled !== false), spots = mine.filter((p) => p.kind === "spot" && p.enabled !== false);
  return { rooms: rooms.length, spots: spots.length, names: rooms.map((r) => shown(r, mine)), d };
}
