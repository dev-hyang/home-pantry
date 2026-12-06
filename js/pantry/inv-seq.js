/* 库存清单的「上一件 / 下一件」顺序：进物品详情的那一刻，按清单实际画出来的顺序存一份完整的 id 列表（不是继续加载截断后的那一部分）。
 * 物品视图：按容器（日常消耗品 / 汽车房屋消耗品 / 家居耐用品）依次，容器内按当前排序；分类视图：按分类顺序，分类内按当前排序。
 * 和 inventory-items.js 的 renderInvRows / renderInvList 保持同一套顺序；改了那边的排序方式，这里也要改。 */
import { inSpace, spaceOf } from "../core/util.js";
import { state } from "../core/state.js";
import { VIEW_KEY, invSorter, invSpaces, rowMatch } from "./inv-sync-common.js";
import { catSel, groupedCats, matchItem } from "./inventory-match.js";

const rowsView = () => { try { return localStorage.getItem(VIEW_KEY) !== "cats"; } catch { return true; } };

export function inventoryItemOrder() {
  const f = state.filter;
  if (rowsView()) {
    const pick = catSel(f).cats;
    return invSpaces().filter((s) => f.space === "all" || s === f.space).filter((s) => !(pick.length && !pick.some((id) => spaceOf(id) === s)))
      .flatMap((s) => state.enriched.filter(inSpace(s)).filter(rowMatch).sort(invSorter(f.sort)).map((x) => x.id));
  }
  const space = f.space === "all" ? "pantry" : f.space;
  const byCat = new Map();
  for (const x of state.enriched.filter(inSpace(space)).filter((it) => matchItem(it, f))) { const a = byCat.get(x.category); if (a) a.push(x); else byCat.set(x.category, [x]); }
  return groupedCats(space).flatMap((e) => e.cats).flatMap((c) => (byCat.get(c.id) || []).sort(invSorter(f.sort)).map((x) => x.id));
}
