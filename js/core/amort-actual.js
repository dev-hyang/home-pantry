/* 「实际 + 未来」摊还表：已还的期用真实拆分，额外还本单独一行，往后按当前余额和不变的每期本息重排（没有 recast：月供不变、期数变少）。
 * 纯函数（不碰 DOM / state），输入是 splitBySchedule 的结果。日期 'YYYY-MM-DD'。 */
import * as A from "./amortization.js";

const r2 = A.r2;

/** 已过去的部分：每期一行（paid = 有缴费，assumed = 没记缴费、按计划算），额外还本 / 调整各一行（extra）。balance = 这一行之后的余额 */
function pastRows(res, paidOn) {
  const byK = new Map([...res.rows].map(([id, r]) => [r.k, { id, ...r }]));
  const evAt = new Map();
  for (const { k, x } of res.events || []) { if (!evAt.has(k)) evAt.set(k, []); evAt.get(k).push(x); }
  const ks = [...new Set([...byK.keys(), ...res.trace.keys(), ...evAt.keys()])].sort((a, b) => a - b);
  const out = [];
  // 起点余额：第一行计划的期初余额倒扣掉起点那一期的流水（放款、起点前的额外还本）
  const t0 = res.trace.get(res.k0 + 1);
  let bal = t0 ? r2(t0.before - (evAt.get(res.k0) || []).reduce((s, x) => s + A.balanceEffect(x), 0)) : null;
  // extra = 额外还本（余额变少）；adjust = 放款 / 调高余额
  const extraRow = (k, date, amount, after) => out.push({ kind: amount >= 0 ? "extra" : "adjust", k, date, payment: r2(amount), interest: 0, principal: r2(amount), balance: r2(after) });
  for (const k of ks) {
    const r = byK.get(k), tr = res.trace.get(k);
    if (r) {
      const date = paidOn.get(r.id) || r.due, base = r2(r.principal - r.extra);
      out.push({ kind: "paid", k, date, due: r.due, payment: r2(base + r.interest), interest: r.interest, principal: base, balance: r2(r.balance + r.extra) });
      if (r.extra > 0) extraRow(k, date, r.extra, r.balance);
      bal = r.balance;
    } else if (tr) {
      out.push({ kind: "assumed", k, date: tr.due, due: tr.due, payment: r2(tr.interest + tr.principal), interest: tr.interest, principal: tr.principal, balance: tr.balance });
      bal = tr.balance;
    }
    for (const x of evAt.get(k) || []) {
      const eff = A.balanceEffect(x);
      if (bal == null) continue;   // 起点之前的流水已经算在起点余额里
      const after = Math.max(0, r2(bal + eff));
      extraRow(k, x.txn_date, -eff, after);
      bal = after;
    }
  }
  return out;
}

/** 往后：从 lastK + 1 期起，按当前余额和每期本息排到还清（期限封顶：最多排到第 n 期） */
function futureRows(res, debt) {
  const freq = A.freqOfDebt(debt), n = A.periodsOf(debt.term_months, freq);
  if (!(res.balance > 0)) return [];
  const left = n ? n - res.lastK : null;
  return A.schedule({ principal: res.balance, annualRate: debt.interest_rate, pay: res.pi, periods: left > 0 ? left : null, first: A.addPeriods(res.first, freq, res.lastK), freq })
    .map((r) => ({ kind: "plan", k: res.lastK + r.n, date: r.date, due: r.date, payment: r.payment, interest: r.interest, principal: r.principal, balance: r.balance }));
}

/** 原计划（按原始本金 / 利率 / 期限，从第一期起）：{ n, interest, last }；没有原始本金或期限 null */
export function originalPlan(debt) {
  const freq = A.freqOfDebt(debt), n = A.periodsOf(debt.term_months, freq), first = A.firstDue(debt, freq);
  if (!(debt.original_principal > 0) || !n || !first || debt.interest_rate == null) return null;
  const rows = A.schedule({ principal: debt.original_principal, annualRate: debt.interest_rate, periods: n, first, freq });
  return rows.length ? { n: rows.length, interest: r2(rows.reduce((s, r) => s + r.interest, 0)), last: rows.at(-1).date } : null;
}

/** 实际 + 未来：{ rows, past, future, summary: { periods, interest, last, extra, saved, earlier, orig } }；
 *  res = splitBySchedule 的结果，payments = 缴费（取实际缴费日）。res 为空返回 null */
export function actualSchedule({ debt, res, payments = [] }) {
  if (!res) return null;
  const past = pastRows(res, new Map(payments.map((p) => [p.id, p.paid_on]))), future = futureRows(res, debt);
  const rows = [...past, ...future], periods = rows.filter((r) => r.kind !== "extra" && r.kind !== "adjust").length;
  const interest = r2(rows.reduce((s, r) => s + r.interest, 0)), extra = r2(past.filter((r) => r.kind === "extra" && r.principal > 0).reduce((s, r) => s + r.principal, 0));
  const orig = originalPlan(debt);
  const saved = orig ? r2(orig.interest - interest) : null, earlier = orig ? orig.n - periods : null;
  return { rows, past, future, summary: { periods, interest, last: rows.at(-1)?.date || null, extra, saved, earlier, orig } };
}
