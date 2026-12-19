/* 库存的分组与筛选匹配（同步小件，别处要立刻用到结果）。 */
import { l2Of } from "../core/taxonomy.js";
import { orderedCats } from "./inventory-sync-common.js";
import { ownerMatch } from "./owner.js";
import { t } from "../core/i18n.js";
import { addedActive, addedMatch, addedWindow } from "./stocked.js";
import { audienceMatch } from "./item-audience.js";
import { itemLocKeys, placeText } from "../core/place-text.js";

/** 按花费的二级分类分组显示（食品杂货 / 日用个护 / 家居家电…，js/core/taxonomy.js）：组的顺序 = 组里第一个分类在自定义顺序里的位置，组内保持自定义顺序 */
export function groupedCats(space, cats = orderedCats(space)) {
  const out = [], by = new Map();
  for (const c of cats) { const g = l2Of(c.id); let e = by.get(g.id); if (!e) { e = { g, cats: [] }; by.set(g.id, e); out.push(e); } e.cats.push(c); }
  return out;
}
/** 当前选中的大类 / 小类（物品视图的两个多选下拉）：单选路径（分类芯片、手机的大类下拉）用 f.cat / f.sub，只选一个大类时也镜像到这两个字段；
 *  选了多个大类、或同一大类多个小类时，放在 f.cats（大类 id 数组）/ f.subs（"大类/小类" 数组）。f.cat 不是「全部」时以它为准。 */
export function catSel(f) {
  if (f.cat && f.cat !== "all") return { cats: [f.cat], subs: f.sub && f.sub !== "all" ? [`${f.cat}/${f.sub}`] : [] };
  return { cats: f.cats || [], subs: f.subs || [] };
}
/** 大类 + 小类是否放行这件物品：大类没选 = 都行；某个大类里选了具体小类，这个大类的物品只留那几个小类（没选小类的大类整个放行） */
export function catMatch(it, f) {
  const { cats, subs } = catSel(f);
  if (cats.length && !cats.includes(it.category)) return false;
  const mine = subs.filter((k) => k.startsWith(`${it.category}/`));
  return !mine.length || subs.includes(`${it.category}/${it.subcategory}`);
}
/** 一件物品是否符合当前筛选（关键词、状态、位置；withCat=true 时也看分类） */
export function matchItem(it, f, { withCat = true } = {}) {
  const q = f.q.trim().toLowerCase();
  if (withCat && !catMatch(it, f)) return false;
  if (q && !(`${it.name}${it.subcategory || ""}${t(it.subcategory || "")}${it.notes || ""}${placeText(it)}`).toLowerCase().includes(q)) return false;
  if (f.locs?.length && !itemLocKeys(it).some((k) => f.locs.includes(k))) return false;   // 位置可多选（js/pantry/multi-groups.js）：一件物品在所选位置之一
  if (!ownerMatch(it, f.owner, !!f.ownerScope)) return false;
  if (!audienceMatch(it, f.aud)) return false;   // 药品适用人群（item-audience.js）
  if (addedActive(f) && !addedMatch(it, addedWindow(f), f.addKind)) return false;   // 近 N 天 / 自选日期入库（stocked.js）
  if (f.status === "alert") return it.status !== "ok" && !it.muted;   // 「要补货」= 需要提醒的；已设为不提醒的缺货物品用「缺货 / 少货」筛选仍能找到
  if (f.status === "exp") return !!it.exp && it.qty > 0;   // 临期 = 还有库存的（口径同 core/restock-need.js）
  if (f.status !== "all") return it.status === f.status;
  return true;
}
