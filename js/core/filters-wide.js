/* 筛选条的两处补充（宽屏和窄屏用同一份脚本，样式分别在 filters-wide.css / filters-narrow.css）：
 *  ① 仅宽屏（≥ 1100px）：常用的 3 个筛选留在行上，其余收进「更多筛选 (n)」浮层（排序、周期这类显示方式不算筛选，仍留在行上）；窄屏时会把改动还原；
 *  ② 宽屏和窄屏都有：已经筛选的条件显示成一行标签，点标签去掉那一项，末尾「清除全部」。宽屏标签里有搜索词；
 *     窄屏搜索词就写在搜索框里，不重复放标签，只放收进「筛选」面板里的那些，免得点开面板才知道筛了什么。
 * 做法：运行时处理 #main 里的 .toolbar（先于它的 shared/compact-filters.js 收好下拉），页面重画由 MutationObserver 重新处理；
 * 下拉还是原来的 <select>，各页原有的 change / input 事件、id 都不受影响。样式在 filters-wide.css。 */
import { t } from "./i18n.js";
import { esc } from "./util.js";

const PIN = 3;   // 留在行上的筛选个数
const mq = window.matchMedia("(min-width: 1100px)");
let keepOpen = 0;   // 在「更多筛选」里改了条件：页面随后整页重画，新的浮层保持打开

export const isSort = (s) => /sort|order/i.test(s.id || s.name || "") || s.hasAttribute("data-nocount");
export const isChanged = (s) => (s.hasAttribute("data-default") ? s.value !== s.dataset.default : s.selectedIndex > 0);
export const defVal = (s) => (s.hasAttribute("data-default") ? s.dataset.default : s.options[0]?.value ?? "");
export const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));

/** 一个「筛选单元」= 一个下拉（可搜索的还带它的 .ssel）+ 紧跟的自定义起止框（.tb-field / .tb-dates） */
function unitsOf(box) {
  const out = []; let cur = null;
  for (const el of box.children) {
    if (el.tagName === "SELECT") { cur = { sel: el, els: [el] }; out.push(cur); }
    else if (cur && (el.classList.contains("ssel") || el.classList.contains("tb-field") || el.classList.contains("tb-dates"))) cur.els.push(el);
    else cur = null;
  }
  return out;
}

/** 浮层默认和按钮右对齐；按钮靠左时它会伸到左侧导航栏下面（导航栏层级更高）被盖住，看上去像左边被截断。
 *  打开时量一下：把浮层夹在「导航栏右边 ~ 窗口右边」之间，必要时改成相对按钮往右偏。 */
function placePop(pop) {
  pop.style.left = ""; pop.style.right = "";
  if (pop.hidden || !mq.matches) return;
  const btn = pop.parentElement.getBoundingClientRect(), w = pop.offsetWidth, gap = 8;
  const minX = (document.querySelector("nav.tabs")?.getBoundingClientRect().right || 0) + gap, maxX = window.innerWidth - gap - w;
  const x = Math.max(minX, Math.min(btn.right - w, maxX));   // 默认的右对齐位置，夹进可见范围
  if (Math.abs(x - (btn.right - w)) < 1) return;
  pop.style.right = "auto"; pop.style.left = `${Math.round(x - btn.left)}px`;
}

function addMore(tb) {
  const box = tb.querySelector(":scope > .tb-panel") || tb;
  if (box.querySelector(":scope > .fw-more")) return;
  const more = unitsOf(box).filter((u) => !isSort(u.sel)).slice(PIN);
  if (more.length < 2) return;   // 只多出一个：不值得收
  const wrap = document.createElement("div"); wrap.className = "fw-more";
  const open = Date.now() - keepOpen < 2000;
  wrap.innerHTML = `<button type="button" class="fw-more-btn" aria-expanded="${open}"><span class="fw-more-t">${esc(t("更多筛选"))}</span><span class="fw-count" hidden>0</span></button><div class="fw-more-pop"${open ? "" : " hidden"}></div>`;
  more[0].els[0].before(wrap);
  const pop = wrap.lastElementChild;
  more.forEach((u) => u.els.forEach((e) => pop.appendChild(e)));
  if (open) requestAnimationFrame(() => placePop(pop));   // 改了条件整页重画后保持打开的浮层，也要重新摆位置
}

/** 窄屏：把收进浮层的下拉放回原处 */
function removeMore(tb) { tb.querySelectorAll(".fw-more").forEach((w) => w.replaceWith(...w.lastElementChild.children)); }

export const labelOf = (s) => {
  if (s.dataset.chip) return s.dataset.chip;   // 页面自己给的标签文字（自选日期：写出起止日）
  const txt = s.options[s.selectedIndex]?.text.trim() || "", pre = (s.getAttribute("aria-label") || "").replace(/^按|筛选$/g, "").trim();
  return pre && pre.length <= 6 && !txt.includes(pre) ? `${pre}：${txt}` : txt;
};

