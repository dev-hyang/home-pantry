/* 旧的平铺「存放位置」下拉（2026-12-01.17 起只做兜底：那套房产还没有房间清单时用；管理页已删，新位置不再能添加）。
 * 内置按房间分组（data.js 的 LOCATION_GROUPS）+ 家庭自定义（custom_locations 表，演示模式存本机）。
 * 自定义行：{ id, name, grp, replaces, sort }；replaces = 被它重命名的内置位置名（内置项隐藏，删掉这行就恢复）。
 * 物品 / 设备的 location 字段存的是位置名字符串，重命名时把用到的物品、设备一起改名。 */
import { esc } from "./util.js";
import { t } from "./i18n.js";

export const CUSTOM_GROUP = { id: "custom", name: "自定义" };
let custom = [];
export const customLocations = () => custom;

/** 加载数据后调用：合并自定义位置，重算平铺列表 window.LOCATIONS */
export function applyCustomLocations(rows) {
  custom = (rows || []).map((r) => ({ ...r }));
  window.LOCATIONS = locationGroups().flatMap((g) => g.locs.map((l) => l.name));
}

/** 分组列表（内置被重命名的隐藏，自定义并入所选组，没选组的进“自定义”）；每项 { name, custom, id?, replaces? } */
export function locationGroups() {
  const replaced = new Set(custom.map((c) => c.replaces).filter(Boolean));
  const groups = window.LOCATION_GROUPS.map((g) => ({ id: g.id, name: g.name, locs: g.locs.filter((l) => !replaced.has(l)).map((name) => ({ name, custom: false })) }));
  for (const c of [...custom].sort((a, b) => (a.sort || 0) - (b.sort || 0))) {
    let g = groups.find((x) => x.id === c.grp);
    if (!g) { g = groups.find((x) => x.id === "custom"); if (!g) { g = { ...CUSTOM_GROUP, locs: [] }; groups.push(g); } }
    g.locs.push({ name: c.name, custom: true, id: c.id, replaces: c.replaces || null });
  }
  return groups.filter((g) => g.locs.length);
}

/** 表单下拉：按组 optgroup；旧数据里已不存在的位置名照样显示 */
export function locationOptions(selected) {
  let found = !selected;
  const opts = locationGroups().map((g) => `<optgroup label="${esc(t(g.name))}">${g.locs.map((l) => { if (l.name === selected) found = true; return `<option value="${esc(l.name)}" ${l.name === selected ? "selected" : ""}>${esc(t(l.name))}</option>`; }).join("")}</optgroup>`).join("");
  const legacy = found ? "" : `<option value="${esc(selected)}" selected>${esc(selected)}</option>`;
  return `<option value="">${t("未指定")}</option>${legacy}${opts}`;
}
/** 位置字段：下拉 */
export function locationField(selected, label = t("存放位置")) {
  return `<label>${label}
    <select name="location" data-search>${locationOptions(selected)}</select>
  </label>`;
}
/** 保存表单时取位置：没选 = null */
export const resolveLocation = (fe) => fe.location.value || null;
