/* 旧的平铺「存放位置」下拉：只做兜底——那套房产 / 车辆还没有房间清单时用（有房间清单就选 房间 → 点位，见 pantry/place-picker.js）。
 * 内置按房间分组（data.js 的 LOCATION_GROUPS）。自定义 / 重命名位置的功能和 custom_locations 表已删（2026-12-01.22）。 */
import { esc } from "./util.js";
import { t } from "./i18n.js";

/** 分组列表；每项 { id, name, locs: [{ name }] } */
export const locationGroups = () => window.LOCATION_GROUPS.map((g) => ({ id: g.id, name: g.name, locs: g.locs.map((name) => ({ name })) })).filter((g) => g.locs.length);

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
