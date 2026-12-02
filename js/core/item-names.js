/* 物品的「另一语言名称」（2026-12-02，迁移 127）：北美家庭常用英文名，界面在中英文之间切换时物品要显示对应语言的名字。
 * 存法：物品自己的 name 是用户写的那种语言；另一语言的名字存成这件物品的一条带 lang 的别名（item_aliases.lang = zh / en）。
 * 所以防重自动成立：别名本来就是「一个叫法只能对应一件」，findItem 也按别名比对，milk 和 牛奶 关联后再录哪个都对上同一件。
 * 这里放：判断一段文字是中文还是英文、按界面语言挑显示名、用站内字典识别「牛奶 ↔ milk」、给表单的另一语言名称建议。 */
import { state } from "./state.js";
import { enOf, lang, zhOf } from "./i18n.js";
import { normName, setCrossMatch } from "./item-match.js";

/** 一段文字是哪种语言：含汉字 = zh；含英文字母 = en；都没有（纯数字符号）= null */
export const scriptOf = (s) => (/[㐀-鿿]/.test(String(s ?? "")) ? "zh" : /[A-Za-z]/.test(String(s ?? "")) ? "en" : null);
const uiLang = () => (lang === "en" ? "en" : "zh");

/** 这件物品某种语言的名字（带 lang 的别名）；没有返回 "" */
export const altNameOf = (itemId, l) => (state.itemAliases || []).find((a) => a.item_id === itemId && a.lang === l)?.alias || "";
/** 这件物品的另一语言名称（和 name 不同语言的那条）及它的语言 */
export function altOf(it) {
  const own = scriptOf(it?.name), other = own === "zh" ? "en" : "zh";
  const alias = own ? altNameOf(it.id, other) : "";
  return alias ? { alias, lang: other } : null;
}

/** 按界面语言挑显示名：名字本来就是界面语言 → 原样；否则有另一语言名称就用它，没有就显示原名（不做机器翻译） */
export function itemLabel(it) {
  if (!it) return "";
  const ui = uiLang(), own = scriptOf(it.name);
  if (!own || own === ui) return it.name;
  return altNameOf(it.id, ui) || it.name;
}

/** 站内字典里一个中文名的英文（字典还没加载时返回空串，并开始加载） */
const enForZh = (zh) => String(enOf(zh) || "").trim();

/** 两个名字是不是「中英文互译」：牛奶 ↔ milk；英文一方可以多带品牌和规格（Palmolive hand soap 2-pack ↔ 洗手液）。只做建议用，不当作同一件 */
export function crossHit(a, b) {
  const sa = scriptOf(a), sb = scriptOf(b);
  if (!sa || !sb || sa === sb) return false;
  const [zh, en] = sa === "zh" ? [a, b] : [b, a], e = normName(enForZh(zh)), k = normName(en);
  return !!e && e.length >= 3 && (e === k || k.includes(e));
}
setCrossMatch(crossHit);

/** 表单里「另一语言名称」的建议：中文名 → 字典里的英文；英文名 → 字典里的中文（没有返回 ""） */
export function suggestAlt(name) {
  const s = scriptOf(name), n = String(name || "").trim();
  if (!n) return "";
  return s === "zh" ? enForZh(n) : s === "en" ? zhOf(n) : "";
}

/* ── 物品表单保存用 ── */
/** 表单里的「另一语言名称」→ { alias, lang }（和名称同一种语言的当普通别名，lang = null）；空 / 和名称一样返回 null */
export function altName(fe, name) {
  const alias = String(fe.name_alt?.value ?? "").trim().slice(0, 60);
  if (!alias || normName(alias) === normName(name)) return null;
  const s = scriptOf(alias);
  return { alias, lang: s && s !== scriptOf(name) ? s : null };
}
/** 表单里的普通别名（逗号隔开）：去掉空的、和名称 / 另一语言名称一样的 */
export const plainAliases = (fe, name, alt) => [...new Set(String(fe.aliases?.value ?? "").split(/[,，、;；]/).map((x) => x.trim().slice(0, 60)).filter((x) => x && normName(x) !== normName(name) && normName(x) !== normName(alt)))];
/** 一组别名的比较键（带不带语言都算）：没变就不写库 */
export const aliasKey = (list) => list.map((a) => `${a.lang || ""}:${a.alias ?? a}`).sort().join("|");
