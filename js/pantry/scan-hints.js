/* 线上订单（JSON）导入的确认页：每行商品和已有物品对一下，行下面提示（画行的时候算好，重画不丢）。
 * 对得上的（写法一样、别名、中英文互译）/ 相近的（品牌不同的洗手液 → 已有的「洗手液」）只提示，不替用户选：
 * 订单默认只记花费、不入库，要补库存由用户在「放进库存」里选那件；选了之后会自动把这行的叫法记成那件的别名，下次直接对上（scan-events.js）。 */
import { findItem, scanSpaces, similarItems } from "../core/item-match.js";
import { itemLabel } from "../core/item-names.js";
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";

/** 一行的提示文字（on = 这次是 JSON 导入；其余返回 ""） */
function hintText(x, on) {
  const name = String(x.name || "").trim(); if (!on || !name) return "";
  const spaces = scanSpaces(), same = findItem(name, { spaces });
  if (same) return t("已有「{name}」；要补它的库存，在「放进库存」里选它", { name: itemLabel(same) });
  const near = similarItems(name, { spaces });
  return near.length ? t("相近的已有物品：{list}。是同一样东西就在「放进库存」里选它", { list: near.map(itemLabel).join("、") }) : "";
}
/** 行下面的提示段落（没有提示就是隐藏的空段落，输入名称时 scan-events.js 的 nameMatch 会接着改它） */
export const nameHintHtml = (x, on) => { const s = hintText(x, on); return `<p class="name-hint" role="status" ${s ? "" : "hidden"}>${esc(s)}</p>`; };
