/* 一次性账单的调整记录（迁移 137 bills_one_time_events）：纯计算，没有界面，Node 测试也引用。
 * 调整 = 让「还欠多少」变少、但不是你付出去的钱（不进花费）：保险后来付了 / 医院核销·减免 / 谈价折扣 / 经济援助。
 * 应付 = 账单上的自付金额（填了就用；没填 = 总额 − 保险已付 − 冲减）− 全部调整记录；省了多少 = 调整合计。
 * 沟通记录（kind = contact）没有金额，不影响余额。 */

/** 调整的种类：名字、图标；discount 是「一次付清 / 谈价」的折扣 */
export const ADJ_KINDS = {
  insurance: { name: "保险后来付了", icon: "🛡️" },
  writeoff: { name: "医院核销 / 减免", icon: "🧾" },
  discount: { name: "谈价折扣", icon: "🏷️" },
  assistance: { name: "经济援助", icon: "🤝" },
};
export const isAdjust = (e) => !!ADJ_KINDS[e?.kind];
const r2 = (v) => Math.round(v * 100) / 100;
const n = (v) => (v == null || v === "" ? 0 : Number(v) || 0);

/** 这张账单的调整合计 */
export const adjustedOf = (events) => r2((events || []).filter(isAdjust).reduce((s, e) => s + n(e.amount), 0));

/** base = 账单上的应付（null = 还不知道）；返回 { owed, adjusted }：owed 扣掉调整，不小于 0 */
export function applyAdjust(base, events) {
  const adjusted = adjustedOf(events);
  return { adjusted, owed: base == null ? null : Math.max(0, r2(base - adjusted)) };
}

/** 一次付清有折扣：余额 balance、实际付了 pay → 折扣金额和百分比（pay 不小于余额时没有折扣） */
export function settleDiscount(balance, pay) {
  const b = r2(n(balance)), p = r2(n(pay));
  if (!(b > 0) || !(p > 0) || p >= b) return { discount: 0, pct: 0 };
  const discount = r2(b - p);
  return { discount, pct: Math.round((discount / b) * 100) };
}

/** 全家「省了多少」：bills = 丰富过的一次性账单（带 evts）；按调整日期算 year 年，和全部年份合计。
 *  byKind 按 ADJ_KINDS 的顺序，只含有金额的；n = 有调整的账单张数。只算同一币种（cur），其他币种另计条数 */
export function savedSummary(bills, year, cur) {
  const y = { total: 0, n: 0, byKind: {} }, all = { total: 0, n: 0 }; let other = 0;
  for (const b of bills || []) {
    const adj = (b.evts || []).filter(isAdjust); if (!adj.length) continue;
    if (cur && b.currency && b.currency !== cur) { other++; continue; }
    let inYear = false;
    for (const e of adj) {
      const a = Number(e.amount) || 0; all.total += a;
      if (String(e.on_date || "").startsWith(`${year}-`)) { y.total += a; y.byKind[e.kind] = (y.byKind[e.kind] || 0) + a; inYear = true; }
    }
    all.n++; if (inYear) y.n++;
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  const byKind = Object.keys(ADJ_KINDS).filter((k) => y.byKind[k] > 0).map((k) => ({ kind: k, amount: r2(y.byKind[k]) }));
  return { year: { total: r2(y.total), n: y.n, byKind }, all: { total: r2(all.total), n: all.n }, other };
}
