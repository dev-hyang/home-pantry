/* 房屋资料 →「房间构成」里和「层」有关的表单（2026-12-01.4）：每层的房间表（地上 1…N + 住人的地下室 / 阁楼）、地下室 / 阁楼装修情况的下拉，
 * 以及把这张表读回 layout。房间清单的其余部分在 rooms-ui.js；层的计算在 core/rooms-levels.js。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { floorName, levelRows, levelTag } from "../core/rooms-levels.js";

export const FP_NUMS = [["beds", "卧室", 12], ["baths", "全卫", 12], ["half_baths", "半卫", 6]];   // 每层的三个数

/** 装修情况下拉：和「楼层数」一样，名称和下拉在同一行（窄屏下拉换到下一行） */
export function finishRow({ id, name, label, value, options, hint }) {
  return `<div class="inline-field wrap"><label for="${id}">${t(label)}</label><select id="${id}" name="${name}">${options.map(([v, text]) => `<option value="${v}" ${value === v ? "selected" : ""}>${t(text)}</option>`).join("")}</select></div>${hint ? `<p class="hint" style="margin-top:0">${t(hint)}</p>` : ""}`;
}

/** 「每层的房间」表 + 「主卧在」：行 = levelRows（地下室在上、阁楼在下）；主卧只能在地上层 */
export function levelsTable(L) {
  const rows = levelRows(L), label = (floor) => floorName(floor, t);
  const head = `<div class="floor-row floor-head" aria-hidden="true"><span></span>${FP_NUMS.map(([, text]) => `<span>${t(text)}</span>`).join("")}</div>`;
  const line = ({ floor, plan }) => `<div class="floor-row"><b>${esc(label(floor))}</b>${FP_NUMS.map(([k, text, hi]) => `<input name="lay_fp_${levelTag(floor)}_${k}" type="number" inputmode="numeric" min="0" max="${hi}" value="${plan[k]}" aria-label="${esc(`${label(floor)} ${t(text)}`)}">`).join("")}</div>`;
  const primary = `<div class="inline-field"><label for="layPrimary">${t("主卧在")}</label><select id="layPrimary" name="lay_primary_floor">${L.floor_plan.map((_, i) => `<option value="${i + 1}" ${L.primary_floor === i + 1 ? "selected" : ""}>${esc(label(i + 1))}</option>`).join("")}</select></div>`;
  return `<h4 class="sub-legend">${t("每层的房间")}</h4><p class="hint" style="margin-top:0">${t("每层几间卧室、几个卫生间；主卧和主卫放在主卧那一层，房间会自动带上楼层。")}</p>${head}${rows.map(line).join("")}${primary}`;
}

/** 把「每层的房间」表读回 out（只在表单上有这张表时）；总数 = 各层之和。没装修的地下室 / 阁楼（下拉选了没装修）不算 */
export function readLevels(fe, out) {
  const cellOf = (tag) => Object.fromEntries(FP_NUMS.map(([k, , hi]) => { const n = Math.round(Number(fe[`lay_fp_${tag}_${k}`]?.value)); return [k, Number.isFinite(n) ? Math.min(hi, Math.max(0, n)) : 0]; }));
  if (!(fe.lay_floors && fe.lay_fp_1_beds)) { if (fe.lay_floors && out.floors < 2) { delete out.floor_plan; delete out.primary_floor; } return; }
  out.floor_plan = Array.from({ length: out.floors }, (_, i) => cellOf(i + 1));
  out.primary_floor = Number(fe.lay_primary_floor?.value) || null;
  const counted = [...out.floor_plan];
  if (fe.lay_fp_b_beds) { out.basement_plan = cellOf("b"); if (fe.lay_basement_finish?.value !== "unfinished") counted.push(out.basement_plan); }
  if (fe.lay_fp_a_beds) { out.attic_plan = cellOf("a"); if (fe.lay_attic?.checked && fe.lay_attic_finish?.value === "finished") counted.push(out.attic_plan); }
  for (const [k] of FP_NUMS) out[k] = counted.reduce((n, f) => n + f[k], 0);
}
