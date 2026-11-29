/* 分类下拉里「搜小类 / 搜物品」用的关键词（2026-11-29）：打「体温计」「保健品」「洗鼻」就能找到「药品健康」。
 * 来源只有两处，不另外维护一张词表：① 这个分类的小类名；② 说明（cat-hints.js）里「→ 别的分类」之前列出的例子物品。
 * 下拉的搜索逻辑在 shared/ui-select.js：选项带 data-kw（用「|」隔开），打字匹配到关键词时，在选项旁边显示命中的那几个词。 */
import { CAT_HINTS } from "./cat-hints.js";
import { t } from "./i18n.js";

/** 说明里属于这个分类的例子：丢掉含「→」的段（那是别的分类的东西），其余按顿号等拆开，太长 / 太短的不要 */
export function hintTokens(text) {
  const out = [];
  for (const seg of String(text || "").split(/[；。]/)) {
    if (seg.includes("→")) continue;
    for (const tok of seg.split(/[、，,（）()＝=]/)) {
      const s = tok.trim().replace(/^等/, "");
      if (s.length >= 2 && s.length <= 8) out.push(s);
    }
  }
  return out;
}
/** 一个分类的搜索关键词：小类名（当前语言 + 中文原文）+ 说明里的例子，去重 */
export function catKeywords(c) {
  const all = [...(c.subs || []).flatMap((s) => [t(s), s]), ...hintTokens(CAT_HINTS[c.id])];
  return [...new Set(all.filter(Boolean))];
}
