/* 一次性账单 · 分期计划的计算（纯函数，测试在 tests/ot-plan.test.mjs）。
 * 计划存在账单的 pay_plan 列（迁移 138）：{ made_on, paid_before, items: [{ due, amt }] }
 *   paid_before = 订计划时已经付了多少：那之前的付款不算进任何一期；之后的付款按先后填满第 1、2、3… 期。 */
const r2 = (x) => Math.round(x * 100) / 100;

/** 从某天起每隔 months 个月的同一天（月底对齐：1/31 → 2/28） */
export function addMonths(iso, months) {
  const [y, m, d] = iso.split("-").map(Number), t = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}

/** 排一个计划：总额分成 count 期，每期 per（不填 = 平均）；最后一期补齐差额（可能比别的期少） */
export function makePlan(total, count, firstDue, per = null, everyMonths = 1) {
  total = r2(total); count = Math.max(1, Math.floor(count));
  const each = per > 0 ? r2(per) : r2(Math.ceil((total / count) * 100) / 100);
  const items = [];
  let left = total;
  for (let i = 0; i < count && left > 0.005; i++) {
    const amt = i === count - 1 ? r2(left) : Math.min(each, r2(left));
    items.push({ due: addMonths(firstDue, i * everyMonths), amt }); left = r2(left - amt);
  }
  return items;
}

/** 计划进度：每期 paid / partial / due；next = 第一期还没付清的（n 从 1 起，left = 这期还差多少） */
export function planStatus(plan, paidTotal) {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  if (!items.length) return null;
  let pool = r2(Math.max(0, paidTotal - (Number(plan.paid_before) || 0)));
  const rows = items.map((x, i) => {
    const amt = r2(Number(x.amt) || 0), got = r2(Math.min(pool, amt)); pool = r2(pool - got);
    return { n: i + 1, due: x.due, amt, got, left: r2(amt - got), state: got >= amt - 0.005 ? "paid" : got > 0 ? "partial" : "due" };
  });
  const next = rows.find((r) => r.state !== "paid") || null;
  return { rows, next, done: rows.filter((r) => r.state === "paid").length, count: rows.length, total: r2(rows.reduce((s, r) => s + r.amt, 0)) };
}
