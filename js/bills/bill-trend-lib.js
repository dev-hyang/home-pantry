/* 账单详情 · 缴费趋势的数据（纯函数，Node 测试也引用）。
 * 月付账单：按「这一期的到期月」汇总近 N 个月（提前缴的 11 月账单算 11 月；没填到期日的按缴费日期）（没缴的月是空柱，一眼看出漏缴）；开头还没有记录的月份不画。
 * 其他频率（季付、半年、年付…）：按每一笔画，最近 N 笔。跳过的、没填金额的不算。
 * 统计：合计、平均（月付 = 有缴费的月份的平均；其他 = 每笔平均）、最高、最近一次比之前的平均高 / 低多少。 */
const r2 = (v) => Math.round(v * 100) / 100;

/** 近 n 个月的 YYYY-MM（含本月），从早到晚 */
export function lastMonths(today, n) {
  const [y, m] = today.slice(0, 7).split("-").map(Number), out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.UTC(y, m - 1 - i, 1)); out.push(d.toISOString().slice(0, 7)); }
  return out;
}

/** 一笔缴费算在哪个月：这一期的到期日，没有就用缴费日期 */
export const monthOf = (p) => (p.due_on || p.paid_on).slice(0, 7);

function monthlyPoints(rows, today, n, total) {
  const end = rows.reduce((m, p) => (monthOf(p) > m ? monthOf(p) : m), today.slice(0, 7));   // 提前缴了下个月的账单：窗口延到那个月
  const keys = lastMonths(`${end}-01`, n), sum = new Map(keys.map((k) => [k, 0]));
  for (const p of rows) { const k = monthOf(p); if (sum.has(k)) sum.set(k, r2(sum.get(k) + total(p))); }
  const first = keys.findIndex((k) => sum.get(k) > 0);
  return first < 0 ? [] : keys.slice(first).map((k) => ({ key: k, value: sum.get(k) }));
}

/** pays = 这条账单的缴费；total(p) = 一笔实际花了多少（pay-total.js 的 payTotal）。不够画（少于 2 个有金额的点）返回 null */
export function trendData(pays, { monthly, today, total, n = 12 }) {
  const rows = (pays || []).filter((p) => p.status !== "skipped" && p.amount != null && p.paid_on).sort((a, b) => a.paid_on.localeCompare(b.paid_on));
  const points = monthly ? monthlyPoints(rows, today, n, total) : rows.slice(-n).map((p) => ({ key: p.paid_on, value: total(p) }));
  const hit = points.filter((x) => x.value > 0);
  if (hit.length < 2) return null;
  const sum = r2(hit.reduce((a, x) => a + x.value, 0)), avg = r2(sum / hit.length);
  const max = hit.reduce((a, x) => (x.value > a.value ? x : a), hit[0]);
  const last = hit[hit.length - 1], prev = hit.slice(0, -1), prevAvg = prev.reduce((a, x) => a + x.value, 0) / prev.length;
  const change = prevAvg > 0 ? Math.round(((last.value - prevAvg) / prevAvg) * 100) : null;
  return { points, monthly: !!monthly, sum, avg, max, last, change, count: hit.length };
}
