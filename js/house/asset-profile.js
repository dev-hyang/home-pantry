/* 设备（非车辆）的「概要卡」和「详情页」：
 * 概要卡 = 枢纽页最上面一张卡（图标 + 名称 + 一眼能看完的关键信息 + ⋮ 菜单），整张卡可点 → 详情；
 * 详情页 = 档案各分区各一张卡，右上角有自己的「编辑」。字段口径见 asset-facts.js / asset-form.js。 */
import { ASSET_SECTIONS } from "./asset-supplies.js";
import { equipmentFacts } from "./asset-facts.js";
import { ageText, assetCrumb } from "./asset-list.js";
import { assetName } from "./assets-logic.js";
import { esc, fmt, fmtDate, money, num } from "../core/util.js";
import { href } from "../core/router.js";
import { moreMenu } from "../core/more-menu.js";
import { priceOrNull, pricesOk } from "../core/finance-access.js";
import { t } from "../core/i18n.js";
import { H, hasUnits } from "./asset-common.js";
import { placeText } from "../core/place-text.js";

/** 设备档案的分区（和表单的分区一致；「位置与数量」只有固定装置才有） */
export const equipmentSections = (a) => ASSET_SECTIONS.filter((s) => !s.veh && (!s.fx || hasUnits(a)));

/** 概要卡里的关键信息：[标签, 已转义的值]，没填的不列（来源：基本信息、年份与保修、寿命与保养周期、费用与负责方、备注） */
function keyFacts(a) {
  const pp = pricesOk() ? priceOrNull(a.purchase_price) : null, own = a.owner && H().OWNERS[a.owner];
  const life = [num(a.expected_life_years) ? t("约 {n} 年", { n: fmt(a.expected_life_years) }) : "", a.service_interval_months ? t("每 {n} 个月保养", { n: a.service_interval_months }) : ""].filter(Boolean).join(" · ");
  const age = a.installed_on ? `${esc(fmtDate(a.installed_on))}${a.ageYears != null ? ` · ${esc(t("已用 {age}", { age: ageText(a) }))}` : ""}` : "";
  return [
    [t("位置"), esc(placeText(a))], [t("安装 / 购买日期"), age],
    [t("整机保修到"), a.warranty_until ? esc(fmtDate(a.warranty_until)) : ""], [t("寿命与保养周期"), esc(life)],
    [t("购买价格"), pp != null ? esc(money(num(pp))) : ""], [t("谁负责维护"), own ? esc(t(own.name)) : ""],
    [t("备注"), a.notes ? esc(a.notes.length > 60 ? `${a.notes.slice(0, 60)}…` : a.notes) : ""],
  ].filter(([, v]) => v);
}

/** 概要卡：点卡片（名称链接撑满整张卡）进详情；⋮ 里有 详情 / 编辑 / 保养 / 删除。summary = 状态徽标行（assetSummary） */
export function assetProfileCard(a, summary) {
  const base = href("asset", a.id), facts = keyFacts(a);
  const sub = [a.t ? t(a.t.name) : "", a.brand, a.model].filter(Boolean).join(" · ");
  return `<div class="house-card asset-prof-card">
    <div class="house-head"><span class="house-ico" aria-hidden="true">${a.t?.icon || "⚙️"}</span>
      <div class="grow"><h2 class="house-name"><a class="prof-link" href="${base}?sec=profile">${esc(assetName(a))}</a></h2>${sub ? `<p class="muted house-sub-line">${esc(sub)}</p>` : ""}</div>
      <span class="head-acts">${moreMenu([{ label: t("详情"), href: `${base}?sec=profile`, first: true }, { label: t("编辑"), href: `${base}?sec=all` }, { label: t("保养"), href: `${base}?log=1` }, { label: t("删除"), action: "asset-delete", danger: true }])}</span></div>
    ${summary}
    ${facts.length ? `<dl class="fact-grid">${facts.map(([k, v]) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : `<p class="muted prof-empty">${t("还没填资料：点「编辑」补上品牌、型号、日期和保修。")}</p>`}
  </div>`;
}

/** 详情页：每个分区一张普通卡（图标 + 标题 + 右上角「编辑」），卡里是该分区已填的字段；样式和车辆资料页一致 */
export function assetDetailPage(a, root) {
  const base = href("asset", a.id);
  const cards = equipmentSections(a).map((s) => `<section class="panel prof-card" aria-labelledby="ap-${s.id}"><header class="prof-head"><span class="mi" aria-hidden="true">${s.icon}</span>
      <div class="prof-t"><h3 id="ap-${s.id}">${t(s.name)}</h3></div>
      <a class="ui-btn prof-edit" data-size="sm" data-tone="ghost" href="${base}?sec=${s.id}" aria-label="${esc(t("编辑 {name}", { name: t(s.name) }))}">${t("编辑")}</a></header>
      ${equipmentFacts(a, s.id)}</section>`).join("");
  return `<section class="section menu-page">${assetCrumb(a, root, base, t("设备详情"))}
    <div class="section-head"><h2>${esc(assetName(a))}</h2></div>
    <div class="prof-grid prof-one">${cards}</div></section>`;
}
