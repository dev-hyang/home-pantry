/* 设置 → 分类与小类（2026-12-01.14）：每个分类一行记录，英文名跟着名字走，不再去翻译清单里找。
 *   按空间分成可折叠的面板（样式和房屋资料的房间清单同一套）；行：图标 + 名字 + 标签（自建 / 改过 / 已隐藏 / 缺英文）+ 小字另一种语言 + 小类；
 *   ⋯ 菜单：编辑（原来的分类表单）、翻译 / 英文名（就地展开，每个自己起的名字一个英文输入框，存进 custom_terms）。
 *   顶上一个搜索框（中文 / English 都能搜）和「只看缺英文名的」。内置分类的英文来自站内字典，不能改；没改过的内置分类不列翻译。 */
import { catsOf, esc } from "../core/util.js";
import { enOf, glossaryOf, lang, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { lpAttr } from "../core/long-press.js";
import { moreMenu } from "../core/more-menu.js";

export const catUi = () => (state.catUi ||= { q: "", missing: false, trans: null });

/** 这个分类里家里自己起的名字（要自己填英文的）：自建 = 分类名 + 全部小类；改过的内置 = 改过的名字 + 自己加的小类；没改的内置 = 没有 */
export function catTerms(c) {
  if (c.custom) return [c.name, ...(c.subs || [])];
  if (c.overridden) return [...(c.name !== c.base.name ? [c.name] : []), ...(c.subs || []).filter((s) => !(c.base.subs || []).includes(s))];
  return [];
}
/** 有英文：自己填过 / 站内字典有 / 本来就是英文字母写的 */
export const hasEn = (term) => !!enOf(term) || /^[\x20-\x7E]+$/.test(term);
/** 另一种语言的名字：英文界面显示原文（中文），其他界面显示英文；没有或一样就不显示 */
export const otherOf = (term) => { const o = lang === "en" ? term : enOf(term); return o && o !== t(term) ? o : ""; };
const badge = (text, tone) => `<span class="ui-badge" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-soft>${esc(text)}</span>`;

function transRow(c) {
  const fields = catTerms(c).map((term) => `<label class="spot-edit-f">${esc(term)}<input data-term-en="${esc(term)}" maxlength="60" value="${esc(glossaryOf(term)?.en || "")}" placeholder="English"></label>`).join("");
  return `<li class="ui-row spot-row2 is-editing" data-variant="record" data-cat-trans="${c.id}"><div class="spot-edit">${fields}</div>
    <div class="ui-acts"><button type="button" class="ui-btn" data-size="sm" data-action="cat-trans-cancel">${t("取消")}</button><button type="button" class="ui-btn" data-size="sm" data-tone="primary" data-action="cat-trans-save">${t("保存")}</button></div></li>`;
}

function catRow(c, miss) {
  if (catUi().trans === c.id) return transRow(c);
  const terms = catTerms(c), sub = otherOf(c.name), subs = (c.subs || []).map((s) => t(s)).join(" · ");
  const items = [{ label: t("编辑"), action: "cat-edit", data: { cat: c.id } }, terms.length && { label: t("翻译 / 英文名"), action: "cat-trans-open", data: { id: c.id } }].filter(Boolean);
  const tags = (c.custom ? badge(t("自建"), "accent") : c.overridden ? badge(t("改过")) : "") + (c.hidden ? badge(t("已隐藏")) : "") + (miss ? badge(t("缺 {n} 个英文名", { n: miss }), "caution") : "");
  return `<li class="ui-row spot-row2${c.hidden ? " is-off" : ""}" data-variant="record" ${lpAttr(items, t(c.name))}>
    <span class="mi" style="--cat:${c.color}" aria-hidden="true">${c.icon}</span>
    <div class="spot-main"><div class="spot-name"><b>${esc(t(c.name))}</b>${tags}</div>${sub ? `<small class="spot-sub">${esc(sub)}</small>` : ""}${subs ? `<small class="spot-sub">${esc(subs)}</small>` : ""}</div>
    <span class="spot-quick"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="cat-edit" data-cat="${c.id}">${t("编辑")}</button></span>
    ${moreMenu(items, { label: `${t(c.name)} · ${t("更多操作")}` })}
  </li>`;
}

/** 搜索用的文本：分类名、小类，中文和英文都放进去 */
const textOf = (c) => [c.name, t(c.name), otherOf(c.name), ...(c.subs || []).flatMap((s) => [s, t(s), otherOf(s)])].join(" ").toLowerCase();

/** 按空间分组的分类面板（搜索 / 筛选已套用）；每次搜索只重画这一块 */
export function catListHtml() {
  const ui = catUi(), q = ui.q.trim().toLowerCase(), spaces = [["pantry", "日常消耗品"], ["house", "汽车房屋消耗品"], ["gear", "家居耐用品"]].filter(([s]) => s !== "gear" || state.gearEnabled);
  const blocks = spaces.map(([s, name]) => {
    const all = catsOf(s, { withHidden: true }), rows = all.map((c) => ({ c, miss: catTerms(c).filter((x) => !hasEn(x)).length }))
      .filter(({ c, miss }) => (!q || textOf(c).includes(q)) && (!ui.missing || miss));
    if ((q || ui.missing) && !rows.length) return "";
    const stats = `${t("{n} 个分类", { n: all.length })} · ${t("缺英文名 {n}", { n: all.reduce((n, c) => n + catTerms(c).filter((x) => !hasEn(x)).length, 0) })}`;
    return `<details class="room-group" open><summary class="sub-legend"><span class="grp-title"><b>${esc(t(name))}</b><small class="grp-stats">${esc(stats)}</small></span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
      <div class="cat-rows"><ul class="spot-list cat-list">${rows.map(({ c, miss }) => catRow(c, miss)).join("")}</ul>
        <p class="room-acts"><button type="button" class="ui-btn" data-size="sm" data-action="cat-new" data-space="${s}">＋ ${t("新分类")}</button></p></div></details>`;
  }).join("");
  return blocks || `<p class="muted">${t("没有匹配的分类")}</p>`;
}
export function catToolbar() {
  const ui = catUi();
  return `<div class="cat-bar"><input id="catQ" type="search" autocomplete="off" aria-label="${esc(t("搜索分类、小类"))}" placeholder="${esc(t("搜索分类、小类（中文 / English）"))}" value="${esc(ui.q)}">
    <label class="check-inline"><input type="checkbox" id="catMissing" ${ui.missing ? "checked" : ""}><span>${t("只看缺英文名的")}</span></label></div>`;
}

const repaintList = () => { const el = document.getElementById("catList"); if (el) el.innerHTML = catListHtml(); };
document.addEventListener("input", (e) => { if (e.target.id === "catQ") { catUi().q = e.target.value; repaintList(); } });
document.addEventListener("change", (e) => { if (e.target.id === "catMissing") { catUi().missing = e.target.checked; repaintList(); } });
