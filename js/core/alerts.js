/* 提醒总线：各模块把自己的提醒翻译成统一形状并注册，首页、网页标题、浏览器通知（以后还有邮件摘要）都从这里取同一份数据。
 * 提醒项：{ source, severity, must, due, daysLeft, title, detail, property_id, assigned_person_id, href, badge?, actions }
 *   severity：0 紧急（逾期）/ 1 今天 / 2 尽快（一周内、待核对、缺货）/ 3 留意（少货、临期、季节任务）
 *   actions：{ type: "link", href, label, cls?, external? } | { type: "button", action, id, label, cls? } | { type: "check", attrs } | { type: "tag", label, cls?, href? }（状态标签，如“已加入采购”）
 * 房产归属：多于一套活跃房产时统一加房产芯片（propertyTag），单套不显示。 */
import { state } from "./state.js";
import { askButton, askPanel } from "./ask.js";
import { esc } from "./util.js";
import { t } from "./i18n.js";
import { moreMenu } from "./more-menu.js";
import { FINANCE_ALERT_SOURCES, financeOk } from "./finance-access.js";
import { snoozeMenuItem, splitSnoozed } from "./alert-snooze.js";

export const SEVERITY_LABEL = ["紧急", "今天", "尽快", "留意"];
export const SEVERITY_CLS = ["b-out", "b-low", "b-soon", "b-ok"];
export const SOURCE_LABEL = { tax: "税务", bill: "账单", deal: "交易", asset: "设备", season: "季节任务", pantry: "储藏", expiry: "临期食材", house: "汽车房屋消耗品", budget: "预算", medical: "医疗账单", card: "信用卡", income: "收入还款", debt: "借贷", finance: "财务", join: "加入申请", security: "登录安全" };
export const SOURCE_ICON = { tax: "🧾", bill: "🧾", deal: "📝", asset: "⚙️", season: "📅", pantry: "🥫", expiry: "🍳", house: "🧰", budget: "💰", medical: "🏥", card: "💳", income: "🤝", debt: "🏦", finance: "📈", join: "👥", security: "🔐" };

const providers = [];
export const registerAlerts = (fn) => { providers.push(fn); };

let snoozed = [];
/** 上一次 collectAlerts 时被「稍后提醒 / 跳过这一次」藏起来的（注意事项页底部列出来，可以恢复） */
export const snoozedAlerts = () => snoozed;
/** 汇总全部提醒：严重度 → 必须项 → 到期早的在前；延后 / 跳过的不在里面（见 alert-snooze.js） */
export function collectAlerts() {
  const out = [];
  for (const p of providers) {
    try { out.push(...(p() || [])); } catch (e) { console.error("[alerts]", e); }
  }
  if (!financeOk()) { const hide = new Set(FINANCE_ALERT_SOURCES); for (let i = out.length - 1; i >= 0; i--) if (hide.has(out[i].source)) out.splice(i, 1); }   // 没有财务权限：预算、收入还款的提醒不出现
  // 带房产的房屋类提醒：链接加上 ?prop=，点进去先切到那套房产
  const withProp = (h, pid) => (h && pid && h.startsWith("#/house") && !h.includes("?") ? `${h}?prop=${pid}` : h);
  for (const it of out) if (it.property_id) { it.href = withProp(it.href, it.property_id); for (const a of it.actions || []) if (a.type === "link") a.href = withProp(a.href, it.property_id); }
  out.sort((a, b) => a.severity - b.severity || (b.must ? 1 : 0) - (a.must ? 1 : 0) || (a.daysLeft ?? 999) - (b.daysLeft ?? 999));
  const [shown, hidden] = splitSnoozed(out); snoozed = hidden;
  return shown;
}

/** 没归档的房产（含已卖出 / 退租）：给名称前缀、历史页面消除歧义用；“在用”的判断见 lifecycle.js */
export const liveProperties = () => state.properties.filter((p) => !p.archived);
export const multiProperty = () => liveProperties().length > 1;
export const propertyName = (id) => state.properties.find((p) => p.id === id)?.name || "";
/** 房产芯片：多套房产时才显示 */
export function propertyTag(id, { always = false } = {}) {
  if (!id || (!always && !multiProperty())) return "";
  const n = propertyName(id);
  return n ? `<span class="space-tag">🏠 ${esc(n)}</span>` : "";
}
/** 文案里的房产前缀，例如 toast：“出租房 1 · 电费” */
export const withProperty = (id, text) => (multiProperty() && propertyName(id) ? `${propertyName(id)} · ${text}` : text);

