/* 一次性账单：同一机构的新账单从以前的账单带出电话、付款网址、担保人编号（纯函数，Node 测试也引用）。
 *   担保人编号只在「同一机构 + 同一担保人」时带；Account # 有的机构每次就诊换一个，只给提示，不自动填。 */
import { normRefs } from "./bill-refs-lib.js";

const clean = (v) => (v == null ? "" : String(v).trim());
const norm = (s) => clean(s).toLowerCase().replace(/\s+/g, " ");
const dayOf = (b) => String(b.bill_date || b.service_date || b.created_at || "").slice(0, 10);
const same = (a, b, key) => (a[`${key}_id`] && b[`${key}_id`] ? a[`${key}_id`] === b[`${key}_id`] : !!norm(a[key]) && norm(a[key]) === norm(b[key]));
const refOf = (b, type) => normRefs(b.refs).find((r) => r.type === type) || null;

/** 网址：没写 http 的（账单上常印 pay.example.com/bill）补上 https://；不像网址的返回 "" */
export function cleanUrl(v) {
  const s = clean(v); if (!s || s.length > 290 || /\s/.test(s)) return "";
  const u = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  return /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]\S*)?$/i.test(u) ? u : "";
}
/** 从同一机构以前的账单里找能带出的内容（各取最近一张有的）；row 要有 provider，担保人用 id 或名字对 */
export function carryFrom(bills, row) {
  const prior = (bills || []).filter((b) => b.id !== row.id && norm(row.provider) && norm(b.provider) === norm(row.provider)).sort((a, b) => dayOf(b).localeCompare(dayOf(a)));
  const first = (fn) => { for (const b of prior) { const v = fn(b); if (v) return v; } return null; };
  return {
    billing_phone: first((b) => b.billing_phone), pay_url: first((b) => b.pay_url),
    guarantor: first((b) => (same(b, row, "guarantor") ? refOf(b, "guarantor") : null)),
    account: first((b) => refOf(b, "account")),
    payer: first((b) => ((b.guarantor || b.guarantor_id) && same(b, row, "patient") ? { guarantor: b.guarantor || null, guarantor_id: b.guarantor_id || null } : null)),
  };
}
/** 向导 / 扫描直接建账单时用：只补空着的。没填担保人时，用同一机构同一患者上次的担保人 */
export function carryRow(row, bills) {
  const c0 = carryFrom(bills, row), out = { ...row };
  if (!out.guarantor && !out.guarantor_id && c0.payer) Object.assign(out, c0.payer);
  const c = carryFrom(bills, out), refs = normRefs(out.refs);
  out.billing_phone = out.billing_phone || c.billing_phone; out.pay_url = out.pay_url || c.pay_url;
  if (c.guarantor && !refs.some((r) => r.type === "guarantor")) refs.push(c.guarantor);
  out.refs = refs.length ? normRefs(refs) : null;
  return out;
}