function chipsOf(tb, withSearch = true) {
  const list = [], q = tb.querySelector('input[type="search"]');
  if (withSearch && q && q.value.trim()) list.push({ label: `${t("搜索")}：${q.value.trim()}`, reset: () => { q.value = ""; fire(q, "input"); fire(q, "change"); } });
  tb.querySelectorAll("select").forEach((s) => { if (!isSort(s) && isChanged(s)) list.push({ label: labelOf(s), reset: () => { s.value = defVal(s); fire(s, "change"); } }); });
  return list;
}

/** 更新「更多筛选」上的个数、已筛选标签行；内容没变就不动（避免和 MutationObserver 互相触发） */
function refresh(tb) {
  const wide = mq.matches, chips = chipsOf(tb, wide), clear = tb.querySelector(".clear-filters"), clearOn = wide && !!clear && !clear.hidden;
  const n = tb.querySelectorAll(".fw-more-pop select").length ? [...tb.querySelectorAll(".fw-more-pop select")].filter((s) => !isSort(s) && isChanged(s)).length : 0;
  const c = tb.querySelector(".fw-count"); if (c) { if (c.textContent !== String(n)) c.textContent = n; c.hidden = !n; }   // 文字没变就不写：写了会触发 MutationObserver，又回来 refresh，死循环
  const sig = JSON.stringify([chips.map((x) => x.label), clearOn]);
  if (tb.dataset.fwSig === sig) return;
  tb.dataset.fwSig = sig; tb._fwChips = chips;
  tb.querySelector(":scope > .fw-chips")?.remove();
  if (!chips.length && !clearOn) return;
  const row = document.createElement("div"); row.className = "fw-chips"; row.setAttribute("role", "group"); row.setAttribute("aria-label", t("当前筛选"));
  row.innerHTML = `<span class="fw-chips-t">${esc(t("当前筛选"))}</span>${chips.map((x, i) => `<button type="button" class="fw-chip" data-fw-chip="${i}" aria-label="${esc(t("去掉筛选"))}：${esc(x.label)}"><span>${esc(x.label)}</span><i aria-hidden="true">✕</i></button>`).join("")}<button type="button" class="fw-chips-clear" data-fw-clear>${esc(t("清除全部"))}</button>`;
  tb.appendChild(row);
}

function setup(tb) {
  tb.dataset.fw = "1"; if (mq.matches) addMore(tb); refresh(tb);
}
function teardown(tb) { removeMore(tb); tb.querySelector(":scope > .fw-chips")?.remove(); delete tb.dataset.fwSig; delete tb.dataset.fw; }
/** 「清除全部」：点页面原来的 .clear-filters；没有就逐个重置。
 *  shared/compact-filters.js 看到「面板头里的清除被点了」会让重画后的面板保持打开（本意是在面板里点清除）；
 *  这里是从标签行代点，面板本来没开，点之前先摘掉 .tb-head 这个类，免得窄屏上清除完弹出底部面板。 */
function clearAll(tb) {
  const clr = tb.querySelector(".clear-filters");
  if (!clr) { (tb._fwChips || []).forEach((x) => x.reset()); return; }
  const head = clr.closest(".tb-head");
  head?.classList.remove("tb-head"); clr.click(); head?.classList.add("tb-head");
}
const scan = () => document.querySelectorAll("#main .toolbar").forEach((tb) => { if (!tb.dataset.fw) setup(tb); else refresh(tb); });
const closeAll = (except) => document.querySelectorAll(".fw-more-pop:not([hidden])").forEach((p) => { if (p !== except) { p.hidden = true; p.previousElementSibling.setAttribute("aria-expanded", "false"); } });

/** 在 initCompactFilters 之后调用（它先把下拉收进面板，这里再处理） */
export function initFiltersWide() {
  const main = document.getElementById("main"); if (!main) return;
  new MutationObserver(scan).observe(main, { childList: true, subtree: true });
  mq.addEventListener("change", () => document.querySelectorAll("#main .toolbar").forEach((tb) => { teardown(tb); setup(tb); }));
  let timer = 0;
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(scan, ms); };
  main.addEventListener("change", (e) => { if (e.target.closest?.(".fw-more-pop")) keepOpen = Date.now(); later(60); });
  main.addEventListener("input", () => later(450));   // 搜索框边输边更新标签（页面自己的防抖在前）
  main.addEventListener("click", (e) => {
    const btn = e.target.closest?.(".fw-more-btn");
    if (btn) { const pop = btn.nextElementSibling, on = pop.hidden; closeAll(pop); pop.hidden = !on; btn.setAttribute("aria-expanded", String(on)); placePop(pop); return; }
    const chip = e.target.closest?.("[data-fw-chip]"), tb = e.target.closest?.(".toolbar");
    if (chip && tb) { tb._fwChips?.[+chip.dataset.fwChip]?.reset(); return; }
    if (e.target.closest?.("[data-fw-clear]") && tb) { clearAll(tb); return; }
    if (!e.target.closest?.(".fw-more")) closeAll();   // 点浮层外：收起
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  window.addEventListener("resize", () => document.querySelectorAll(".fw-more-pop:not([hidden])").forEach(placePop));
  scan();
}
