/* 事件型账单（医疗账单；kind 预留宠物 / 法律税务 / 项目）：数据、算账、提醒、并入花费统计。界面在 medical-views.js。
 *
 * 一张账单 = 一次就诊 / 一次事件：总额 − 保险已付 − 冲减 = 自付金额（也可以直接填自付金额），分多次付款，余额和状态在这里算。
 * 付款（medical_payments）是花费的唯一来源：不另写 purchases——那会让私密账单的金额、医院在全家的花费明细里露出来；
 * 数据库的花费流水（spend_feed / spend_rollup，迁移 054 / 055）把“当前这个人有权限看到的付款”当成虚拟花费并进去，统计、预算、钻取、导出都照常。 */
import { state } from "../core/state.js";
import { daysUntil, num, todayISO } from "../core/util.js";
import { t } from "../core/i18n.js";
import { href } from "../core/router.js";
import { registerAlerts } from "../core/alerts.js";
import { Store } from "../core/store.js";
import { applyAdjust } from "./ot-adjust-lib.js";
import { planStatus } from "./ot-plan-lib.js";

/* 事件型账单的种类：同一套数据（账单 + 分次付款 + 余额），换标签和小类。
 * insurance = 有没有“保险已付 / 保险公司 / 理赔号”这几项；visibility = 新建时默认谁能看（医疗、法律默认私密）；
 * 统计归类见 js/core/taxonomy.js（三级分类）：medical → 医疗健康，pet（category = pet_care）→ 宠物，legal → 政务手续，project → 装修改善（默认资本性），
 * travel → 生活消费 · 旅行（付款的花费分类按小类取 travel_<小类>：机票、住宿…；名称写成「【行程名】提供方」，分类 → 旅行「按行程看」里按行程汇总）。
 * travel 需要数据库迁移 031（放宽 medical_bills.kind 的检查约束）。 */
export const KINDS = {
  medical: { name: "医疗", icon: "🏥", provider: "医院 / 化验所", who: "患者 Patient", guarantor: true, insurance: true, visibility: "private", billed: "账单总额", owed: "自付金额 Patient responsibility", subs: [["hospital", "医院", "🏥"], ["clinic", "门诊 / 诊所", "🩺"], ["lab", "化验", "🧪"], ["imaging", "影像", "🩻"], ["pharmacy", "药房", "💊"], ["dental", "牙科", "🦷"], ["vision", "视力", "👓"], ["therapy", "治疗 / 康复", "🧠"], ["ambulance", "救护车", "🚑"], ["other", "其他", "📄"]] },
  pet: { name: "宠物", icon: "🐾", provider: "兽医院 / 宠物店", who: "宠物", guarantor: false, insurance: true, visibility: "family", billed: "账单总额", owed: "自付金额", subs: [["vet", "兽医", "🩺"], ["emergency", "急诊", "🚨"], ["grooming", "美容", "✂️"], ["boarding", "寄养", "🏠"], ["training", "训练", "🎓"], ["supplies", "用品 / 药品", "🛒"], ["other", "其他", "📄"]] },
  legal: { name: "法律 / 税务", icon: "⚖️", provider: "律所 / 会计师事务所", who: "事项 / 当事人", guarantor: false, insurance: false, visibility: "private", billed: "账单总额", owed: "本次应付", subs: [["attorney", "律师", "⚖️"], ["cpa", "会计 / 报税", "🧮"], ["notary", "公证 / 认证", "🖋️"], ["filing", "申请 / 备案费", "📑"], ["other", "其他", "📄"]] },
  project: { name: "装修 / 项目", icon: "🔨", provider: "承包商 / 供应商", who: "项目名称", guarantor: false, insurance: false, visibility: "family", billed: "合同 / 报价总额", owed: "应付金额（本期或总计）", subs: [["contractor", "承包商", "👷"], ["materials", "材料", "🧱"], ["permit", "许可 / 检验", "📋"], ["design", "设计", "📐"], ["other", "其他", "📄"]] },
  travel: { name: "旅行", icon: "🧳", provider: "航空公司 / 酒店 / 旅行社 / 邮轮公司", who: "行程名称（例如 东京 2026）", guarantor: false, insurance: false, visibility: "family", billed: "预订总额", owed: "应付金额（本期或总计）", subs: [["flight", "机票", "✈️"], ["ship", "船票 / 邮轮", "🚢"], ["ground", "长途车票（火车 / 大巴）", "🚆"], ["lodging", "住宿", "🏨"], ["rental", "租车", "🚗"], ["tour", "旅行团 / 套餐", "🗺️"], ["other", "其他", "🧭"]] },
};
export const kindOf = (b) => KINDS[b?.kind] || KINDS.medical;
export const subName = (b) => (kindOf(b).subs.find(([k]) => k === b?.subkind) || [])[1] || "";
export const subIcon = (b) => (kindOf(b).subs.find(([k]) => k === b?.subkind) || [])[2] || kindOf(b).icon;
export const PLAN_TYPES = { ppo: "PPO", hmo: "HMO", epo: "EPO", pos: "POS", hdhp: "HDHP", gov: "Medicare / Medicaid", other: "其他" };   // 保险计划类型（每张账单自己填，bills_one_time.plan_type）
export const STATUS = { awaiting_insurance: "等保险理赔", open: "待付", disputed: "争议中", collections: "催收中", written_off: "已冲销", partial: "部分已付", paid: "已结清", waived: "不用付了" };
export const STATUS_CLS = { awaiting_insurance: "b-soon", open: "b-low", disputed: "b-out", collections: "b-out", written_off: "", partial: "b-soon", paid: "b-ok", waived: "b-ok" };
/** 一次性账单详情页 / 新建页：#/otbill/<id|new>（2026-11 路由整理，不再挂在「一次性账单」目录页下面） */
export const detailHref = (id) => `${href("otbill", id || "new")}`;

