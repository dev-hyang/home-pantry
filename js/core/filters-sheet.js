/* 手机（≤ 640px）的筛选面板 = 底部弹窗：背后一层半透明遮罩，面板底部一个「完成」按钮；点遮罩、点「完成」、Esc 都收起。
 * 适用两种面板：列表页工具条的 .tb-panel（shared/compact-filters.js 生成）和页头的 .fpop 筛选（js/core/filter-pop.js 的 filterPop）。
 * 目录面板（navPop / treePop）不变，仍是贴着按钮的下拉。平板和电脑（> 640px）也不变。
 *
 * 这里只负责三件事，开关本身还是各自原来的脚本管：
 *  ① 遮罩（body 上唯一一个 .fs-back）；② 工具条面板底部补一个「完成」按钮（页头筛选的在 filterPop 里直接生成）；
 *  ③ 弹窗出现时，把它外面带层级的祖先（粘性工具条、页头）临时抬到弹窗层级——
 *     否则弹窗被关在祖先的层级里，会被底部导航和顶栏盖住。样式在 filters-narrow.css。 */
import { esc } from "./util.js";
import { t } from "./i18n.js";

const mq = window.matchMedia("(max-width: 640px)");
const OPEN = ".toolbar.tb-on .tb-panel.open, .fpop[data-open]:not(.npop):not(.tpop) > .fpop-panel:not([hidden])";
let back = null, cur = null, lifted = [];

const openPanel = () => (mq.matches ? document.querySelector(OPEN) : null);

function lift(panel) {
  lifted.forEach((e) => e.classList.remove("fs-lift")); lifted = [];
  for (let e = panel?.parentElement; e && e !== document.body; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.position !== "static" && cs.zIndex !== "auto") { e.classList.add("fs-lift"); lifted.push(e); }
  }
}

function sync() {
  if (!back) { back = document.createElement("div"); back.className = "fs-back"; back.hidden = true; document.body.appendChild(back); }
  const p = openPanel();
  if (back.hidden === !!p) back.hidden = !p;
  if (p !== cur) { cur = p; lift(p); }
}

function ensureFoot() {
  document.querySelectorAll("#main .toolbar.tb-on > .tb-panel:not(:has(> .tb-foot))").forEach((p) => {
    p.insertAdjacentHTML("beforeend", `<div class="tb-foot"><button type="button" class="ui-btn tb-done" data-tone="primary">${esc(t("完成"))}</button></div>`);
  });
}

/** 收起正在打开的面板：点它原来的开关，状态由原来的脚本改 */
function closeOpen(p) {
  if (!p) return;
  if (p.classList.contains("tb-panel")) document.querySelector(`[aria-controls="${p.id}"]`)?.click();
  else p.closest("[data-fpop]")?.querySelector("[data-fpop-toggle]")?.click();
}

export function initFiltersSheet() {
  const main = document.getElementById("main"); if (!main) return;
  let queued = 0;
  new MutationObserver(() => { if (queued) return; queued = requestAnimationFrame(() => { queued = 0; ensureFoot(); sync(); }); }).observe(main, { childList: true, subtree: true });
  document.addEventListener("click", (e) => {
    if (e.target === back) closeOpen(openPanel());
    else if (e.target.closest?.(".tb-done")) closeOpen(e.target.closest(".tb-panel"));   // 页头筛选的「完成」带 data-fpop-toggle，filter-pop.js 自己处理
    sync();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") sync(); });
  mq.addEventListener("change", sync);
  ensureFoot(); sync();
}