/** 按来源、严重度计数 */
export function alertCounts(list) {
  const bySeverity = [0, 0, 0, 0], bySource = {};
  for (const it of list) { bySeverity[it.severity]++; bySource[it.source] = (bySource[it.source] || 0) + 1; }
  return { bySeverity, bySource, total: list.length, important: bySeverity[0] + bySeverity[1] + bySeverity[2] };
}


/** 设备 / 车辆的提醒行（2026-11-16）：左边实心圆点（颜色 = 紧急程度，代替勾选框 / 徽章）→ 名称 + 紧跟的状态标签 + 说明 → 右边主操作（处理召回 / 记保养）
 *  + 竖三点菜单（详情、其余操作、「？怎么做」）。字段：cls 状态色（b-out / b-soon / b-ok）、nameHtml、badge {label, cls}、detail、primary（HTML）、menu（moreMenu 的项）、ask */
export function dotRow({ cls = "b-soon", nameHtml, badge = null, detail = "", primary = null, menu = [], ask = null, extraCls = "", tagHtml = "" }) {
  // 操作（主操作排第一）：不超过 2 个 → 直接露出按钮；超过 2 个 → 全部收进竖三点菜单（第一项加粗 = 默认要做的），手机上一行不挤
  const acts = [primary, ...menu, ask && { label: t("怎么做 · 问咩咩"), action: "ask-toggle", data: { ask: ask.id } }].filter(Boolean);
  const panel = ask ? askPanel(ask) : "";
  const btn = (x, i) => (x.href ? `<a class="ui-btn" data-size="sm" data-tone="${i ? "ghost" : ""}" href="${esc(x.href)}">${esc(x.label)}</a>`
    : `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-action="${esc(x.action)}"${Object.entries(x.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("")}>${esc(x.label)}</button>`);
  const ctl = acts.length > 2 || acts.some((x) => x.menuOnly) ? moreMenu(acts.map((x, i) => (i ? x : { ...x, first: true })), { vertical: true }) : [primary, ...menu].filter(Boolean).map(btn).join("") + (ask ? askButton(ask) : "");
  return `<li class="alert-row dot-row ${extraCls}"><span class="row-dot ${cls}" aria-hidden="true"></span>
    <div class="grow">${tagHtml}<div class="dr-title">${nameHtml}${badge ? `<span class="ui-badge ${badge.cls}">${esc(badge.label)}</span>` : ""}</div>${detail ? `<small>${esc(detail)}</small>` : ""}</div>
    <div class="alert-acts">${ctl}</div>${panel}</li>`;
}

