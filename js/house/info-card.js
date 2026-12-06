/* 房屋首页的信息卡：每套房产一张、每辆车一张，整张卡点进它的概览（名称链接用 ::after 撑满，卡里没有别的链接 / 按钮 / ⋮）。
 * 房产卡和车辆卡用同一套外观和同样的行数（标签行 + 4 行信息），所以并排时大小接近；缺的字段显示「未填」。
 * 同一份 HTML：宽屏（≥ 900px）显示完整卡，手机只显示 图标 + 名称 + 一行 + 待处理数（精简，CSS 切换，见 styles.css「信息卡」）。 */
import { canManageHome } from "../settings/members.js";
import { daysUntil, esc, fmt, fmtDate, num } from "../core/util.js";
import { ageText } from "./asset-list.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { state } from "../core/state.js";
import { KIND_ICON } from "../menu.js";
import { openDeal, openVehicleDeal, statusText } from "./deals.js";
import { insuranceStatus } from "./house-sections.js";
import { hoaOf } from "./house-fees.js";
import { assetName, assetsDueCount } from "./assets.js";
import { isVehicle } from "./assets-logic.js";
import { C, H, SERVICE_BADGE, V, WARRANTY_BADGE, distUnit, vehStatus } from "./asset-common.js";

const chip = (label, value, cls = "") => (value ? `<span class="meta-tag ${cls}"><small>${esc(label)}</small>${esc(value)}</span>` : "");
const fact = (k, v) => `<div class="fact wide"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
const unset = () => `<span class="muted">${esc(t("未填"))}</span>`;
/** 到期日：已过期 / 30 天内到期带彩色小标，其余只显示日期；没填返回空串 */
function dueText(iso) {
  if (!iso) return "";
  const d = daysUntil(iso);
  if (d < 0) return `${esc(fmtDate(iso))} <span class="ui-badge b-out">${esc(t("已过期"))}</span>`;
  if (d <= 30) return `${esc(fmtDate(iso))} <span class="ui-badge b-soon">${esc(t("{d} 天后到期", { d }))}</span>`;
  return esc(fmtDate(iso));
}
const dueLevel = (iso) => (iso ? (daysUntil(iso) < 0 ? 2 : daysUntil(iso) <= 30 ? 1 : 0) : 0);

/** 卡片外壳：kind = house | vehicle；flag = 待处理的一句（精简卡和右上角用）；lines = 4 行信息（[名, HTML]） */
function shell({ kind, icon, name, link, sub, chips, lines, flag, arch }) {
  const title = link ? `<a class="prof-link" href="${esc(link)}">${esc(name)}</a>` : esc(name);   // 归档的房产没有概览可进：只显示名称
  const restore = arch && arch.can ? `<button type="button" class="ui-btn ic-restore" data-size="sm" data-action="${arch.action}" data-id="${esc(arch.id)}">${esc(t("恢复"))}</button>` : "";
  return `<article class="house-card ${link ? "house-link-card " : ""}info-card" data-kind="${kind}"${arch ? " data-archived" : ""}>
    <div class="house-head"><span class="house-ico" aria-hidden="true">${icon}</span>
      <div class="grow"><h3 class="house-name">${title}</h3>${sub ? `<p class="muted ic-sub">${esc(sub)}</p>` : ""}</div>
      ${arch ? `<span class="ui-badge ic-flag">${esc(t("已归档"))}</span>` : flag ? `<span class="ui-badge b-soon ic-flag">${esc(flag)}</span>` : ""}${restore}</div>
    <div class="status-line in-card ic-chips">${chips}</div>
    <dl class="fact-grid one ic-facts">${lines.map(([k, v]) => fact(k, v)).join("")}</dl>
  </article>`;
}

/** 房产卡：状态 / 类型 / 用途 + 地址、房屋保险、HOA / 物业、设备 */
export function propertyInfoCard(p) {
  const prof = state.houseProfiles?.[p.id] || null, B = window.BILLS, ins = insuranceStatus(prof), deal = openDeal(p.id);
  const age = prof?.year_built ? new Date().getFullYear() - prof.year_built : null;
  const sub = [t(H().REGIONS?.[prof?.region]?.name || ""), prof?.year_built ? t("{y} 年建成（约 {age} 年房龄）", { y: prof.year_built, age }) : ""].filter(Boolean).join("，");
  const insHtml = ins.kind === "none" ? unset() : [prof.insurance_provider ? esc(prof.insurance_provider) : "", ins.kind === "unknown" ? `<span class="muted">${esc(t("未填到期日"))}</span>` : dueText(prof.insurance_to)].filter(Boolean).join(" · ");
  const hoa = prof ? hoaOf(prof) : null;
  const hoaHtml = hoa?.enabled ? esc([hoa.name, hoa.mgmt].filter(Boolean).join(" · ") || t("已启用")) : `<span class="muted">${esc(t("没有 HOA / 物业"))}</span>`;
  const assets = (state.assetsEnriched || []).filter((a) => !isVehicle(a) && a.property_id === p.id), due = assetsDueCount({ property: p.id });
  const assetHtml = assets.length ? esc(t("{a} 台待处理 / 共 {n} 台", { a: due, n: assets.length })) : `<span class="muted">${esc(t("还没有设备"))}</span>`;
  const flags = [];
  if (ins.kind === "expired") flags.push(t("保险已过期")); else if (ins.kind === "expiring") flags.push(t("保险快到期"));
  if (due) flags.push(t("{n} 台设备待处理", { n: due }));
  return shell({ kind: "house", icon: KIND_ICON[p.kind] || "🏠", name: p.name || t("房产"), link: p.archived ? "" : `${href("house", "overview")}?prop=${encodeURIComponent(p.id)}`, sub: sub || p.address || "", arch: p.archived ? { action: "property-archive", id: p.id, can: canManageHome() } : null,
    chips: [chip(t("状态"), statusText(p)), chip(t("类型"), t(B.PROPERTY_KINDS[p.kind] || "")), chip(t("用途"), t(B.PROPERTY_ROLES[p.role] || "")), deal ? chip(t("交易"), t("进行中"), "b-soon") : ""].join(""),
    lines: [[`📍 ${t("地址")}`, p.address ? esc(p.address) : unset()], [`🛡️ ${t("房屋保险")}`, insHtml], [`🏘️ ${t("HOA / 物业")}`, hoaHtml], [`⚙️ ${t("设备")}`, assetHtml]],
    flag: flags[0] ? (flags.length > 1 ? t("{n} 件待处理", { n: flags.length }) : flags[0]) : "" });
}

/** 车辆的标签行：状态 / 动力（有进行中的买卖再加一个） */
export function vehicleChips(a) {
  const pt = V().POWERTRAINS?.[a.type], st = V().STATUS?.[vehStatus(a)], deal = openVehicleDeal(a.id);
  return [chip(t("状态"), t(st?.name || "")), chip(t("动力"), t(pt?.name || "")), deal ? chip(t("买卖"), t("进行中"), "b-soon") : ""].join("");
}
/** 车辆的 4 行信息：[名, HTML]（车牌 / 里程、牌照到期、车险、下次保养） */
export function vehicleLines(a) {
  const v = a.vehicle || {}, ins = v.insurance || {};
  const miles = a.nowMiles != null ? t("约 {n} {u}", { n: fmt(a.nowMiles), u: distUnit() }) : "";
  const plateHtml = [v.plate ? esc(v.plate) : "", miles ? esc(miles) : ""].filter(Boolean).join(" · ") || unset();
  const insHtml = ins.provider || ins.to ? [ins.provider ? esc(ins.provider) : "", dueText(ins.to)].filter(Boolean).join(" · ") : unset();
  const sb = SERVICE_BADGE[a.service], sbHtml = sb?.label && V().inService(a) && (a.service === "overdue" || a.service === "due") ? ` <span class="ui-badge ${sb.cls}">${esc(t(sb.label))}</span>` : "";   // 逾期 / 该保养了：直接挂在「下次保养」后面
  const next = a.vSoonest ? `${esc(t(a.vSoonest.name))}${a.vSoonest.next ? ` · ${esc(fmtDate(a.vSoonest.next))}` : ""}${sbHtml}` : `<span class="muted">${esc(t("记一次保养后开始算"))}</span>`;
  return [[`🚘 ${t("车牌 / 里程")}`, plateHtml], [`📄 ${t("牌照到期")}`, v.registration_due ? dueText(v.registration_due) : unset()], [`🛡️ ${t("车险")}`, insHtml], [`🛠️ ${t("下次保养")}`, next]];
}
/** 概览页多出来的几行（信息卡上不放）：上次检查结果（有才显示）、保修、车龄；原来散在卡片上方的小标签都收进这里 */
export function vehicleExtraLines(a) {
  const wb = WARRANTY_BADGE[a.warranty], rows = [];
  if (a.followUp) rows.push([`🔎 ${t("检查")}`, `<span class="ui-badge b-out">${esc(t(C().RESULTS[a.followUp.result]))}</span>`]);
  rows.push([`📅 ${t("保修")}`, a.warranty_until ? `${esc(fmtDate(a.warranty_until))}${wb?.label ? ` <span class="ui-badge ${wb.cls}">${esc(t(wb.label))}</span>` : ""}` : unset()]);
  rows.push([`⏳ ${t("车龄")}`, a.ageYears != null ? esc(t("已用 {age}", { age: ageText(a) }) + (num(a.expected_life_years) ? t(" / 约 {n} 年", { n: fmt(a.expected_life_years) }) : "")) : unset()]);
  return rows;
}
/** 车辆概览页的信息行（<dl> 里面的内容）：信息卡的 4 行 + 多出来的几行 */
export const vehicleFactRows = (a) => [...vehicleLines(a), ...vehicleExtraLines(a)].map(([k, v]) => fact(k, v)).join("");

/** 车辆卡：状态 / 动力 + 车牌与里程、牌照到期、车险、下次保养 */
export function vehicleInfoCard(a) {
  const v = a.vehicle || {}, ins = v.insurance || {}, pt = V().POWERTRAINS?.[a.type];
  const sub = [a.manufacture_year, a.brand, a.model].filter(Boolean).join(" ");
  const flags = [];
  if (a.service === "overdue" || a.service === "due") flags.push(a.service === "overdue" ? t("保养已逾期") : t("该保养了"));
  if (dueLevel(v.registration_due)) flags.push(t("牌照快到期"));
  if (dueLevel(ins.to)) flags.push(t("车险快到期"));
  return shell({ kind: "vehicle", icon: pt?.icon || "🚗", name: assetName(a), link: href("asset", a.id), sub, arch: v.archived ? { action: "vehicle-archive", id: a.id, can: canManageHome() } : null,
    chips: vehicleChips(a), lines: vehicleLines(a),
    flag: flags[0] ? (flags.length > 1 ? t("{n} 件待处理", { n: flags.length }) : flags[0]) : "" });
}

/** 信息卡网格。n < 2：手机也显示完整卡（data-mobile="full"）；n = 1：宽屏卡占满一行、信息分两列（data-one）；n ≥ 2：宽屏两列，手机用精简卡 */
export const infoGrid = (cards, n = cards.length) => `<div class="info-grid"${n < 2 ? ' data-mobile="full"' : ""}${n === 1 ? " data-one" : ""}>${cards.join("")}</div>`;
