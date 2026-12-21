/* 一次性账单的编号清单（迁移 139 bills_one_time.refs）：纯函数，没有界面，Node 测试也引用。
 *   refs = [{ type, label, value }]：type 是固定几类，label 是账单上印的叫法（各家不一样，可空），value 照抄。
 *   两列老字段仍在用：bill_ref 只放 Statement / Bill / Invoice #（认出是哪一张、查重），claim_ref 放第一个理赔号；其余编号都在 refs。 */
export const REF_TYPES = {
  account: { name: "账户号 Account #", short: "Account #" },
  guarantor: { name: "担保人编号 Guarantor ID", short: "Guarantor ID" },
  claim: { name: "另一个理赔号 Claim #", short: "Claim #" },
  visit: { name: "就诊号 Visit #", short: "Visit #" },
  other: { name: "其他编号", short: "" },
};
export const REF_MAX = 8;
const clean = (v) => (v == null ? "" : String(v).trim());
/** 不收的号码：病历号、会员 / 保单号、社保号、网上付款的验证码（付款查账用不到，或者比较敏感） */
const SENSITIVE = /\bmrn\b|medical record|member|subscriber|policy|\bssn\b|social security|(access|security|web|pay(ment)?|verification)\s*(code|pin)|password/i;

/** 整理清单：去空值、去重（同类同号）、不认识的类型当「其他」、截断长度 */
export function normRefs(list) {
  const seen = new Set(), out = [];
  for (const r of Array.isArray(list) ? list : []) {
    const value = clean(r?.value).slice(0, 60), type = Object.hasOwn(REF_TYPES, r?.type) ? r.type : "other", key = `${type}|${value.toLowerCase()}`;
    if (!value || seen.has(key)) continue;
    seen.add(key); out.push({ type, label: clean(r.label).slice(0, 40), value });
  }
  return out.slice(0, REF_MAX);
}
/** AI 读到的编号：先按叫法去掉敏感的，再去掉和账单号 / 理赔号重复的 */
export function refsFromScan(d) {
  const list = (Array.isArray(d?.refs) ? d.refs : []).filter((r) => !SENSITIVE.test(clean(r?.label)));
  return normRefs(list).filter((r) => !(r.type === "claim" && r.value === clean(d.claim_ref)) && !(r.type === "other" && r.value === clean(d.bill_ref)));
}
/** 显示的叫法：类型的英文短名（和账单上印的对得上）；「其他」用账单上的原文 */
export const refName = (r) => (r.type === "other" ? r.label : REF_TYPES[r.type]?.short) || "";

const norm = (s) => clean(s).toLowerCase().replace(/\s+/g, " ");
const amtOf = (b) => { const v = b.patient_amount ?? b.billed_amount; return v == null || v === "" ? null : Number(v); };
/** 疑似重复：同一机构，且账单号一样；有一边没有账单号时，看日期 + 金额。Account # 每张都一样，不参与判断 */
export function findDupBill(row, bills) {
  return (bills || []).find((x) => {
    if (norm(x.provider) !== norm(row.provider)) return false;
    if (row.bill_ref && x.bill_ref) return norm(x.bill_ref) === norm(row.bill_ref);
    return (x.bill_date || x.service_date || null) === (row.bill_date || row.service_date || null) && amtOf(x) === amtOf(row);
  }) || null;
}
/** 给 AI 的编号说明：两处识别（拍账单、扫描新账单）共用一份，口径才一致 */
export const REF_PROMPT = "bill_ref = the statement / bill / invoice number ONLY, copied exactly as printed; if only an account number is printed, leave bill_ref null and put the account number in refs. claim_ref = the first insurance claim number if shown. "
  + "refs = other reference numbers, each { type, label, value }: type \"account\" (account / patient account number), \"guarantor\" (guarantor ID / number), \"claim\" (any additional claim number), \"visit\" (visit / encounter number), \"other\" (e.g. confirmation, contract or case number); label = the wording printed on the bill; value = copied exactly. Use [] if none. "
  + "NEVER include medical record numbers (MRN), member / subscriber / policy IDs, SSN, or online payment access / security codes in refs. billing_phone = phone number for billing questions. pay_url = website for paying the bill online, exactly as printed.";
