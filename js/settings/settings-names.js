/* 设置里和名字有关的两块：AI 模型的跳过记录（modelMarks）、分类与小类面板（categoriesPanel，储藏 → 设置 用）。
 * 旧的「自定义名称的翻译」「存放位置」页已删（2026-12-01.17）：分类 / 位置的英文名各自在行里填，房间和点位在 房屋资料。 */
import { blockedModels, deadModels } from "../core/ai.js";
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { catFormHtml } from "../pantry/inventory-sync.js";
import { catListHtml, catToolbar } from "./cat-rows.js";

/** 被跳过的模型（对这个 key 已下线 / 这个模型的额度用完了）：列出来，免得以为是本地计数的问题；可一键清除重新试 */
export function modelMarks() {
  const dead = Object.keys(deadModels()), blk = Object.entries(blockedModels());
  if (!dead.length && !blk.length) return "";
  const clock = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `<p class="muted" style="margin:0 0 8px;font-size:13px">${t("已自动跳过的模型：")}${[...dead.map((m) => `${esc(m)}（${t("已下线，24 小时内不再试")}）`), ...blk.map(([m, u]) => `${esc(m)}（${t("额度用完，{time} 恢复", { time: clock(u) })}）`)].join("；")}
    <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="ai-marks-clear">${t("清除，重新试")}</button></p>`;
}
/* ── 分类与小类：按空间分成可折叠的面板，每个分类一行记录（英文名、搜索、缺英文筛选见 cat-rows.js）；点“编辑”用和库存页同一个表单改名、换图标颜色、增删小类；内置分类可恢复默认或隐藏 ── */
export function categoriesPanel() {
  const cf = state.catForm;
  return `${cf ? catFormHtml(cf) : ""}
    <p class="muted" style="margin:0 0 10px;font-size:13px">${t("大类决定方块、筛选和统计；小类是物品表单里的下拉。内置分类也能改名、增删小类或隐藏，自建的可删除，全家共用。")}</p>
    ${catToolbar()}<div id="catList">${catListHtml()}</div>`;
}
