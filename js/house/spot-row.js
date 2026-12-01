/* 房间里的一个点位 = 一行记录（2026-12-01.9）：
 *   中文名 + 小标签（房屋自带 / 家具家电 / 自建 / 已停用），下面一行小字是另一种语言的名字；
 *   操作收进右侧「⋯」菜单：编辑、启用 / 停用、删除（只有自建的）。手机长按、电脑右键同一份菜单；电脑悬停时再露出「编辑」「启用 / 停用」两个快捷按钮。
 * 编辑 = 这一行就地换成两个输入框（中文名 + 英文名）+ 取消 / 保存，系统点位也能改。 */
import { esc } from "../core/util.js";
import { lang, t } from "../core/i18n.js";
import { lpAttr } from "../core/long-press.js";
import { moreMenu } from "../core/more-menu.js";

/** 正在编辑的点位 id（只在这个模块里记，重画房间清单时靠它还原） */
export const editing = { id: null, focus: null };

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
    !s.key && { label: t("移到别的房间"), action: "room-spot-move", data: id },   // 系统点位带模板 key，挪走后「更新房间清单」会在原房间再补一个，所以只有自建的能挪
    !s.key && { label: t("删除"), action: "room-del", data: id, danger: true },
  ].filter(Boolean);
}

const roomSelect = (s, rooms) => `<label class="spot-edit-f">${t("所在房间")}<select data-spot-room>${rooms.map((r) => `<option value="${r.id}" ${r.id === s.parent_id ? "selected" : ""}>${esc(r.label)}</option>`).join("")}</select></label>`;
function editRow(s, rooms) {
  const lab = (txt, attr, val, max, ph = "") => `<label class="spot-edit-f">${t(txt)}<input ${attr} maxlength="${max}" value="${esc(val)}"${ph ? ` placeholder="${esc(ph)}"` : ""}></label>`;
  return `<li class="ui-row spot-row2 is-editing" data-variant="record" data-spot="${s.id}">
    <div class="spot-edit">${lab("中文名", "data-spot-zh", s.name, 30)}${lab("英文名", "data-spot-en", s.name_en || "", 40, t("英文名（选填）"))}${s.key ? "" : roomSelect(s, rooms)}</div>
    <div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-action="room-spot-cancel">${t("取消")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="room-spot-save" data-id="${s.id}">${t("保存")}</button></div>
  </li>`;
}

/** rooms = [{ id, label }]：编辑时「所在房间」下拉的选项 */
export function spotRow(s, pos, rooms = []) {
  if (editing.id === s.id) return editRow(s, rooms);
  const { main, sub } = spotNames(s), on = s.enabled !== false, items = spotMenu(s, pos);
  const kind = s.key ? badge(t(s.built_in ? "房屋自带" : "家具 / 家电")) : badge(t("自建"), "accent");
  return `<li class="ui-row spot-row2${on ? "" : " is-off"}" data-variant="record" ${lpAttr(items, main)}>
    <div class="spot-main"><div class="spot-name"><b>${esc(main)}</b>${kind}${on ? "" : badge(t("已停用"), "caution")}</div>${sub ? `<small class="spot-sub">${esc(sub)}</small>` : ""}</div>
    <span class="spot-quick"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="room-spot-edit" data-id="${s.id}">${t("编辑")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="room-spot-toggle" data-id="${s.id}">${on ? t("停用") : t("启用")}</button></span>
    ${moreMenu(items, { label: `${main} · ${t("更多操作")}` })}
  </li>`;
}
