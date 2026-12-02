/* 设备、账单这类「可以同名、不需要防重」的名字：另一语言名称存进 custom_terms（原名 → 另一种语言），
 * 界面切换语言时 t(名字) 自动用它（设备的 assetName、账单标题等本来就走 t()）。
 * 物品不用这个：物品要防重，用带语言标记的别名（item-names.js）。名字是中文就存英文，是英文就存中文。 */
import { Store } from "./store.js";
import { glossaryOf, setGlossary, t } from "./i18n.js";
import { esc } from "./util.js";
import { scriptOf } from "./item-names.js";

const slotOf = (name) => (scriptOf(name) === "zh" ? "en" : scriptOf(name) === "en" ? "zh" : null);

/** 表单里的「另一语言名称（选填）」；当前值 = 这个名字已有的翻译 */
export function termAltField(name, { cls = "" } = {}) {
  const slot = slotOf(name), cur = slot ? glossaryOf(name)?.[slot] || "" : "";
  return `<label${cls ? ` class="${cls}"` : ""}>${t("另一语言名称（选填）")}
    <input name="term_alt" maxlength="60" autocomplete="off" placeholder="${esc(t("例如：Milk / 牛奶"))}" value="${esc(cur)}">
    <small class="muted">${t("名称是中文就填英文，反过来也行。界面切到另一种语言时显示它")}</small>
  </label>`;
}

/** 保存：只动这个名字在另一种语言上的那一栏，别的语言的翻译原样保留；清空 = 去掉（都空了就删这一行） */
export async function saveTermAlt(name, alt) {
  const slot = slotOf(name); if (!slot) return;
  const was = glossaryOf(name) || {}, next = String(alt || "").trim().slice(0, 60) || null;
  if (next === (was[slot] || null)) return;
  const row = { term: name, zh: was.zh || null, en: was.en || null, hant: was.hant || null, [slot]: next };
  if (!row.zh && !row.en && !row.hant) { if (was.id) await Store.deleteTerm(name); } else await Store.saveTerm(row);
  setGlossary(await Store.listTerms());
}
