/* 房间清单里的「分组」和「房间卡片」（2026-12-01.11）：
 *   分组 = 可折叠的 <details>（默认展开），标题后面小字统计「房间 启用 3/共 5 · 点位 启用 23/共 65」；
 *   房间卡片标题 = 当前语言的名字 + 小字另一种语言 + 「已停用」标签；展开后中英文名两个字段（英文界面英文在前）。
 * 同一分组里展开一个房间会把另一个折叠回去（room-toggle，rooms-actions.js）。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { ROOM_GROUPS, ROOM_TYPES } from "../core/rooms-data.js";
import { placeLabel } from "../core/rooms-logic.js";
import { floorName, floorOptions } from "../core/rooms-levels.js";
import { spotRow } from "./spot-row.js";
import { placeUsage, usageBadge } from "./place-usage.js";

/** 显示名：房间 / 点位的中文名在 name、英文名在 name_en（每行自己填，系统生成的自带）；没有英文名就用 t() 兜底（站内字典），再没有就原样显示 */
export const shown = (p, all) => placeLabel({ ...p, name: p.name_en ? p.name : t(p.name) }, all, lang === "en");
/** 房间属于哪个分组：模板房间按类型；自建的按选的分组（通用类型），没有类型的归「储物」 */
export const ROOM_GROUP_OF = (r) => ROOM_TYPES[r.type]?.group || "storage";
/** 分组下拉（自建房间用）：cur = 当前分组 id */
const groupSelect = (attrs, cur) => `<select ${attrs}>${ROOM_GROUPS.map((g) => `<option value="${g.id}" ${g.id === cur ? "selected" : ""}>${esc(t(g.zh))}</option>`).join("")}</select>`;

const badge = (text, tone) => `<span class="ui-badge" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-soft>${esc(text)}</span>`;
/** 标题 / 小字：当前语言的名字在上，另一种语言（有而且不一样）在下 */
function roomNames(r, all) {
  const main = shown(r, all), other = placeLabel(r, all, lang !== "en");
  return { main, sub: other && other !== main ? other : "" };
}

export function roomCard(r, all, spots, L, LV) {
  const kids = spots.filter((s) => s.parent_id === r.id).sort((a, b) => a.sort - b.sort), off = r.enabled === false, { main, sub } = roomNames(r, all);
  const nameF = (txt, kind, val, extra = "") => `<label>${t(txt)}<input data-room-edit="${kind}" data-place-id="${r.id}" maxlength="${kind === "name" ? 30 : 40}" value="${esc(val)}"${extra}></label>`;
  const zhF = nameF("中文名", "name", r.name), enF = nameF("英文名", "name_en", r.name_en || "", ` placeholder="${esc(t("英文名（选填）"))}"`);
  const rooms = all.map((x) => ({ id: x.id, label: shown(x, all) }));
  return `<details class="room-card ${off ? "is-off" : ""}" data-room="${r.id}"><summary data-action="room-toggle" data-id="${r.id}">
      <span class="room-title"><b>${esc(main)}</b>${sub ? `<small class="room-sub">${esc(sub)}</small>` : ""}${off ? badge(t("已停用"), "caution") : ""}${usageBadge(placeUsage()(r), r.id)}</span>
      <span class="muted">${t("{n} 个点位", { n: kids.filter((s) => s.enabled !== false).length })}</span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
    <div class="room-body">
      <div class="form-grid">
        ${lang === "en" ? enF + zhF : zhF + enF}
        ${r.asset_id ? "" : `<label>${t("楼层")}<select data-room-edit="floor" data-place-id="${r.id}"><option value="">${t("未设")}</option>${floorOptions(L, r.floor, LV).map((n) => `<option value="${n}" ${r.floor === n ? "selected" : ""}>${esc(floorName(n, t))}</option>`).join("")}</select></label>`}
        ${r.key || r.asset_id ? "" : `<label>${t("所属分组")}${groupSelect(`data-room-edit="group" data-place-id="${r.id}"`, ROOM_GROUP_OF(r))}</label>`}
        <label class="check-inline"><input type="checkbox" data-room-edit="on" data-place-id="${r.id}" ${!off ? "checked" : ""}><span>${t("启用这个房间")}</span></label>
      </div>
      <ul class="spot-list">${kids.map((s, i) => spotRow(s, { i, n: kids.length }, rooms)).join("")}</ul>
      <p class="room-acts"><button type="button" class="ui-btn" data-size="sm" data-action="room-spot-add-open" data-id="${r.id}">${t("＋ 添加点位")}</button>${r.key ? "" : `<button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="room-del" data-id="${r.id}">${t("删除这个房间")}</button>`}</p>
    </div></details>`;
}

/** 一个分组：标题 + 统计 + 房间卡片；默认展开（折叠状态不记，只在同一页重画时保持） */
export function groupBlock(g, list, rooms, spots, L, LV) {
  const ids = new Set(list.map((r) => r.id)), sp = spots.filter((s) => ids.has(s.parent_id)), on = (x) => x.enabled !== false;
  const stats = `${t("房间 启用 {a}/共 {b}", { a: list.filter(on).length, b: list.length })} · ${t("点位 启用 {a}/共 {b}", { a: sp.filter(on).length, b: sp.length })}`;
  return `<details class="room-group" data-group="${g.id}" open><summary class="sub-legend"><span class="grp-title"><b>${esc(t(g.zh))}</b><small class="grp-stats">${esc(stats)}</small></span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
    <div class="room-grid">${list.map((r) => roomCard(r, rooms, spots, L, LV)).join("")}</div></details>`;
}
