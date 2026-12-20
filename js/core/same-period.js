/* 上月同期（纯函数，Node 测试也引用）：首页「钱 · 本月」拿本月 1 号到今天，和上月 1 号到「上月的今天」比。 */
const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
/** 上月同期的结束日（不含）：今天 19 号 → 上月 20 号；上月没那么多天（今天 30 号、上月只有 28 天）→ 本月 1 号（= 上月整月） */
export function samePeriodEnd(today = new Date()) {
  const y = today.getFullYear(), m = today.getMonth(), d = today.getDate(), prevDays = new Date(y, m, 0).getDate();
  if (d >= prevDays) return `${ym(new Date(y, m, 1))}-01`;
  return `${ym(new Date(y, m - 1, 1))}-${String(d + 1).padStart(2, "0")}`;
}
