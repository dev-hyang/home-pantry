/* 房间里的一个点位 = 一行记录（2026-12-01.9）：
 *   名字 + 小标签（自建 / 房屋自带 / 家具家电 / 已停用），下面一行小字是另一种语言的名字；
 *   操作收进右侧「⋯」菜单：编辑、启用 / 停用、上移 / 下移、移到别的房间（自建的）、删除（自建的）。手机长按、电脑右键同一份菜单；
 *   电脑悬停时再露出「编辑」「启用 / 停用」两个快捷按钮。
 * 编辑 = 这一行就地换成输入框（中文名、英文名、自建的还有类型和所在房间）+ 取消 / 保存，系统点位也能改。
 * 没保存的输入记成草稿（editing.drafts）：折叠房间、重画清单、去展开别的房间回来，都还在；保存 / 取消才清掉。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { lpAttr } from "../core/long-press.js";
import { moreMenu } from "../core/more-menu.js";
import { placeUsage, usageBadge } from "./place-usage.js";
import { canSplit } from "../core/spot-split.js";

/** 编辑状态：ids = 正在编辑的点位；drafts[id] = { zh, en, kind, room }（改过的字段）。只在本页内存里，换页就清 */
export const editing = { ids: new Set(), drafts: {}, focus: null };
export const stopEditing = (id) => { editing.ids.delete(id); delete editing.drafts[id]; };

/** 主行 / 副行：中文界面中文在上、英文在下；英文界面反过来。没有另一种语言的名字就不显示副行 */
export function spotNames(s) {
  const zh = s.name, en = s.name_en || "";
  if (lang === "en") return { main: en || t(zh), sub: en && en !== zh ? zh : "" };
  return { main: zh, sub: en && en !== zh ? en : "" };
}

const badge = (text, tone) => `<span class="ui-badge" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-soft>${esc(text)}</span>`;

/** 菜单项：行尾「⋯」、长按、右键、悬停快捷按钮用同一份。pos = { i, n }：这个点位在房间里排第几、共几个（决定上移 / 下移出不出现） */
export function spotMenu(s, pos = { i: 0, n: 1 }) {
  const id = { id: s.id }, on = s.enabled !== false;
  return [
    { label: t("编辑"), action: "room-spot-edit", data: id },
    { label: on ? t("停用") : t("启用"), action: "room-spot-toggle", data: id },
    pos.i > 0 && { label: t("上移"), action: "room-spot-up", data: id },
    pos.i < pos.n - 1 && { label: t("下移"), action: "room-spot-down", data: id },
    canSplit(s) && { label: t("按方位拆分"), action: "room-spot-split", data: id },   // 内墙面 / 外墙面 / 墙角 → 东西南北的自建点位
    !s.asset_id && { label: t("移到别的房间"), action: "room-spot-move", data: id },   // 房屋的系统点位也能挪（冷冻柜可能放在别的房间）：diffPlaces 把挪走的算「已有」，不会在原房间再补；车辆的点位另有同步逻辑，不开放
    !s.key && { label: t("删除"), action: "room-del", data: id, danger: true },
  ].filter(Boolean);
}

/** 编辑行的一个控件：data-room-edit="draft" 让每次改动都记进草稿（change.js → roomsChange） */
const ctl = (s, f) => `data-room-edit="draft" data-place-id="${s.id}" data-spot-field="${f}"`;
const lab = (txt, control) => `<label class="spot-edit-f">${t(txt)}${control}</label>`;
const sel = (s, f, opts, cur) => `<select ${ctl(s, f)} data-spot-${f}>${opts.map(([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;

function editRow(s, rooms) {
  const d = editing.drafts[s.id] || {}, zh = d.zh ?? s.name, en = d.en ?? (s.name_en || "");
  const zhF = lab("中文名", `<input ${ctl(s, "zh")} data-spot-zh maxlength="30" value="${esc(zh)}">`);
  const enF = lab("英文名", `<input ${ctl(s, "en")} data-spot-en maxlength="40" value="${esc(en)}" placeholder="${esc(t("英文名（选填）"))}">`);
  const kindF = s.key || s.asset_id ? "" : lab("类型", sel(s, "kind", [["furniture", t("家具 / 家电")], ["built_in", t("房屋自带")]], d.kind ?? (s.built_in ? "built_in" : "furniture")));
  const custom = kindF + (s.asset_id ? "" : lab("所在房间", sel(s, "room", rooms.map((r) => [r.id, r.label]), d.room ?? s.parent_id)));
  return `<li class="ui-row spot-row2 is-editing" data-variant="record" data-spot="${s.id}">
    <div class="spot-edit">${lang === "en" ? enF + zhF : zhF + enF}${custom}</div>
    <div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-action="room-spot-cancel" data-id="${s.id}">${t("取消")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="room-spot-save" data-id="${s.id}">${t("保存")}</button></div>
  </li>`;
}

/** rooms = [{ id, label }]：编辑时「所在房间」下拉的选项 */
export function spotRow(s, pos, rooms = []) {
  if (editing.ids.has(s.id)) return editRow(s, rooms);
  const { main, sub } = spotNames(s), on = s.enabled !== false, items = spotMenu(s, pos);
  const kind = (s.key ? "" : badge(t("自建"), "accent")) + (s.asset_id ? "" : badge(t(s.built_in ? "房屋自带" : "家具 / 家电")));   // 车内的点位没有「房屋自带 / 家具家电」之分
  return `<li class="ui-row spot-row2${on ? "" : " is-off"}" data-variant="record" ${lpAttr(items, main)}>
    <div class="spot-main"><div class="spot-name"><b>${esc(main)}</b>${kind}${on ? "" : badge(t("已停用"), "caution")}${usageBadge(placeUsage()(s), s.id)}</div>${sub ? `<small class="spot-sub">${esc(sub)}</small>` : ""}</div>
    <span class="spot-quick"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="room-spot-edit" data-id="${s.id}">${t("编辑")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="room-spot-toggle" data-id="${s.id}">${on ? t("停用") : t("启用")}</button></span>
    ${moreMenu(items, { label: `${main} · ${t("更多操作")}` })}
  </li>`;
}
