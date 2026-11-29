/* 库存筛选条里的「大类」「小类」两个下拉（2026-11-29，物品视图）：
 *   范围是「全部组别」时，大类按 组别 · 二级分类 分组列出全部大类；选了某个组别，只列那个组别的大类。
 *   小类跟着大类走：选了大类，列它里面有物品的小类；大类是「全部」时，按大类分组列出所有有物品的小类，选其中一个会同时选上它的大类。
 * 大类下拉的选项带 data-kw（小类名、例子物品，js/core/cat-keywords.js），所以在下拉里打「体温计」也能找到药品健康。 */
import { catOf, esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { catKeywords } from "../core/cat-keywords.js";
import { invSpaces } from "./inv-sync-common.js";
import { orderedCats } from "./inventory-sync-common.js";
import { groupedCats } from "./inventory-match.js";

const SPACE_NAME = { pantry: "日常消耗品", house: "汽车房屋消耗品", gear: "家居耐用品" };
const spacesOf = (space) => (space === "all" ? invSpaces() : [space]);

export function catFilter(space, f) {
  const sps = spacesOf(space);
  const opt = (c) => `<option value="${esc(c.id)}" ${f.cat === c.id ? "selected" : ""}${c.subs?.length ? ` data-kw="${esc(catKeywords(c).join("|"))}"` : ""}>${c.icon} ${esc(t(c.name))}</option>`;
  const groups = sps.flatMap((sp) => groupedCats(sp).map((e) => `<optgroup label="${esc(sps.length > 1 ? `${t(SPACE_NAME[sp])} · ${t(e.g.name)}` : t(e.g.name))}">${e.cats.map(opt).join("")}</optgroup>`));
  return `<select id="invCatF" data-search aria-label="${t("按大类筛选")}"><option value="all">${t("全部大类")}</option>${groups.join("")}</select>`;
}
/** items = 当前范围内的全部物品：只列有物品的小类，后面带件数 */
export function subFilter(space, f, items) {
  const used = new Map();   // 大类 id → Map(小类 → 件数)
  for (const x of items) {
    if (!x.subcategory || (f.cat !== "all" && x.category !== f.cat)) continue;
    const m = used.get(x.category) || used.set(x.category, new Map()).get(x.category);
    m.set(x.subcategory, (m.get(x.subcategory) || 0) + 1);
  }
  if (!used.size) return "";
  const cats = spacesOf(space).flatMap((sp) => orderedCats(sp)).filter((c) => used.has(c.id));
  const subsOf = (c) => { const m = used.get(c.id), order = c.subs || []; return [...order.filter((s) => m.has(s)), ...[...m.keys()].filter((s) => !order.includes(s))].map((s) => [s, m.get(s)]); };
  const one = (c, [s, n]) => `<option value="${esc(f.cat === "all" ? `${c.id}/${s}` : s)}" ${f.cat !== "all" && f.sub === s ? "selected" : ""}>${esc(t(s))} · ${n}</option>`;
  const body = f.cat !== "all" ? subsOf(catOf(f.cat) || cats[0]).map((p) => one(catOf(f.cat), p)).join("")
    : cats.map((c) => `<optgroup label="${esc(`${c.icon} ${t(c.name)}`)}">${subsOf(c).map((p) => one(c, p)).join("")}</optgroup>`).join("");
  return `<select id="invSubF" data-search aria-label="${t("按小类筛选")}"><option value="all">${t("全部小类")}</option>${body}</select>`;
}
/** 下拉变了：返回要合并进 state.filter 的内容；不是这两个下拉返回 null */
export function invFilterPatch(id, value) {
  if (id === "invCatF") return { cat: value, sub: "all" };
  if (id !== "invSubF") return null;
  if (value === "all") return { sub: "all" };
  const i = value.indexOf("/");
  return i < 0 ? { sub: value } : { cat: value.slice(0, i), sub: value.slice(i + 1) };
}
