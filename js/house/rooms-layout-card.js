/* 房屋资料 →「房间与存放位置」页的「房间构成」卡片：房间构成 + 每层的房间合成一个区块，
 * 平时是只读摘要 + 右上角「编辑」；点编辑（?sec=rooms&edit=layout）只这一块变成表单，带自己的「取消 / 保存」，页面底部不再有整页的保存栏。
 * 表单本身（字段 lay_*）在 rooms-ui.js 的 roomsFieldset；保存走 house-form.js 的 saveHouseForm（data-back 指回这一页）。 */
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { layoutOf } from "../core/rooms-logic.js";
import { floorName, levelCount, levelRows, livingLevels } from "../core/rooms-levels.js";
import { roomsFieldset } from "./rooms-ui.js";

const pageHref = (edit) => `${href("house", "profile")}?sec=rooms${edit ? "&edit=layout" : ""}`;
/** 「3 房 2 卫 + 1 半卫」 */
const bedBath = (p) => t("{b} 房 {a} 卫", { b: p.beds ?? 0, a: p.baths ?? 0 }) + (p.half_baths ? t(" + {n} 半卫", { n: p.half_baths }) : "");

/** 只读摘要：总体 + （多层时）每层各几房几卫 */
function layoutFacts(d) {
  const feats = d.features || [], L = layoutOf(d.layout, d.region, d.house_type, feats), multi = levelCount(L, livingLevels(L, feats)) >= 2 && L.floor_plan;
  const row = (k, v) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`;
  const rows = [row(t("房间构成"), t("{b} 房 {a} 卫{h}，{f} 层", { b: L.beds, a: L.baths, h: L.half_baths ? t(" + {n} 半卫", { n: L.half_baths }) : "", f: L.floors }))];
  if (multi) rows.push(row(t("每层的房间"), levelRows(L).map(({ floor, plan }) => `${esc(floorName(floor, t))}：${esc(bedBath(plan))}`).join("<br>")));
  return `<dl class="fact-grid one">${rows.join("")}</dl>`;
}
const head = (action) => `<header class="prof-head"><span class="mi" aria-hidden="true">🛏️</span><div class="prof-t"><h3 id="rl-h">${t("房间构成")}</h3><small>${t("几房几卫、几层、每层的房间")}</small></div>${action}</header>`;

/** editing=false：只读卡片（带「编辑」）；editing=true：这一块的表单（带取消 / 保存）。 */
export function layoutCard(d, editing) {
  if (!editing) {
    return `<section class="panel prof-card" aria-labelledby="rl-h">${head(`<a class="ui-btn prof-edit" data-size="sm" data-tone="ghost" href="${pageHref(true)}" aria-label="${esc(t("编辑 {name}", { name: t("房间构成") }))}">${t("编辑")}</a>`)}${layoutFacts(d)}</section>`;
  }
  return `<form id="houseForm" class="panel prof-card" data-sec="rooms" data-back="${pageHref(false)}" data-autosave data-inline-acts novalidate aria-labelledby="rl-h">
    ${head("")}
    ${roomsFieldset(d, { bare: true })}
    <p id="houseFormError" class="form-error" role="alert"></p>
    <div class="ui-acts">
      <a class="ui-btn" data-tone="ghost" href="${pageHref(false)}" data-action="house-cancel">${t("取消")}</a>
      <button type="submit" class="ui-btn" data-tone="primary">${t("保存")}</button>
    </div>
  </form>`;
}
