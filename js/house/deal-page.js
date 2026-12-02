import { numAttrs } from "../core/ui-num.js";
import { moreMenu } from "../core/more-menu.js";
import { viewSwitch } from "../core/view-switch.js";
/* 交易页：任务行、编辑表单、交易详情、新建 / 编辑交易的表单、交割面板。 */
import { dealLanding } from "./deal-home.js";
import { closingDesc, closingPage } from "./deal-closing.js";
import "./deal-closing-actions.js";
import "./deal-search.js";
import { isCash } from "./deal-fin.js";
import { lastRead } from "../core/closing-ai.js";
import { cancelPage, completeInfo, completePage, dealFab, eventPage, financingField, financingSwitch, infoAiPage, infoPage, taskPage } from "./deal-task-pages.js";
import { D, END_LAG, V, addTaskCard, currentProp, dateLabels, dealHref, dealTasks, editBtn, isEditing, isVehDeal, newTaskPanel, kindHref, openDeal, openDeals, openVehicleDeal, propertyLive, subjectDeals, skipBtn, statusText, taskCard, taskEditForm, taskRow, wizardLabel } from "./deal-tasks.js";
import { addDays } from "../bills/logic.js";
import { debtHref } from "../bills/debt-logic.js";
import { analyze, briefHtml, freezeBaseline, lanesHtml, needsFreeze } from "./deal-progress.js";
import { assetName, isVehicle } from "./assets.js";
import { clearFiltersBtn } from "../core/clear-filters.js";
import { esc, fmtDate, money, num, todayISO } from "../core/util.js";
import { houseBar } from "./property-form.js";
import { href } from "../core/router.js";
import { pageLimit, pageMoreBtn } from "../core/pager.js";
import { priceInput, priceOrNull, pricesOk } from "../core/finance-access.js";
import { state } from "../core/state.js";
import { t } from "../core/i18n.js";
import { debts as allDebts } from "../bills/debt-logic-common.js";
import { lpAttr } from "../core/long-press.js";
import { Store } from "../core/store.js";
import { bulkBar, bulkCheck, bulkMenuItem, bulkOn, bulkRegister } from "../core/bulk-select.js";

/* ── 交易页：主体是当前房产，或 ?asset=<id> 指定的车辆 ── */
const DEAL_VIEWS = [["list", "☰", "清单"], ["plan", "📋", "计划"], ["actual", "✅", "实际"], ["compare", "⚖️", "对比"]];
const DEAL_FILTERS = [["all", "全部"], ["undone", "未完成"], ["overdue", "逾期"], ["must", "必须项（未完成）"], ["done", "已完成"], ["skipped", "已跳过"]];
const DEAL_ACT_FILTERS = [["all", "全部"], ["events", "进展记录"], ["tasks", "勾选完成的事项"]];
const DEAL_SORTS = [["desc", "由近及远"], ["asc", "由远及近"]];
/** 完成情况筛选 + 搜索；stage = true 时再按阶段筛（时间线用；单个阶段页本来就只有一个阶段） */
const taskText = (x) => `${t(x.name)} ${x.note ? t(x.note) : ""} ${x.userNote || ""} ${x.rec?.note || ""}`.toLowerCase();
const filterDealRows = (rows, { stage = false } = {}) => rows.filter((x) => ({ all: true, undone: !x.done && !x.skipped, overdue: !x.done && !x.skipped && x.overdue, must: !x.done && !x.skipped && x.priority === "must", done: !!x.done, skipped: !!x.skipped }[state.dealFilter || "all"] ?? true)
  && (!stage || (state.dealStage || "all") === "all" || x.stage === state.dealStage) && (!state.dealQ?.trim() || taskText(x).includes(state.dealQ.trim().toLowerCase())));
const dealFiltered = (view) => !!state.dealQ?.trim() || (view === "actual" ? (state.dealActFilter || "all") !== "all" : (state.dealFilter || "all") !== "all" || (state.dealStage || "all") !== "all");
/** 筛选条：和别的明细页同一种「搜索框 + 下拉」（手机上收成「搜索框 + 筛选」按钮，js/core 的 compact-filters 自动处理）。
 *  view = list（单个阶段页，只有完成情况）/ plan / actual / compare */