const r2 = (v) => Math.round(v * 100) / 100;

/* ── 名册：患者、担保人存 patient_id / guarantor_id，显示名取名册里的（改名后所有账单跟着变）；没有 id 的旧账单仍显示当时填的文字 ── */
export const personName = (id, fallback) => (id ? state.people.find((p) => p.id === id)?.name : null) || fallback || "";
export const PEOPLE_KINDS = { adult: "大人", child: "孩子", pet: "宠物" };
/** 这种账单的“患者”从名册里选哪几类人：医疗 = 大人 + 孩子，宠物 = 宠物；法律 / 项目是事项名称，仍然手填 */
export const peopleFor = (kind) => (kind === "medical" ? ["adult", "child"] : kind === "pet" ? ["pet"] : null);
const nkey = (n) => String(n || "").trim().replace(/\s+/g, " ").toLowerCase();
/** 新增前查重：完全一样（忽略大小写 / 空格）= exact；一个是另一个的开头（Alice / Alice Y）= similar，让用户确认是不是同一个人 */
export function findPerson(name) {
  const k = nkey(name); if (!k) return { exact: null, similar: [] };
  const exact = state.people.find((p) => nkey(p.name) === k) || null;
  const similar = exact ? [] : state.people.filter((p) => { const o = nkey(p.name); return o !== k && (o.startsWith(`${k} `) || k.startsWith(`${o} `) || (k.length >= 2 && o.startsWith(k)) || (o.length >= 2 && k.startsWith(o))); });
  return { exact, similar };
}
/** 应付（自付金额）：填了就用；没填 = 总额 − 保险已付 − 冲减；两个都没有 = 还不知道（null） */
export function owedOf(b) {
  if (b.patient_amount != null && b.patient_amount !== "") return num(b.patient_amount);
  if (b.billed_amount != null && b.billed_amount !== "") return Math.max(0, r2(num(b.billed_amount) - num(b.insurance_paid) - num(b.adjustment)));
  return null;
}

/** 丰富账单：已付、应付（扣掉调整记录）、余额、状态（已结清 / 部分已付 / 不用付了由付款和调整算出，其余是手动状态）、距到期天数、等保险天数；
 *  events = 调整 / 沟通记录（迁移 137），saved = 调整合计（省了多少），base = 账单上原来的应付 */
export function enrichMedical(bills, payments, events = []) {
  const today = todayISO();
  return bills.map((b) => {
    const pays = payments.filter((p) => p.bill_id === b.id).sort((x, y) => String(y.paid_on).localeCompare(String(x.paid_on)));
    const evts = events.filter((e) => e.bill_id === b.id).sort((x, y) => String(y.on_date).localeCompare(String(x.on_date)) || String(y.created_at).localeCompare(String(x.created_at)));
    const base = owedOf(b), { owed, adjusted } = applyAdjust(base, evts);
    const paid = r2(pays.reduce((s, p) => s + num(p.amount), 0));
    const balance = owed == null ? null : Math.max(0, r2(owed - paid));
    const manual = ["disputed", "collections", "written_off"].includes(b.status);
    let status = b.status;
    if (!manual && adjusted > 0 && owed === 0 && paid <= 0.005) status = "waived";   // 调整把应付减到 0、一分没付：不用付了
    else if (!manual && owed != null && owed > 0 && balance <= 0.005) status = "paid";
    else if (!manual && paid > 0 && balance > 0.005) status = "partial";
    else if (!manual && owed === 0 && b.status !== "awaiting_insurance") status = "paid";
    const open = !["paid", "written_off", "waived"].includes(status) && (balance == null || balance > 0.005);
    const plan = open ? planStatus(b.pay_plan, paid) : null, nextDue = plan?.next?.due || b.due_on || null;   // 分期：提醒 / 天数看下一期，账单上的到期日不动
    const daysLeft = nextDue && open ? daysUntil(nextDue) : null;
    const refDate = b.bill_date || b.service_date;
    const waitDays = b.status === "awaiting_insurance" && refDate ? -daysUntil(refDate) : null;
    return { ...b, patient_text: b.patient, patient: personName(b.patient_id, b.patient), guarantor: personName(b.guarantor_id, b.guarantor), pays, evts, base, saved: adjusted, paid, owed, balance, status, open, plan, nextDue, daysLeft, waitDays, overdue: daysLeft != null && daysLeft < 0 && today > nextDue };
  });
}