/** 通用一行：复选框类提醒用勾选框代替徽章 */
export function alertRow(it) {
  if (it.dotRow) {
    const a0 = (it.actions || [])[0];
    return dotRow({ cls: it.badge?.cls || SEVERITY_CLS[it.severity], tagHtml: `${propertyTag(it.property_id)}${it.must ? `<span class="ui-badge b-out" style="margin-right:4px">${t("必须")}</span>` : ""}`,
      nameHtml: it.href ? `<a class="link-name" href="${esc(it.href)}">${esc(it.title)}</a>` : `<span class="name">${esc(it.title)}</span>`, badge: it.badge, detail: it.detail,
      primary: a0 ? { href: a0.href, label: a0.label } : null, menu: [...(it.menu || []), { ...snoozeMenuItem(it), menuOnly: true }], ask: it.ask });
  }
  const check = (it.actions || []).find((a) => a.type === "check");
  const lead = check
    ? `<input type="checkbox" ${Object.entries(check.attrs || {}).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}>`
    : `<span class="ui-badge ${it.badge?.cls || SEVERITY_CLS[it.severity]}">${esc(it.badge?.label || t(SEVERITY_LABEL[it.severity]))}</span>`;
  const title = it.href ? `<a class="link-name" href="${esc(it.href)}">${esc(it.title)}</a>` : `<span class="name">${esc(it.title)}</span>`;
  // 操作按钮：一行只露一个主操作（标了 primary 的，否则第一个实心按钮，再否则第一个），其余收进「⋯」菜单，手机上不再挤成一排
  const list = (it.actions || []).filter((a) => a.type !== "check");
  const pi = Math.max(0, list.findIndex((a) => a.primary) >= 0 ? list.findIndex((a) => a.primary) : list.findIndex((a) => a.type === "tag" || a.tone !== "ghost"));
  const one = (a, menu) => a.type === "link"
    ? `<a class="${menu ? "act-item" : `ui-btn`}" data-size="sm" data-tone="${menu ? "" : a.tone || ""}" href="${esc(a.href)}" ${a.external ? 'target="_blank" rel="noopener noreferrer"' : ""}>${esc(a.label)}</a>`
    : a.type === "tag" ? (a.href ? `<a class="${menu ? "act-item" : `ui-badge ${a.cls || "b-ok"} act-tag`}" href="${esc(a.href)}">✓ ${esc(a.label)}</a>` : `<span class="${menu ? "act-item" : `ui-badge ${a.cls || "b-ok"} act-tag`}">✓ ${esc(a.label)}</span>`)
    : `<button type="button" class="${menu ? "act-item" : `ui-btn`}" data-size="sm" data-tone="${menu ? "" : a.tone || ""}" data-action="${esc(a.action)}" data-id="${esc(a.id || "")}">${esc(a.label)}</button>`;
  const rest = list.filter((_, k) => k !== pi), sz = snoozeMenuItem(it);
  // 「稍后提醒…」一直收在 ⋮ 里（不占主按钮）；只有勾选框的提醒（季节任务、交易事项）也有一个 ⋮
  const szBtn = `<button type="button" class="act-item" data-action="${sz.action}"${Object.entries(sz.data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("")}>${esc(sz.label)}</button>`;
  const acts = `<div class="alert-acts">${list.length ? one(list[pi], false) : ""}<details class="act-more"><summary class="ui-btn" data-size="sm" data-tone="ghost" aria-label="${esc(t("更多操作"))}" title="${esc(t("更多操作"))}"><span class="dots3" aria-hidden="true"></span></summary><div class="act-menu">${rest.map((a) => one(a, true)).join("")}${szBtn}</div></details></div>`;
  return `<li class="alert-row sev-${it.severity}">${lead}<div class="grow">${propertyTag(it.property_id)}${it.must ? `<span class="ui-badge b-out" style="margin-right:4px">${t("必须")}</span>` : ""}${title}<small>${esc(it.detail || "")}</small></div>${acts}${it.ask ? askButton(it.ask) : ""}${it.ask ? askPanel(it.ask) : ""}</li>`;
}

/** 模块页顶上的「要处理」（2026-11）：这个模块在提醒总线里的事，放在看板数字下面、明细上面，进来第一眼就看到。
 *  sources = 来源（SOURCE_LABEL 的键）；filter = 再筛一次（例如只看当前房产）；max = 最多列几条（多的给「看全部」，去 #/alerts）。
 *  没有要处理的事就什么都不画（不占位置）。和首页「待办 · 按模块」、#/alerts 是同一份提醒，数字一致 */
export function attentionPanel(sources, { title = t("要处理"), sub = "", filter = null, max = 5, more = "#/alerts" } = {}) {
  let list = collectAlerts().filter((x) => sources.includes(x.source));
  if (filter) list = list.filter(filter);
  if (!list.length) return "";
  const hot = list.filter((x) => x.severity <= 2).length, id = `attn-${sources.join("-")}`;
  return `<section class="section attn-sec${hot ? " is-hot" : ""}" aria-labelledby="${id}">
    <div class="section-head"><h2 id="${id}">${esc(title)}<span class="ui-badge attn-count ${hot ? "b-out" : ""}">${list.length}</span></h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div>
    <div class="panel"><ul class="restock-list alert-list">${list.slice(0, max).map(alertRow).join("")}</ul>
      ${list.length > max ? `<div class="ui-acts" style="justify-content:center"><a class="ui-btn" data-size="sm" data-tone="ghost" href="${esc(more)}">${esc(t("看全部 {n} 条", { n: list.length }))}</a></div>` : ""}</div></section>`;
}
