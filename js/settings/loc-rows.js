/* 储藏 → 设置 → 存放位置（2026-12-01.16）：和「分类与小类」同一套画法——按房间分组的可折叠面板，每个位置一行记录
 * （名字 + 标签 + 小字英文名 / 用了几件 / 原名），⋯ 菜单「重命名 / 英文名」；顶上搜索（中文 / English）。
 * 重命名表单里多一栏「英文名」，存进 custom_terms（和分类同一张表）。旧的「我的 → 设置 → 存放位置」等新页稳定后再删。 */
import { esc } from "../core/util.js";
import { glossaryOf, t } from "../core/i18n.js";
import { state } from "../core/state.js";
import { CUSTOM_GROUP, locationGroups, locationUsage } from "../core/locations.js";
import { lpAttr } from "../core/long-press.js";
import { moreMenu } from "../core/more-menu.js";
import { hasEn, otherOf } from "./cat-rows.js";

export const locUi = () => (state.locUi ||= { q: "" });
const badge = (text, tone) => `<span class="ui-badge" data-size="sm"${tone ? ` data-tone="${tone}"` : ""} data-soft>${esc(text)}</span>`;

/** 只有自定义的位置要自己填英文；内置位置的英文来自站内字典（字典还没加载完时也不误报） */
const needEn = (l) => l.custom && !hasEn(l.name);

function locRow(l) {
  const n = locationUsage(state, l.name), other = otherOf(l.name), miss = needEn(l);
  const items = [{ label: t("重命名 / 英文名"), action: "loc-edit", data: { name: l.name } }];
  const tags = (l.custom ? badge(l.replaces ? t("已改名") : t("自定义"), "accent") : "") + (miss ? badge(t("缺英文名"), "caution") : "");
  const info = `${n ? t("{n} 件物品 / 设备", { n }) : t("还没放东西")}${l.replaces ? ` · ${t("原为“{name}”", { name: t(l.replaces) })}` : ""}`;
  return `<li class="ui-row spot-row2" data-variant="record" ${lpAttr(items, t(l.name))}>
    <div class="spot-main"><div class="spot-name"><b>${esc(t(l.name))}</b>${tags}</div>${other ? `<small class="spot-sub">${esc(other)}</small>` : ""}<small class="spot-sub">${esc(info)}</small></div>
    <span class="spot-quick"><button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="loc-edit" data-name="${esc(l.name)}">${t("重命名")}</button></span>
    ${moreMenu(items, { label: `${t(l.name)} · ${t("更多操作")}` })}
  </li>`;
}

/** 新建 / 重命名表单：位置名、英文名、所在分组 */
export function locFormHtml(lf) {
  const grpOpts = [...window.LOCATION_GROUPS, CUSTOM_GROUP].map((g) => `<option value="${g.id}" ${(lf.grp || "custom") === g.id ? "selected" : ""}>${esc(t(g.name))}</option>`).join("");
  return `<form id="locForm" class="panel">
    <div class="section-head" style="margin-bottom:8px"><h3 style="font-size:16px">${lf.oldName ? t("重命名：{name}", { name: t(lf.oldName) }) : t("新位置")}</h3>
      <p>${lf.oldName ? t("用到这个位置的物品和设备会一起改名") : t("会出现在物品 / 设备的位置下拉里，全家共用")}</p></div>
    <div class="form-grid">
      <label>${t("位置名")}<input name="name" required maxlength="20" placeholder="${t("例如：Emma 的房间、车库架子")}" value="${esc(lf.name || "")}"></label>
      <label>${t("英文名")}<input name="en" maxlength="60" placeholder="${esc(t("英文名（选填）"))}" value="${esc(glossaryOf(lf.name)?.en || "")}"></label>
      <label>${t("所在分组")}<select name="grp">${grpOpts}</select></label>
    </div>
    <div class="ui-acts" style="margin-top:10px"><button type="submit" class="ui-btn" data-size="sm" data-tone="primary">${t("保存")}</button>
      <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="loc-cancel">${t("取消")}</button>
      ${lf.id ? `<span class="spacer"></span><button type="button" class="ui-btn" data-size="sm" data-tone="danger" data-action="loc-del" data-id="${lf.id}">${t("删除")}</button>` : ""}</div>
  </form>`;
}

const textOf = (l) => [l.name, t(l.name), otherOf(l.name)].join(" ").toLowerCase();
/** 按房间分组的位置面板（搜索已套用）；搜索时只重画这一块 */
export function locListHtml() {
  const q = locUi().q.trim().toLowerCase();
  const blocks = locationGroups().map((g) => {
    const rows = g.locs.filter((l) => !q || textOf(l).includes(q));
    if (q && !rows.length) return "";
    const miss = g.locs.filter(needEn).length, stats = `${t("{n} 个位置", { n: g.locs.length })} · ${t("缺英文名 {n}", { n: miss })}`;
    return `<details class="room-group" open><summary class="sub-legend"><span class="grp-title"><b>${esc(t(g.name))}</b><small class="grp-stats">${esc(stats)}</small></span><span class="ui-chev" data-dir="down" aria-hidden="true">▾</span></summary>
      <div class="cat-rows"><ul class="spot-list">${rows.map(locRow).join("")}</ul>
        <p class="room-acts"><button type="button" class="ui-btn" data-size="sm" data-action="loc-new" data-grp="${g.id}">＋ ${t("新位置")}</button></p></div></details>`;
  }).join("");
  return blocks || `<p class="muted">${t("没有匹配的位置")}</p>`;
}
export function locPanel() {
  const lf = state.locForm;
  return `${lf ? locFormHtml(lf) : ""}
    <p class="muted" style="margin:0 0 10px;font-size:13px">${t("按房间分组，物品 / 设备的位置下拉也按这个分组显示；下拉末尾的“＋ 新位置…”可以边填边加。")}</p>
    <div class="cat-bar"><input id="locQ" type="search" autocomplete="off" aria-label="${esc(t("搜索位置"))}" placeholder="${esc(t("搜索位置（中文 / English）"))}" value="${esc(locUi().q)}"></div>
    <div id="locList">${locListHtml()}</div>`;
}

document.addEventListener("input", (e) => {
  if (e.target.id !== "locQ") return;
  locUi().q = e.target.value;
  const el = document.getElementById("locList"); if (el) el.innerHTML = locListHtml();
});