function dealToolbar(view, deal = null) {
  const sel = (key, id, label, firstLabel, list, v) => `<select ${id ? `id="${id}"` : ""} data-deal-sel="${key}" data-nosearch aria-label="${esc(t(label))}">${list.map(([k, l]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(t(k === "all" ? firstLabel : l))}</option>`).join("")}</select>`;
  const stages = deal ? Object.entries(D().stagesOf(deal.kind)).map(([k, n]) => [k, n]) : [];
  const parts = view === "actual" ? [sel("act", "dealActSel", "显示", "全部记录", DEAL_ACT_FILTERS, state.dealActFilter || "all")]
    : [sel("filter", "dealStatusSel", "完成情况", "全部状态", DEAL_FILTERS, state.dealFilter || "all"), ...(view !== "list" && stages.length ? [sel("stage", "dealStageSel", "阶段", "全部阶段", [["all", ""], ...stages], state.dealStage || "all")] : [])];
  if (view !== "list") parts.push(sel("sort", "dealSort", "排序", "", DEAL_SORTS, state.dealSort === "asc" ? "asc" : "desc"));
  return `<div class="toolbar deal-toolbar" role="group" aria-label="${esc(t("筛选和排序"))}"><input type="search" id="dealSearch" value="${esc(state.dealQ || "")}" placeholder="${esc(t("搜索事项 / 进展记录"))}" aria-label="${esc(t("搜索"))}" autocomplete="off">${parts.join("")}${clearFiltersBtn("deal", dealFiltered(view))}</div>`;
}
const dealFilterBar = () => dealToolbar("list");
/** 完成这笔交易的入口：卖房 / 退租走退出向导，其余走完成页（⋯ 菜单和清单全部做完后的提示共用） */
const finishStep = (deal) => { const wizard = !deal.asset_id && ["sell", "move_out"].includes(deal.kind); return { label: wizard ? wizardLabel(deal) : completeInfo(deal).label, href: dealHref(deal, wizard ? "closeout" : "complete") }; };
/** 总进度卡片右上角 ⋯：已取消 = 恢复 / 删除；进行中 = 完成交易 / 取消这笔交易；已完成 = 取消这笔交易（取消后才能删除）；都有「回到交易首页」 */
function dealMenu(deal, veh, p) {
  const home = { label: t("回到交易首页"), href: kindHref(deal.kind, veh?.id) };
  const openSame = (veh ? openVehicleDeal(veh.id) : openDeals(p.id)).some((x) => x.kind === deal.kind);
  const data = { deal: deal.id };
  if (deal.outcome === "cancelled") return moreMenu([!openSame ? { label: t("恢复这笔交易"), action: "deal-restore", data, first: true } : null, { label: t("删除"), action: "deal-delete", data, danger: true }, home]);
  if (deal.outcome) return moreMenu([{ label: t("取消这笔交易"), action: "deal-cancel-closed", data, danger: true, first: true }, home]);
  return moreMenu([{ ...finishStep(deal), first: true }, { label: t("取消这笔交易"), href: dealHref(deal, "cancel"), danger: true }, home]);
}

export function viewDeal() {
  const q = state.route?.q;
  const assetId = q?.get("asset") || null;
  const veh = assetId ? state.assetsEnriched.find((a) => a.id === assetId && isVehicle(a)) || null : null;
  if (assetId && !veh) return `<section class="section"><div class="panel empty"><strong>${t("找不到这辆车")}</strong><p><a class="ui-btn" data-tone="primary" href="${href("house")}">${t("回到房屋")}</a></p></div></section>`;
  const p = veh ? null : currentProp();
  if (!veh && !p) return `<section class="section"><div class="panel empty"><strong>${t("还没有房产")}</strong></div></section>`;
  const mine = (d) => (veh ? d.asset_id === veh.id : d.property_id === p.id);
  // 路由：没有 deal= / sec= 也没有 kind= → 交易首页；kind= → 这一类的子页；deal=<id>（进行中或历史）→ 交易详情（?sec= 是详情下的子页）
  // 老链接（只有 sec=、没有 deal=）按这个主体进行中的那笔处理
  const barNow = veh ? "" : houseBar(), headNow = veh ? vehicleCard(veh) : propertyCard(p);
  const byId = q?.get("deal") ? state.deals.find((d) => d.id === q.get("deal") && mine(d)) || null : null;
  const open = veh ? openVehicleDeal(veh.id) : openDeal(p.id);
  if (!byId && !q?.get("sec")) {
    return dealLanding({ p, veh, bar: barNow, headCard: headNow });   // 旧链接的 ?kind=… 也回交易首页
  }
  const deal = byId || open;
  if (!deal) return dealLanding({ p, veh, bar: barNow, headCard: headNow });
  const viewed = deal.outcome ? deal : null;
  const closed = !!deal.outcome;
  // 子页链接：车辆交易带 asset=；一律带 deal=（详情是 ?deal=<id> 这一层）
  const link = (sec) => dealHref(deal, sec);
  const bar = barNow;
  const headCard = headNow;
  const tasks = dealTasks(deal), an = analyze(deal, tasks);
  if (needsFreeze(deal, tasks)) freezeBaseline(deal, tasks);   // 填了合同日：把模板日期冻结成「计划」基线（只补没有的，后台写，不挡渲染）
  const groups = Object.entries(D().stagesOf(deal.kind)).map(([k, n]) => ({ k, n, rows: tasks.filter((x) => x.stage === k) })).filter((g) => g.rows.length);
  const skippedAll = tasks.filter((x) => x.skipped).length, undone = tasks.filter((x) => !x.done && !x.skipped), mustLeft = undone.filter((x) => x.priority === "must").length;
  const K = D().KINDS;
  const wizard = !veh && ["sell", "move_out"].includes(deal.kind), s0 = q?.get("sec") || "";
  const sec = ((closed && ["closeout", "complete", "cancel"].includes(s0)) || (s0 === "closeout" && !wizard) || (s0 === "complete" && wizard) ? "" : s0);   // 历史交易没有完成 / 取消页；卖房 / 退租是 closeout（退出向导），买入 / 车辆是 complete
  // ── 子页：交易信息 / 某个阶段的清单 / 交割（面包屑由 menu.js 统一画：‹ 房产 / 交易 / 子页名）──
  if (sec === "closing" && wizard && deal.kind === "sell") return closingPage(deal);   // 成交结算单（Closing statement）明细：卖出交易、有财务权限
  if (sec === "info-ai") return infoAiPage(deal);   // 用文件自动填：核对页
  if (sec === "info") return q?.get("edit") ? `<section class="section">${dealForm(deal, dealHref(deal, "info"))}</section>` : infoPage(deal);   // 详情页（只读 + 编辑按钮）/ 编辑表单页
  if (sec.startsWith("task:") || sec === "task-new") return taskPage(deal, sec, q);
  if (sec === "event-new" || sec.startsWith("event:")) return eventPage(deal, sec, q, an);   // 记一笔进展 / 修改进展记录（独立页面）
  if (sec === "complete") return completePage(deal);
  if (sec === "cancel") return cancelPage(deal);   // 事项详情 / 编辑 / 添加自定义事项（独立页面）
  if (sec.startsWith("stage:")) {
    const sk = sec.slice(6), ST = D().stagesOf(deal.kind), g = groups.find((x) => x.k === sk) || (ST[sk] ? { k: sk, n: ST[sk], rows: [] } : null);   // 空阶段（如删光自定义事项后）也画出来，方便再添加
    if (!g) return `<section class="section"><div class="panel empty"><strong>${t("没有这个阶段")}</strong></div></section>`;
    const done = g.rows.filter((x) => x.done).length, skippedN = g.rows.filter((x) => x.skipped).length;
    return `<section class="section">
      <p class="muted" style="margin:-6px 0 12px;font-size:13px">${t("{kind}流程", { kind: t(K[deal.kind]) })} · ${t("已完成 {a} / {b}", { a: done, b: g.rows.length - skippedN })}${skippedN ? ` · ⊘ ${t("跳过 {n}", { n: skippedN })}` : ""}</p>
      ${g.rows.length ? dealFilterBar() : ""}
      <div class="panel mlist task-cards">${filterDealRows(g.rows).length ? filterDealRows(g.rows).sort((a, b) => (a.due || "9").localeCompare(b.due || "9")).map((x) => taskCard(x)).join("") : `<div class="empty"><strong>${t("没有符合条件的事项")}</strong></div>`}${addTaskCard(deal, g.k)}</div>
      <p class="disclaimer">${veh ? t("清单按伊利诺伊州常见流程整理，产权、税费和期限以车管所（SOS）和车行 / 租赁公司为准；其他州请按本地流程增删。点事项进详情，可以调整应完成日期、记录实际完成日期。") : t("清单按伊利诺伊州（芝加哥）常见流程整理，日期和税费以合同、律师和产权公司为准；其他州请按本地流程增删。点事项进详情，可以调整应完成日期、记录实际完成日期。")}</p>
    </section>${dealFab(deal, "stage", { stage: g.k })}`;
  }
  if (sec === "closeout") return `<section class="section">${closeoutPanel(p, deal)}</section>`;   // 退出向导（卖出 / 退租）：独立页面，底部「取消 / 确认」
  // ── 枢纽页：总进度 + 一行一个入口，各带完成度 ──
  const total = tasks.length - skippedAll, doneN = total - undone.length, pct = total ? Math.round((doneN / total) * 100) : 0;
  const INFO_FIELDS = (veh ? ["contract_on", "closing_on", "price", "earnest_money", "lender", "agent"] : ["contract_on", "closing_on", "review_deadline", "financing_deadline", "price", "earnest_money", "attorney", "lender", "agent", "title_company", "inspector"])
    .filter((k) => pricesOk() || !["price", "earnest_money"].includes(k));   // 没财务权限：完成度不数看不到的价格
  const infoN = INFO_FIELDS.filter((k) => deal[k] != null && deal[k] !== "").length;
  const nextDue = undone.filter((x) => x.due).sort((a, b) => a.due.localeCompare(b.due))[0];
  // url 为 null 时画成按钮（attrs 里带 data-action）
  const row = (url, icon, title, desc, prog, badge = "", attrs = "") => `<${url ? `a href="${url}"` : `button type="button" ${attrs}`} class="ui-row mrow">
      <span class="mi" aria-hidden="true">${icon}</span>
      <span class="mt"><b>${title}</b><small>${desc}</small>${prog != null ? `<span class="mprog"><i style="width:${prog}%"></i></span>` : ""}</span>
      ${badge}<span class="ui-chev" aria-hidden="true">›</span></${url ? "a" : "button"}>`;
  const stageRows = groups.map((g) => {
    const live = g.rows.filter((x) => !x.skipped), s = g.rows.length - live.length, n = live.length, d = live.filter((x) => x.done).length;
    const late = live.filter((x) => !x.done && x.overdue).length, must = live.filter((x) => !x.done && x.priority === "must").length, allDone = n > 0 && d === n;
    const next = live.filter((x) => !x.done && x.due).sort((a, b) => a.due.localeCompare(b.due))[0];
    const desc = n === 0 ? t("这一阶段的事项都已跳过") : allDone ? t("全部完成") : [next ? t("下一项 {date}：{name}", { date: fmtDate(next.due), name: t(next.name) }) : null, must ? t("{n} 项必须", { n: must }) : null].filter(Boolean).join(" · ") || t("还有 {n} 项", { n: n - d });
    // 科目后面的统计：2/2 ✔ 表示做完，⊘ 1 表示跳过了 1 项；逾期另有红色徽章
    const badge = `<span class="mbadges">` + (late ? `<span class="badge b-out mcount">${t("逾期 {n}", { n: late })}</span>` : "")
      + (n ? `<span class="badge mcount ${allDone ? "b-ok" : ""}" ${allDone ? "" : 'style="background:var(--surface-2)"'}>${d}/${n}${allDone ? " ✔" : ""}</span>` : "")
      + (s ? `<span class="badge mcount skipb" title="${esc(t("已跳过 {n} 项（不适用）", { n: s }))}">⊘ ${s}</span>` : "") + `</span>`;
    return row(link(`stage:${g.k}`), allDone ? "✅" : n === 0 ? "⊘" : "☐", t(g.n), esc(desc), n ? Math.round((d / n) * 100) : 100, badge);
  }).join("");
  const infoRow = row(link("info"), "📝", t("交易信息"), veh ? (infoN ? t("日期、价格、贷款行 / 租赁公司、对方联系方式") : t("先填{a}和{b}，清单日期按它们推算", { a: t(dateLabels(deal)[0]), b: t(dateLabels(deal)[1]) })) : infoN ? t("合同日、交割日、价格、律师、贷款行、经纪人等") : t("先填合同日和交割日，清单截止日按它们推算"), Math.round((infoN / INFO_FIELDS.length) * 100), `<span class="badge mcount" style="background:var(--surface-2)">${infoN}/${INFO_FIELDS.length}</span>`);
  const addRow = addTaskCard(deal, "special");
  // 买入 / 买车填了贷款行：交割那一步提供「创建贷款」（预填贷款方、成交价 − 定金、房产 / 车辆 id）；已经有挂在这处资产上的贷款就不再提示
  const subjectId = veh ? veh.id : p?.id, hasLoan = state.debtsOk && allDebts().some((x) => (veh ? x.asset_id === subjectId : x.property_id === subjectId) && x.direction === "payable");
  const loanRead = lastRead(deal.id)?.data;   // 刚用文件自动填读到的贷款条款（内存里，刷新就没了）
  const loanRow = ["buy", "veh_buy"].includes(deal.kind) && deal.outcome !== "cancelled" && !isCash(deal) && deal.lender && pricesOk() && state.debtsOk && !hasLoan
    ? row(debtHref(null, `new=1&cat=${veh ? "auto_loan" : "mortgage"}&lender=${encodeURIComponent(deal.lender)}${loanRead?.loan_amount > 0 ? `&principal=${loanRead.loan_amount}` : deal.price != null ? `&principal=${Math.max(0, num(deal.price) - num(deal.earnest_money))}` : ""}${loanRead?.interest_rate != null ? `&rate=${loanRead.interest_rate}` : ""}${loanRead?.term_months ? `&term=${loanRead.term_months}` : ""}${loanRead?.monthly_payment ? `&pay=${Math.round((loanRead.monthly_payment + (loanRead.monthly_escrow || 0)) * 100) / 100}` : ""}&${veh ? "asset" : "prop"}=${encodeURIComponent(subjectId)}${deal.closing_on ? `&start=${deal.closing_on}` : ""}&name=${encodeURIComponent(`${veh ? t("车贷") : t("房贷")} · ${deal.lender}`.slice(0, 60))}`),
        "🏦", t("创建贷款"), loanRead?.loan_amount > 0 ? t("贷款方 {l}；金额、利率、期限按你刚识别的文件预填，请再核对", { l: deal.lender }) : t("贷款方 {l}；本金先按成交价 − 定金估，按贷款文件改", { l: deal.lender }), null) : "";
  const view = ["list", "plan", "actual", "compare"].includes(sec) ? sec : null;   // 子页：清单 / 计划 / 实际 / 对比（原来是主页里的视图切换）
  const laneH = { isEditing, editBtn, skipBtn, editForm: (x) => taskEditForm(x.deal, x), sort: state.dealSort === "asc" ? "asc" : "desc", filter: state.dealFilter || "all", stage: state.dealStage || "all", act: state.dealActFilter || "all", q: (state.dealQ || "").trim().toLowerCase() };
  const disclaimer = `<p class="disclaimer">${t("截止日按{a}和{b}推算，可点 ✎ 调整；必须项逾期会在首页置顶", { a: t(dateLabels(deal)[0]), b: t(dateLabels(deal)[1]) })}${deal.baseline?._at ? ` ${t("「计划」是填了合同日后冻结的模板日期，改期只影响「预计」，不会改掉原计划。")}` : ""}</p>`;
  if (view === "list") {   // 清单页：交易信息 + 各阶段 + 添加自定义事项 + 完成 / 创建贷款
    return `${bar}${headCard}<section class="section"><div class="panel mlist">${infoRow}${stageRows}${loanRow}${addRow}</div>${disclaimer}</section>${dealFab(deal, "list")}`;
  }
  if (view) {   // 计划 / 实际 / 对比：时间线（布局和以前一样）
    return `${bar}${headCard}<section class="section">
      ${view !== "plan" ? briefHtml(deal, an, laneH) : ""}
      ${dealToolbar(view, deal)}${lanesHtml(deal, an, filterDealRows(an.rows, { stage: true }), view, laneH)}
      ${disclaimer}</section>${dealFab(deal, "view", { from: view })}`;
  }
  // ── 交易主页：总结卡片（只是统计）+ 清单 / 计划 / 实际 / 对比 四张行卡片（带描述）+ 这一类的历史 ──
  const evN = (state.dealEvents || []).filter((e) => e.deal_id === deal.id).length;
  const viewRows = [
    row(link("list"), "☰", t("清单"), esc([t("{n} 个阶段", { n: groups.length }), t("已完成 {a} / {b}", { a: doneN, b: total }), nextDue ? t("最近截止 {date}", { date: fmtDate(nextDue.due) }) : null].filter(Boolean).join(" · ")), pct),
    row(link("plan"), "📋", t("计划"), esc(t("按{a}和{b}推算的时间线，可调整日期", { a: t(dateLabels(deal)[0]), b: t(dateLabels(deal)[1]) })), null),
    row(link("actual"), "✅", t("实际"), esc([t("{n} 项已完成", { n: doneN }), t("{n} 条进展记录", { n: evN })].join(" · ")), null),
    row(link("compare"), "⚖️", t("对比"), esc(t("计划和实际对照：哪些提前、哪些拖后")), null),
  ].join("");
  const closingRow = wizard && deal.kind === "sell" && pricesOk() ? row(link("closing"), "🧾", t("Closing statement"), esc(closingDesc(deal)), null) : "";
  return `${bar}${headCard}
    <section class="section">
      <div class="section-head"><h2>${closed ? (deal.outcome === "cancelled" ? t("{kind}已取消", { kind: t(K[deal.kind]) }) : t("{kind}已完成", { kind: t(K[deal.kind]) })) : t("{kind}进行中", { kind: t(K[deal.kind]) })}</h2><p>${deal.closing_on ? `${t(dateLabels(deal)[1])} ${fmtDate(deal.closing_on)}` : t("还没填{d}", { d: t(dateLabels(deal)[1]) })}</p></div>
      ${closed ? `<p class="muted" style="margin:-6px 0 10px;font-size:13px">${t("这是历史交易。清单、时间线和交易信息仍可查看和修改，供日后参考。")} <a href="${kindHref(deal.kind, veh?.id)}">${t("回到交易首页")}</a></p>` : ""}
      <div class="panel deal-progress">
        <div class="kv kv-head"><div><b>${t("总进度 {p}%", { p: pct })}</b><div class="muted">${t("已完成 {a} / {b}", { a: doneN, b: total })}${skippedAll ? ` · ⊘ ${t("跳过 {n}", { n: skippedAll })}` : ""}${mustLeft ? ` · ${t("必须项还剩 {n}", { n: mustLeft })}` : ""}${nextDue ? ` · ${t("最近截止 {date}", { date: fmtDate(nextDue.due) })}` : ""}</div></div><div class="head-acts">${dealMenu(deal, veh, p)}</div></div>
        <div class="life-bar big"><i style="width:${pct}%"></i></div>
        ${!closed && total && !undone.length ? `<div class="deal-ready"><span>${t("清单都做完了。交易要点「完成」才会正式结束、更新房产 / 车辆状态。")}</span><a class="ui-btn" data-tone="primary" href="${finishStep(deal).href}">${esc(finishStep(deal).label)}</a></div>` : ""}
        ${financingSwitch(deal)}
      </div>
    </section>
    <section class="section"><div class="panel mlist">${viewRows}${closingRow}</div></section>${dealFab(deal, "hub")}`;
}
/** 交易页顶部：房产状态卡 */
function propertyCard(p) {
  const B = window.BILLS;
  const live = propertyLive(p);
  return `<section class="section"><div class="house-card">
      <span class="house-ico" aria-hidden="true">🏠</span>
      <div class="grow"><h2>${esc(p.name)}<span class="badge ${live ? "b-ok" : ""}" style="${live ? "" : "background:var(--surface-2)"}">${statusText(p)}</span></h2>
        <p class="muted">${[t(B.PROPERTY_KINDS[p.kind] || ""), t(B.PROPERTY_ROLES[p.role] || ""), p.acquired_on ? t("{d} 买入", { d: fmtDate(p.acquired_on) }) : null, priceOrNull(p.purchase_price) ? money(num(p.purchase_price)) : null,
          p.sold_on ? t("{d} 卖出", { d: fmtDate(p.sold_on) }) : null, priceOrNull(p.sale_price) ? money(num(p.sale_price)) : null].filter(Boolean).map(esc).join(" · ")}</p></div>
    </div></section>`;
}
/** 交易页顶部：车辆状态卡（面包屑由 menu.js 画：车辆 / 车名 / 交易） */
function vehicleCard(a) {
  const v = a.vehicle || {}, st = V().STATUS[V().statusOf(a)], pt = V().POWERTRAINS[a.type];
  const meta = [[a.manufacture_year, a.brand, a.model].filter(Boolean).join(" "), t(pt?.name || ""), v.plate ? `🪪 ${v.plate}` : null,
    a.installed_on ? t("{d} 购入", { d: fmtDate(a.installed_on) }) : null, priceOrNull(a.purchase_price) ? money(num(a.purchase_price)) : null,
    v.disposed_on ? `${V().statusOf(a) === "returned" ? t("{d} 归还", { d: fmtDate(v.disposed_on) }) : t("{d} 卖出", { d: fmtDate(v.disposed_on) })}` : null, priceOrNull(v.sale_price) ? money(num(v.sale_price)) : null].filter(Boolean);
  return `<section class="section"><div class="house-card">
      <span class="house-ico" aria-hidden="true">${pt?.icon || "🚗"}</span>
      <div class="grow"><h2><a class="asset-name" href="${href("asset", a.id)}">${esc(assetName(a))}</a><span class="badge ${st.cls}" style="${st.cls ? "" : "background:var(--surface-2)"}">${t(st.name)}</span></h2>
        <p class="muted">${meta.map(esc).join(" · ")}</p></div>
    </div></section>`;
}
function dealForm(d, cancelHref) {
  const v = (k) => esc(d[k] ?? "");
  if (isVehDeal(d)) {   // 车辆：日期两个、价格、定金、贷款行 / 租赁公司、对方联系方式、备注
    const [c, z] = dateLabels(d);
    return `<form id="dealForm" class="panel" novalidate>
    <input type="hidden" name="deal_id" value="${esc(d.id)}">
    <div class="form-grid">
      ${financingField(d)}
      ${d.kind === "veh_return" ? "" : `<label>${t(c)}<input name="contract_on" type="date" value="${v("contract_on")}"><small>${t("准备阶段的事项按它推算")}</small></label>`}
      <label>${t(z)}<input name="closing_on" type="date" value="${v("closing_on")}"><small>${d.kind === "veh_return" ? t("预检、归还、最终账单都按它推算") : t("保险、上牌、拆车牌、已售通知按它推算")}</small></label>
      ${priceInput(`<label>${d.kind === "veh_return" ? t("买断价（可选）") : t("成交价")}<input name="price" ${numAttrs("money")} value="${v("price")}"></label>`, "price", d.price)}
      ${priceInput(`<label>${d.kind === "veh_return" ? t("处置费 / 预估超里程费") : t("定金")}<input name="earnest_money" ${numAttrs("money")} value="${v("earnest_money")}"></label>`, "earnest_money", d.earnest_money)}
      ${isCash(d) ? "" : `<label>${d.kind === "veh_return" ? t("租赁公司") : t("贷款行 / 租赁公司")}<input name="lender" maxlength="120" value="${v("lender")}"><small>${d.kind === "veh_buy" ? t("填了，完成时车会标为“贷款中”") : ""}</small></label>`}
      <label>${d.kind === "veh_buy" ? t("车行 / 卖家") : d.kind === "veh_sell" ? t("买家 / 车行") : t("经销商 / 归还地点")}<input name="agent" maxlength="120" placeholder="${t("姓名 · 电话 / 邮箱")}" value="${v("agent")}"></label>
      <label class="span-2">${t("备注")}<input name="notes" maxlength="1000" value="${v("notes")}"></label>
    </div>
    <div class="ui-acts sticky-actions" style="margin-top:10px"><a class="ui-btn" data-tone="ghost" href="${esc(cancelHref)}">${t("取消")}</a><button class="ui-btn" data-tone="primary" type="submit">${t("保存")}</button>
      <span class="dirty-note" hidden>● ${t("有未保存的修改")}</span></div>
  </form>`;
  }
  return `<form id="dealForm" class="panel" novalidate>
    <input type="hidden" name="deal_id" value="${esc(d.id)}">
    <div class="form-grid">
      ${financingField(d)}
      <label>${t("合同日")}<input name="contract_on" type="date" value="${v("contract_on")}"><small>${t("签约日期；律师审查、定金等按它推算")}</small></label>
      <label>${t("交割日")}<input name="closing_on" type="date" value="${v("closing_on")}"><small>${t("停服务、保险、交割后事项按它推算")}</small></label>
      <label>${t("律师审查截止")}<input name="review_deadline" type="date" value="${v("review_deadline")}"></label>
      ${isCash(d) ? "" : `<label>${t("贷款条款截止")}<input name="financing_deadline" type="date" value="${v("financing_deadline")}"></label>`}
      ${priceInput(`<label>${t(d.kind === "sell" ? "合同成交价" : "成交价")}<input name="price" ${numAttrs("money")} value="${v("price")}"></label>`, "price", d.price)}
      ${priceInput(`<label>${t("定金")}<input name="earnest_money" ${numAttrs("money")} value="${v("earnest_money")}"></label>`, "earnest_money", d.earnest_money)}
      <label>${t("律师")}<input name="attorney" maxlength="120" placeholder="${t("姓名 · 电话 / 邮箱")}" value="${v("attorney")}"></label>
      ${isCash(d) ? "" : `<label>${t("贷款行 / 贷款经纪")}<input name="lender" maxlength="120" value="${v("lender")}"></label>`}
      <label>${t("经纪人")}<input name="agent" maxlength="120" value="${v("agent")}"></label>
      <label>${t("产权公司")}<input name="title_company" maxlength="120" value="${v("title_company")}"></label>
      <label>${t("验房师")}<input name="inspector" maxlength="120" value="${v("inspector")}"></label>
      <label class="span-2">${t("备注")}<input name="notes" maxlength="1000" value="${v("notes")}"></label>
    </div>
    <div class="ui-acts sticky-actions" style="margin-top:10px"><a class="ui-btn" data-tone="ghost" href="${esc(cancelHref)}">${t("取消")}</a><button class="ui-btn" data-tone="primary" type="submit">${t("保存")}</button>
      <span class="dirty-note" hidden>● ${t("有未保存的修改")}</span></div>
  </form>`;
}
/** 历史交易：每条可点开（?deal=<id>）查看、修改当时的清单、时间线和交易信息；current = 正在看的那条 */
/** 退出向导（卖出 / 退租）：交割日、成交价、每条账单的结束日期 */
function closeoutPanel(p, deal) {
  const closing = deal.closing_on || todayISO();
  const bills = state.bills.filter((b) => b.property_id === p.id && b.active);
  return `<form id="closeoutForm" class="panel" novalidate>
    <input type="hidden" name="deal_id" value="${esc(deal.id)}">
    <div class="form-grid">
      <label>${deal.kind === "move_out" ? t("退租日") : t("交割日")}<input name="closing_on" type="date" required value="${esc(closing)}"></label>
      ${deal.kind === "sell" ? priceInput(`<label>${t("合同成交价")}<input name="sale_price" ${numAttrs("money")} value="${esc(deal.price ?? "")}"></label>`, "sale_price", deal.price) : ""}
    </div>
    ${deal.kind === "sell" ? `<p class="hint">${t("填合同上的成交价（closing statement 里的 Sale Price of Property），不是扣完费用后的 Due to Seller。")}</p>` : ""}
    <h3 style="font-size:15px;margin:14px 0 6px">${t("这套房产的账单（{n} 条）", { n: bills.length })}</h3>
    <p class="muted" style="font-size:13px;margin:0 0 8px">${t("结束日期之后不再提醒；水电气网默认多留 2–6 周等最后一期账单。自动扣款的请在清单里按“取消自动扣款”任务逐条去取消。")}</p>
    ${bills.length ? `<ul class="bill-list">${bills.map((b) => `<li class="ui-row bill-row" data-variant="record">
        <div class="grow"><b>${esc(t(b.name))}</b>${b.autopay ? ` <span class="badge b-soon">${t("自动扣款")}</span>` : ""}<small>${esc(b.payee || "")}</small></div>
        <label>${t("结束于")}<input name="end_${b.id}" type="date" value="${esc(addDays(closing, END_LAG[b.category] ?? 0))}"></label></li>`).join("")}</ul>` : `<p class="muted">${t("没有挂在这套房产的账单。")}</p>`}
    <label class="check-inline" style="margin-top:10px"><input type="checkbox" name="archive" checked><span>${t("归档房产（从切换条隐藏，资料和记录保留只读）")}</span></label>
    <p class="muted" style="font-size:12px">${t("不会删除任何数据。以后在设置里可以恢复，或在归档后彻底删除。")}</p>
    <div class="ui-acts sticky-actions" style="margin-top:10px"><a class="ui-btn" data-tone="ghost" href="${dealHref(deal)}">${t("取消")}</a><button class="ui-btn" data-tone="primary" type="submit">${deal.kind === "move_out" ? t("确认退租") : t("确认已卖出")}</button></div>
  </form>`;
}