/** 医疗付款变了：花费的统计、明细、联想等全部标过期（付款作为虚拟花费在数据库的花费流水里） */
export function mergeMedical() {
  window.dispatchEvent(new Event("spend-rows-changed"));   // 花费明细是服务器分页（stats/views.js 的 spendList）：花费或医疗付款变了，统计 + 第一页重读
}

/** 提醒：逾期 / 一周内到期 / 一个月内到期；等保险理赔超过 45 天（该问问了） */
export function medicalAlertItems() {
  if (!state.billsEnabled) return [];
  const out = [];
  const today = todayISO();
  for (const b of state.medEnriched) {
    for (const e of b.evts || []) {   // 沟通记录的跟进日到了还没跟进（付清了的账单也提醒：可能在等退款）
      if (e.kind !== "contact" || !e.follow_up_on || e.follow_done || e.follow_up_on > today) continue;
      const late = daysUntil(e.follow_up_on), link = `${detailHref(b.id)}?adj=${encodeURIComponent(e.id)}`;
      out.push({ source: "medical", key: `medical-follow|${e.id}|${e.follow_up_on}`, severity: 2, must: false, due: e.follow_up_on, daysLeft: late, title: `📞 ${t("该跟进账单了：{who}", { who: b.provider })}`,
        detail: [e.contact, e.notes].filter(Boolean).join(" · ") || t("上次沟通 {d}", { d: e.on_date }), href: link, badge: { label: late < 0 ? t("过了 {d} 天", { d: -late }) : t("今天"), cls: late < 0 ? "b-out" : "b-soon" },
        actions: [{ type: "button", action: "med-follow-done", id: e.id, label: t("已跟进") }, { type: "link", href: link, label: t("看记录"), tone: "ghost" }] });
    }
    if (!b.open) continue;
    const link = detailHref(b.id), who = [b.patient, b.provider].filter(Boolean).join(" · ");
    const mk = (severity, title, detail, label, cls) => out.push({ source: "medical", key: `medical|${b.id}|${b.nextDue || ""}|${severity}`, severity, must: severity <= 1, due: b.nextDue, daysLeft: b.daysLeft, title: `${kindOf(b).icon} ${title}`, detail, href: link,
      badge: { label, cls }, actions: [{ type: "link", href: link, label: t("看账单"), tone: "ghost" }] });
    if (b.plan?.next && b.daysLeft != null && b.daysLeft <= 7) {   // 分期：说第几期、这期还差多少
      const p = b.plan.next, d = { n: p.n, c: b.plan.count, a: Units.money(p.left, b.currency) };
      if (b.daysLeft < 0) mk(0, t("分期第 {n}/{c} 期已逾期：{who}", { ...d, who }), t("逾期 {d} 天，这期还差 {a}", { ...d, d: -b.daysLeft }), t("逾期"), "b-out");
      else mk(2, t("分期第 {n}/{c} 期快到期：{who}", { ...d, who }), t("{d} 天后到期，这期 {a}", { ...d, d: b.daysLeft }), t("{d} 天", { d: b.daysLeft }), "b-soon");
    } else if (!b.plan?.next && b.balance != null && b.balance > 0 && b.daysLeft != null) {
      if (b.daysLeft < 0) mk(0, t("{k}账单已逾期：{who}", { k: t(kindOf(b).name), who }), t("逾期 {d} 天，余额 {a}", { d: -b.daysLeft, a: Units.money(b.balance, b.currency) }), t("逾期"), "b-out");
      else if (b.daysLeft <= 7) mk(2, t("{k}账单快到期：{who}", { k: t(kindOf(b).name), who }), t("{d} 天后到期，余额 {a}", { d: b.daysLeft, a: Units.money(b.balance, b.currency) }), t("{d} 天", { d: b.daysLeft }), "b-soon");
      else if (b.daysLeft <= 30) mk(3, t("{k}账单一个月内到期：{who}", { k: t(kindOf(b).name), who }), t("{d} 天后到期，余额 {a}", { d: b.daysLeft, a: Units.money(b.balance, b.currency) }), t("{d} 天", { d: b.daysLeft }), "b-ok");
    }
    if (b.waitDays != null && b.waitDays > 45) mk(3, t("{k}账单等保险理赔 {d} 天了：{who}", { k: t(kindOf(b).name), d: b.waitDays, who }), t("问一下保险公司理赔进度，再核对自付金额"), t("等理赔"), "b-soon");
  }
  return out;
}
registerAlerts(medicalAlertItems);
