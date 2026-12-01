/* 设置 → 分类与小类里「翻译 / 英文名」的动作（2026-12-01.14）：就地展开一行输入框，保存时每个名字写进 custom_terms（和原来的翻译清单同一张表，
 * 站内所有显示名字的地方本来就读它）；只改英文，简体 / 繁體已有的值原样保留。点击走 click.js 的 cat-trans- 前缀。 */
import { Store } from "../core/store.js";
import { state } from "../core/state.js";
import { glossaryOf, t } from "../core/i18n.js";
import { toast } from "../core/util.js";

export async function catTransAction(action, el, { refresh, render }) {
  const ui = (state.catUi ||= { q: "", missing: false, trans: null });
  if (action === "cat-trans-open") { ui.trans = el.dataset.id; return render(); }
  if (action === "cat-trans-cancel") { ui.trans = null; return render(); }
  if (action !== "cat-trans-save") return;
  let n = 0;
  for (const inp of el.closest("[data-cat-trans]").querySelectorAll("[data-term-en]")) {
    const term = inp.dataset.termEn, en = inp.value.trim() || null, was = glossaryOf(term) || {};
    if (en === (was.en || null)) continue;
    const row = { term, zh: was.zh || null, en, hant: was.hant || null };
    if (!row.zh && !row.en && !row.hant) { if (was.id) await Store.deleteTerm(term); } else await Store.saveTerm(row);
    n++;
  }
  ui.trans = null;
  toast(n ? t("已保存 {n} 条翻译", { n }) : t("没有改动"));
  return refresh();
}
