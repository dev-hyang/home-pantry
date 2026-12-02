/* 储藏 → 设置（2026-12-01.15）：储藏自己的设置子页，目录树里是「设置 / 分类与小类」（菜单是同一级的另一页）。
 * 分类与小类的画法在 settings-names.js 的 categoriesPanel（和「我的 → 设置」里旧的那一页同一份，旧页等新页稳定后再删）。 */
import { state } from "../core/state.js";
import { categoriesPanel } from "./settings-names.js";
import { locPanel } from "./loc-rows.js";

export function viewPantrySettings() {
  const body = state.route?.q?.get("sec") === "locations" ? locPanel() : categoriesPanel();   // 地址里 ?sec=locations = 存放位置，默认 = 分类与小类
  return `<section class="section"><div class="settings">${body}</div></section>`;
}
