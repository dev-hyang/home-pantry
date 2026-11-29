/* 相近分类的一行说明：选中这个分类后，下拉下面显示「这类放什么、别的东西去哪」。
 * 只收容易混的几组；id 是 data.js 的分类 id（花费分类的叶子 id 和它们相同，所以录入购物的「花费分类」也用同一份）。
 * 加一组：在 CAT_HINTS 加一行、在 i18n/en.js 加英文；用法：下拉带 data-cat-hint，后面（同一个 label 里）放 <small class="muted cat-hint">。 */
import { t } from "./i18n.js";

export const CAT_HINTS = {
  study: "笔、橡皮、尺、圆规、练习本、打印纸墨；书包、计算器、教材 → 图书乐器",
  gear_study: "书包、计算器、教材绘本、乐器；笔、橡皮、尺、圆规 → 文具耗材",
  gear_home: "被子、床单、毛巾、窗帘、浴帘；床、桌椅 → 家具",
  gear_furniture: "床、沙发、桌椅、柜子、灯；收纳箱、摆件 → 装饰收纳",
  gear_decor: "收纳箱、摆件、节日装饰、晾衣架、浴室置物架",
  daily: "纸巾、清洁剂、洗衣液、垃圾袋；洗发牙膏 → 个人护理，药 → 药品健康",
  personal_care: "洗发、牙膏、护肤、卫生用品；纸巾、清洁剂 → 纸品清洁",
  health: "常备药、维生素、创可贴；洗发牙膏 → 个人护理",
  baby: "纸尿裤、奶粉辅食、湿巾；婴儿床、推车、安全座椅 → 婴童用品",
  gear_baby: "婴儿床、推车、安全座椅、喂养用品；纸尿裤、奶粉 → 母婴耗材",
  gear_kitchen: "锅碗、刀具、保鲜盒；电饭锅、微波炉 → 家用电器，保鲜袋、锡纸 → 纸品清洁",
  gear_appliance: "电饭锅、微波炉、吸尘器、空调；锅碗、保鲜盒 → 厨具餐具",
};
export const catHint = (id) => (CAT_HINTS[id] ? t(CAT_HINTS[id]) : "");
/** 一个分类下拉后面的说明元素 */
export const hintHtml = (id) => `<small class="muted cat-hint">${catHint(id).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))}</small>`;

/** 下拉的值变了（用户选、或程序改了再调一次）：更新同一个 label 里的说明 */
export function updateHint(sel) {
  const el = sel?.closest("label")?.querySelector(".cat-hint"); if (el) el.textContent = catHint(sel.value);
}
if (typeof document !== "undefined") document.addEventListener("change", (e) => { if (e.target.matches?.("select[data-cat-hint]")) updateHint(e.target); });
