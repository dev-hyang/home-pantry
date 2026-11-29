/* 录入购物每一行的「小类」：紧跟在「新物品的分类」后面，随分类联动（和物品表单里的小类同一份 data.js 的 subs）。
 * 默认按名称猜（subGuess），猜不到选第一项以外的空；用户自己选过就不再跟着名称 / 分类变。
 * 单独一个文件：scan-events.js 已经接近 300 行。 */
import { catOf, esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { subGuess } from "./scan-common.js";
import { categoryOptions } from "./meals-sync.js";
import { hintHtml, updateHint } from "../core/cat-hints.js";

/** 小类下拉的选项：selected 不在列表里（旧值）也保留；第一项是「（不分小类）」 */
export function subOptionsHtml(cat, selected) {
  const subs = catOf(cat)?.subs || [];
  const list = selected && !subs.includes(selected) ? [selected, ...subs] : subs;
  return `<option value="">${esc(t("（不分小类）"))}</option>` + list.map((s) => `<option value="${esc(s)}" ${s === selected ? "selected" : ""}>${esc(t(s))}</option>`).join("");
}
/** 一行里的「小类」下拉（跟在分类后面；和分类一样只在「新建物品」的行显示） */
export const subFieldHtml = (x) => `<label class="span-2 scan-cat scan-sub">${t("小类")}<select name="sub" data-search>${subOptionsHtml(x.category, x.sub ?? subGuess(x.name, x.category))}</select></label>`;

/** 「只记花费」的行：花费分类（和手动记一笔花费共用同一份「一级 · 二级」分组下拉）；放在新物品分类的位置，只在不是「新建物品」的行显示。
 *  x.scat = 这一行自己选的；没选过用这张小票的默认（JSON 导入没对上库存的是「综合购物（待细分）」） */
export const spendCatFieldHtml = (x, rcCat) => { const c = x.scat || rcCat || "other"; return `<label class="span-2 scan-spendcat">${t("花费分类")}<select name="scat" data-search data-cat-hint>${categoryOptions(c, { spend: true })}</select>${hintHtml(c)}</label>`; };

/** 把这一行的小类重新按「分类 + 名称」选一次（用户自己选过的不动） */
function resync(row) {
  const cat = row?.querySelector('[name="cat"]'), sub = row?.querySelector('[name="sub"]');
  if (!cat || !sub || sub.dataset.touched === "1") return;
  sub.innerHTML = subOptionsHtml(cat.value, subGuess(row.querySelector('[name="name"]')?.value || "", cat.value));
  sub.dispatchEvent(new Event("change"));   // 可搜索下拉的文字跟着变（不冒泡）
  updateHint(cat);   // 手动添加选了库存物品时分类是程序改的，说明也跟着换
}
document.addEventListener("change", (e) => {
  const row = e.target.closest?.(".scan-row"); if (!row) return;
  if (e.target.name === "sub" && e.isTrusted) { e.target.dataset.touched = "1"; return; }
  if (e.target.name === "cat") {   // 换了分类：小类的选项换成新分类的；以前选的小类不属于新分类了，作废
    const sub = row.querySelector('[name="sub"]'); if (sub && e.isTrusted) delete sub.dataset.touched;
    resync(row);
  } else if (e.target.name === "target") resync(row);   // 手动添加选了库存里的物品：分类被程序改了
});
document.addEventListener("input", (e) => { if (e.target.name === "name" && e.target.closest?.("#scanForm")) resync(e.target.closest(".scan-row")); });
