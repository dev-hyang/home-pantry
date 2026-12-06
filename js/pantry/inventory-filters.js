/* 库存筛选条里的「大类」「小类」两个多选下拉（物品视图）：
 *   大类：按「组别 · 二级分类」分组，每组一个分组头（点它 = 这一组的大类全选）；选项带 data-kw（小类名、例子物品，js/core/cat-keywords.js），所以打「体温计」也能找到药品健康。
 *   小类：按大类分组（分组头 = 这个大类的全部小类），只列有物品的小类，后面带件数；没选大类时列全部大类的小类，选了大类只列那几个大类的。
 *   选小类会自动带上它所属的大类（不然别的大类的物品没被筛掉）；去掉大类时，它的小类一起去掉。
 * 选中状态：只选一个大类（最多一个小类）时仍存在 f.cat / f.sub（分类芯片、面包屑、手机路径都读这两个）；更多的放 f.cats / f.subs（见 inventory-match.js 的 catSel）。
 * 多选下拉每勾一次不能整页重画（面板要一直开着），所以变化后只更新小类下拉的选项、大类的勾、分类标签，再刷新列表。 */
import { catOf, esc, inSpace } from "../core/util.js";
import { t } from "../core/i18n.js";
import { catKeywords } from "../core/cat-keywords.js";
import { state } from "../core/state.js";
import { invSpaces } from "./inv-sync-common.js";
import { orderedCats } from "./inventory-sync-common.js";
import { catSel, groupedCats } from "./inventory-match.js";
import { groupedMultiOptions, groupSummary, readGrouped, syncGrouped } from "./multi-groups.js";

const SPACE_NAME = { pantry: "日常消耗品", house: "汽车房屋消耗品", gear: "家居耐用品" };
const spacesOf = (space) => (space === "all" ? invSpaces() : [space]);
const all = (g) => t("全部「{g}」", { g });
const catOfKey = (k) => k.slice(0, k.indexOf("/"));
const subOfKey = (k) => k.slice(k.indexOf("/") + 1);

/** 大类下拉的分组：每个 组别 · 二级分类 一组 */
function catGroups(space) {
  const sps = spacesOf(space);
  return sps.flatMap((sp) => groupedCats(sp).map((e) => {
    const label = sps.length > 1 ? `${t(SPACE_NAME[sp])} · ${t(e.g.name)}` : t(e.g.name);
    return { id: `${sp}:${e.g.id}`, head: all(label), items: e.cats.map((c) => ({ value: c.id, label: `${c.icon} ${t(c.name)}`, kw: c.subs?.length ? catKeywords(c).join("|") : "" })) };
  }));
}
export function catFilter(space, f) {
  const groups = catGroups(space), cats = new Set(catSel(f).cats);
  return `<select multiple id="invCatF" data-search data-ms-label="" data-empty="${esc(t("全部大类"))}" data-summary="${esc(groupSummary(groups, [...cats]))}" aria-label="${t("按大类筛选")}">${groupedMultiOptions(groups, cats)}</select>`;
}

/** 小类下拉的分组：items = 当前范围内的全部物品；只列有物品的小类，带件数 */
function subGroups(space, f, items) {
  const { cats } = catSel(f), used = new Map();   // 大类 id → Map(小类 → 件数)
  for (const x of items) {
    if (!x.subcategory || (cats.length && !cats.includes(x.category))) continue;
    const m = used.get(x.category) || used.set(x.category, new Map()).get(x.category);
    m.set(x.subcategory, (m.get(x.subcategory) || 0) + 1);
  }
  return spacesOf(space).flatMap((sp) => orderedCats(sp)).filter((c) => used.has(c.id)).map((c) => {
    const m = used.get(c.id), order = c.subs || [], subs = [...order.filter((s) => m.has(s)), ...[...m.keys()].filter((s) => !order.includes(s))];
    return { id: c.id, head: all(`${c.icon} ${t(c.name)}`), force: true, items: subs.map((s) => ({ value: `${c.id}/${s}`, label: `${t(s)} · ${m.get(s)}`, short: t(s) })) };
  });
}
const subHtml = (groups, f) => { const on = new Set(catSel(f).subs); return { opts: groupedMultiOptions(groups, on), summary: groupSummary(groups, [...on]) }; };
export function subFilter(space, f, items) {
  const groups = subGroups(space, f, items);
  if (!groups.length) return "";
  const { opts, summary } = subHtml(groups, f);
  return `<select multiple id="invSubF" data-search data-ms-label="" data-empty="${esc(t("全部小类"))}" data-summary="${esc(summary)}" aria-label="${t("按小类筛选")}">${opts}</select>`;
}

/** 选了一个大类时筛选条下面的「🥫 大类 ✕」标签（点它清除大类）；多选或没选时为空 */
export function catChipHtml(f) {
  const cur = f.cat !== "all" ? catOf(f.cat) : null;
  return cur ? `<div class="chips inv-catchip"><button type="button" class="chip" data-action="cat" data-cat="all" aria-pressed="true" aria-label="${esc(t("清除分类：{c}", { c: t(cur.name) }))}">${cur.icon} ${esc(t(cur.name))} <span aria-hidden="true">✕</span></button></div>` : "";
}

/** 只选一个大类（最多一个小类）→ 镜像到 f.cat / f.sub；否则放数组 */
const toPatch = (cats, subs) => (cats.length === 1 && subs.length <= 1
  ? { cat: cats[0], sub: subs[0] ? subOfKey(subs[0]) : "all", cats: [], subs: [] }
  : { cat: "all", sub: "all", cats, subs });
/** 下拉变了：which = "cat" | "sub"，picked = 这个下拉新选中的值数组，cur = 变化前的 catSel(f)；返回要合并进 state.filter 的内容 */
export function catPatch(which, picked, cur) {
  if (which === "cat") return toPatch(picked, picked.length ? cur.subs.filter((k) => picked.includes(catOfKey(k))) : []);
  return toPatch([...new Set([...cur.cats, ...picked.map(catOfKey)])], picked);
}

/** 范围内的全部物品（小类下拉的数据来源，和 viewInvRows 一致） */
const scopeItems = (space) => state.enriched.filter((x) => (space === "all" ? invSpaces().some((s) => inSpace(s)(x)) : inSpace(space)(x)));
/** 选完之后：大类的勾（选小类会带上大类）、小类下拉的选项和勾、分类标签，一起对齐当前筛选 */
export function refreshCatBar(f) {
  const { cats, subs } = catSel(f), cs = document.getElementById("invCatF"), ss = document.getElementById("invSubF");
  if (cs) syncGrouped(cs, new Set(cats));
  if (ss) { const { opts } = subHtml(subGroups(f.space, f, scopeItems(f.space)), f); ss.innerHTML = opts; syncGrouped(ss, new Set(subs)); }
  const chip = document.getElementById("invCatChip"); if (chip) chip.innerHTML = catChipHtml(f);
}
/** change 事件：是大类 / 小类下拉就更新筛选并对齐筛选条，返回 true（调用方再刷新列表）；不是返回 false */
export function onCatMultiChange(sel, f) {
  const which = sel.id === "invCatF" ? "cat" : sel.id === "invSubF" ? "sub" : null;
  if (!which) return false;
  const cur = catSel(f);
  Object.assign(f, catPatch(which, readGrouped(sel, which === "cat" ? cur.cats : cur.subs), cur));
  refreshCatBar(f);
  return true;
}
