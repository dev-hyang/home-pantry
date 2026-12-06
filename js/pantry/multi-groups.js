/* 分组多选下拉（库存筛选条的 位置 / 大类 / 小类 用）：在共用的 <select multiple>（shared/ui-select-multi.js）上加「分组头」。
 * 共用组件不认 optgroup，所以分组头做成一个普通选项（value = "g:<组 id>"），组里的选项 value = "c:<值>"（没有分组头的单项组是 "i:<值>"）、带 data-g=<组 id>：
 *   点分组头 = 这一组全选 / 全不选；组里的选项全勾上时，分组头自己也显示勾上。
 * 选中状态的唯一来源是页面的筛选（叶子值数组）；下拉每次变化后调 readGrouped() 得到新的叶子值数组，并把分组头的勾、摘要、触屏面板里的勾刷新一遍。
 * 样式：styles.css 里按 value 前缀（g: 分组头加粗 / c: 组内选项缩进；i: 单项不缩进），电脑面板和触屏面板共用。 */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));   // 不引用站内模块，测试里能直接 import

const optH = (value, label, short, on, g = "", kw = "") => `<option value="${esc(value)}"${g ? ` data-g="${esc(g)}"` : ""}${kw ? ` data-kw="${esc(kw)}"` : ""} data-label="${esc(short)}"${on ? " selected" : ""}>${esc(label)}</option>`;

/** 这一组要不要分组头：2 项以上，或调用方说一定要（force：只有 1 个点位的房间也显示房间名，以后存了东西用得上） */
export const hasHead = (g) => g.items.length > 1 || !!g.force;

/** groups = [{ id, head, force?, items: [{ value, label, short? }] }]；head = 分组头文字；selected = 已选叶子值的集合。没有分组头的组（只有 1 项）选项直接平铺 */
export function groupedMultiOptions(groups, selected) {
  return groups.map((g) => {
    const grouped = hasHead(g), items = g.items.map((i) => optH(`${grouped ? "c" : "i"}:${i.value}`, i.label, i.short || i.label, selected.has(i.value), grouped ? g.id : "", i.kw));
    if (!grouped) return items.join("");
    const all = g.items.every((i) => selected.has(i.value));
    return optH(`g:${g.id}`, g.head, g.head, all) + items.join("");
  }).join("");
}

const leavesOf = (sel) => {
  const by = new Map(), solo = [];
  for (const o of sel.options) {
    if (!/^[ci]:/.test(o.value)) continue;
    if (o.dataset.g) (by.get(o.dataset.g) || by.set(o.dataset.g, []).get(o.dataset.g)).push(o); else solo.push(o);
  }
  return { by, solo };
};

/** 下拉变了：prev = 变化前的叶子值数组；返回变化后的叶子值数组，并把 select 的勾、摘要刷新成一致 */
export function readGrouped(sel, prev) {
  const was = new Set(prev), { by, solo } = leavesOf(sel), out = new Set();
  for (const o of solo) if (o.selected) out.add(o.value.slice(2));
  for (const [g, os] of by) {
    const head = [...sel.options].find((o) => o.value === `g:${g}`)?.selected;
    const wasAll = os.every((o) => was.has(o.value.slice(2)));
    for (const o of os) if (head !== wasAll ? head : o.selected) out.add(o.value.slice(2));
  }
  syncGrouped(sel, out);
  return [...out];
}

/** 按叶子值集合刷新：每个选项的勾、分组头的勾、摘要（整组选满显示组名，不然列出选中的项）、触屏面板里已打开的勾 */
export function syncGrouped(sel, picked) {
  const { by } = leavesOf(sel), parts = [];
  for (const o of sel.options) if (/^[ci]:/.test(o.value)) o.selected = picked.has(o.value.slice(2));
  const covered = new Set();
  for (const [g, os] of by) {
    const head = [...sel.options].find((o) => o.value === `g:${g}`), all = os.every((o) => o.selected);
    if (head) { head.selected = all; if (all) { parts.push(head.dataset.label); os.forEach((o) => covered.add(o)); } }
  }
  for (const o of sel.options) if (/^[ci]:/.test(o.value) && o.selected && !covered.has(o)) parts.push(o.dataset.label);
  sel.dataset.summary = parts.join("、");
  sel._msRefresh?.();
  document.querySelectorAll(".sel-sheet .msel-opt input").forEach((c) => { const o = [...sel.options].find((x) => x.value === c.value); if (o) c.checked = o.selected; });
}

/** 首次画下拉时的摘要（和 syncGrouped 同一个口径）：整组选满显示分组头文字，其余列出选中的项 */
export function groupSummary(groups, picked = []) {
  const on = new Set(picked), parts = [];
  for (const g of groups) {
    if (hasHead(g) && g.items.every((i) => on.has(i.value))) parts.push(g.head);
    else for (const i of g.items) if (on.has(i.value)) parts.push(i.short || i.label);
  }
  return parts.join("、");
}
