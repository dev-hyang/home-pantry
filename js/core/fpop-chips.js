/* 页头「筛选」按钮（filterPop）的页面：已经筛选的条件显示成页头下面的一行标签（和 .toolbar 页面的 filters-wide.js 同一个外观）。
 * 点标签去掉那一项，末尾「清除全部」。只认面板里的下拉（不含排序）和搜索 / 文字框；面板里的按钮式时间范围不算筛选。
 * 做法：运行时扫 #main 里的 .fpop，页面重画由 MutationObserver 重新处理；内容没变就不动（避免互相触发）。 */
import { t } from "./i18n.js";
import { esc } from "./util.js";
import { isSort, isChanged, defVal, fire, labelOf } from "./filters-wide.js";

const inputLabel = (el) => (el.getAttribute("aria-label") || el.closest("label")?.querySelector("span")?.textContent || t("搜索")).trim();

function chipsOf(pop) {
  const list = [];
  pop.querySelectorAll(".fpop-body select").forEach((s) => { if (!isSort(s) && isChanged(s)) list.push({ label: labelOf(s), reset: () => { s.value = defVal(s); fire(s, "change"); } }); });
  pop.querySelectorAll('.fpop-body input[type="search"], .fpop-body input[type="text"]').forEach((q) => {
    if (q.closest(".ssel") || q.readOnly) return;   // 可搜索下拉里那个显示当前选项的框不是搜索词
    if (q.value.trim()) list.push({ label: `${inputLabel(q)}：${q.value.trim()}`, reset: () => { q.value = ""; fire(q, "input"); fire(q, "change"); } });
  });
  return list;
}

const rowOf = (pop) => pop.closest(".fin-head, .section-head") || pop.parentElement;

function refresh(pop) {
  const id = pop.dataset.fpop, chips = chipsOf(pop), host = rowOf(pop);
  const old = document.querySelector(`#main .fp-chips[data-for="${CSS.escape(id)}"]`);
  const sig = JSON.stringify(chips.map((x) => x.label));
  if (old && old.dataset.sig === sig) return;
  old?.remove();
  if (!chips.length || !host) return;
  const row = document.createElement("div");
  row.className = "fp-chips"; row.dataset.for = id; row.dataset.sig = sig; row.setAttribute("role", "group"); row.setAttribute("aria-label", t("当前筛选"));
  row.innerHTML = `<span class="fw-chips-t">${esc(t("当前筛选"))}</span>${chips.map((x, i) => `<button type="button" class="fw-chip" data-fp-chip="${i}" aria-label="${esc(t("去掉筛选"))}：${esc(x.label)}"><span>${esc(x.label)}</span><i aria-hidden="true">✕</i></button>`).join("")}<button type="button" class="fw-chips-clear" data-fp-clear>${esc(t("清除全部"))}</button>`;
  row._chips = chips; row._pop = pop;
  host.after(row);
}

const scan = () => document.querySelectorAll("#main .fpop[data-fpop]:not(.npop):not(.fpop-eyeonly)").forEach(refresh);

export function initFpopChips() {
  const main = document.getElementById("main"); if (!main) return;
  new MutationObserver(scan).observe(main, { childList: true, subtree: true });
  let timer = 0;
  main.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(scan, 450); });
  main.addEventListener("click", (e) => {
    const row = e.target.closest?.(".fp-chips"); if (!row) return;
    const chip = e.target.closest("[data-fp-chip]");
    if (chip) { row._chips[+chip.dataset.fpChip]?.reset(); return; }
    if (e.target.closest("[data-fp-clear]")) {
      const clr = row._pop?.querySelector(".clear-filters");
      if (clr) clr.click(); else row._chips.forEach((x) => x.reset());
    }
  });
  scan();
}
