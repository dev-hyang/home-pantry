/* 明细页筛选条里的「金额显示」（眼睛并进筛选）：
 *  宽屏：眼睛放页头右上角（只留图标）；窄屏：眼睛留在筛选条最右端，只留图标，不再藏进「筛选」面板（filters-narrow.css）。
 *  自选日期的两个日期框，shared/compact-filters.js 只收下拉，这里把它们也挪进面板。
 *  不改共享的 compact-filters.js（它在家庭学堂也有一份）：它先处理，这里的观察者后注册、后执行，只补这一步。 */
import { moneyEye } from "./privacy.js";
import { t } from "./i18n.js";

/** 放在 .toolbar 里的最后一项 */
export const toolbarEye = () => `<span class="tb-eye"><span class="tb-eye-t"><b>${t("金额显示")}</b><small>${t("默认遮挡；单击露 10 秒，双击或长按切到常显示")}</small></span>${moneyEye()}</span>`;

function merge() {
  document.querySelectorAll(".toolbar.tb-on > .tb-dates").forEach((box) => {   // 自选日期的两个日期框（花费明细）：进面板、排在下拉后面
    const panel = box.parentElement.querySelector(":scope > .tb-panel");
    if (panel) panel.appendChild(box);
  });
  // 宽屏（≥1100px）：眼睛放页头右上角、只留图标（filters-wide.css 在宽屏藏筛选条里的那一只，窄屏藏这一只）
  const acts = document.querySelector("#main .fin-head .head-acts");
  if (acts && !acts.querySelector("[data-moneyeye]") && document.querySelector("#main .toolbar .tb-eye")) acts.insertAdjacentHTML("beforeend", `<div class="fpop fpop-eyeonly tb-eye-head">${moneyEye()}</div>`);
}
if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
  const start = () => { const main = document.getElementById("main") || document.body; new MutationObserver(merge).observe(main, { childList: true, subtree: true }); merge(); };
  document.body ? start() : document.addEventListener("DOMContentLoaded", start);
}
