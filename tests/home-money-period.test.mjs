import test from "node:test";
import assert from "node:assert/strict";
import { samePeriodEnd } from "../js/core/same-period.js";

test("上月同期的结束日（不含）", () => {
  assert.equal(samePeriodEnd(new Date(2026, 11, 19)), "2026-11-20");   // 12 月 19 日 → 上月 1–19 日
  assert.equal(samePeriodEnd(new Date(2026, 2, 30)), "2026-03-01");    // 3 月 30 日，2 月只有 28 天 → 整个 2 月
  assert.equal(samePeriodEnd(new Date(2026, 0, 5)), "2025-12-06");     // 跨年
  assert.equal(samePeriodEnd(new Date(2026, 0, 31)), "2026-01-01");    // 1 月 31 日，12 月也是 31 天 → 整个 12 月
});
