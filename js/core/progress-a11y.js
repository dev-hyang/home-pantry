// 进度条的读屏语义：给各种手写的进度条补 role="progressbar" 和当前值（从里面那一段的 width 读）。
// 只加属性，不改画法；条的 DOM 重画后自动补上。
const SEL = ".mprog, .life-bar, .prog-bar, .wz-bar, .ba-bar, .bud-bar, .ds-bar, .usage-bar";

function mark(el) {
  if (el.hasAttribute("role") || el.getAttribute("aria-hidden") === "true") return;
  const fill = el.firstElementChild;
  const w = parseFloat(fill?.style?.width);
  if (!Number.isFinite(w)) return;   // 看不出百分比的（分段条等）不乱标
  el.setAttribute("role", "progressbar");
  el.setAttribute("aria-valuemin", "0");
  el.setAttribute("aria-valuemax", "100");
  el.setAttribute("aria-valuenow", String(Math.round(Math.min(100, Math.max(0, w)))));
}

export function initProgressA11y(root = document.getElementById("main") || document.body) {
  let queued = false;
  const run = () => { queued = false; root.querySelectorAll(SEL).forEach(mark); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } })
    .observe(root, { childList: true, subtree: true });
  run();
}
