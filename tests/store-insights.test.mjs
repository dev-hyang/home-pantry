import test from "node:test";
import assert from "node:assert/strict";
import { cheaperAt, cheapestCount, periodStart, storeRanks } from "../js/pantry/store-insights-lib.js";

const row = (store, day, amount, extra = {}) => ({ store, purchased_at: `${day}T15:00:00`, amount, quantity: 1, currency: "USD", name: "x", unit: "", ...extra });

test("时间段的开始日", () => {
  const d = new Date(2026, 11, 19);
  assert.equal(periodStart("month", d), "2026-12-01");
  assert.equal(periodStart("quarter", d), "2026-10-01");
  assert.equal(periodStart("year", d), "2026-01-01");
  assert.equal(periodStart("quarter", new Date(2026, 1, 3)), "2026-01-01");
});

test("去了几趟：同一家、同一天算一趟；店名大小写不同算同一家；退款扣掉；别的币种不算", () => {
  const R = storeRanks([row("Costco", "2026-12-01", 50), row("cost-co ", "2026-12-01", 20), row("COSTCO", "2026-12-08", 30), row("Costco", "2026-12-09", -10, { quantity: -1 }),
    row("Jewel", "2026-12-02", 15), row("Jewel", "2026-12-02", 5, { currency: "CNY" }), row("", "2026-12-03", 99)], { cur: "USD" });
  assert.deepEqual(R.map((s) => [s.name, s.trips, s.spend]), [["Costco", 2, 90], ["Jewel", 1, 15]]);
});

test("哪家便宜：同一样东西、同一个单位在两家买过，比平均单价", () => {
  const eggs = (store, amount, quantity) => row(store, "2026-12-01", amount, { name: "鸡蛋", unit: "个", quantity });
  const L = cheaperAt([eggs("Costco", 6, 24), eggs("Costco", 6, 24), eggs("Jewel", 4, 12), eggs("Aldi", 3.3, 12), row("Jewel", "2026-12-01", 3, { name: "只在一家" })]);
  assert.equal(L.length, 1);
  assert.equal(L[0].best.name, "Costco"); assert.equal(L[0].next.name, "Aldi"); assert.equal(L[0].pct, 9);   // 0.25 比 0.275 便宜 9%
  assert.deepEqual(cheapestCount(L), { costco: 1 });
});

test("店名：页面传 canon 时按它合并", () => {
  const canon = (v) => (/^costco/i.test(v.replace(/\W/g, "")) ? { key: "shop:1", name: "Costco" } : { key: v, name: v });
  const R = storeRanks([row("COSTCO WHSE MELROSE", "2026-12-01", 50), row("Costco", "2026-12-02", 20)], { canon });
  assert.deepEqual(R.map((s) => [s.name, s.trips]), [["Costco", 2]]);
});
