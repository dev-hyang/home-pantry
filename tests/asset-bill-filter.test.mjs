import test from "node:test";
import assert from "node:assert/strict";
import { filterCards } from "../js/bills/asset-bill-cards.js";

const cards = [
  { kind: "recurring", b: { name: "网络", provider: "Xfinity", active: true } },
  { kind: "recurring", b: { name: "旧健身房", provider: "Gym Co", active: false } },
  { kind: "recurring", b: { name: "HOA", provider: "Sunrise", ended: "2026-01-01" } },
  { kind: "onetime", b: { name: "Endeavor Health", status: "paid" } },
  { kind: "onetime", b: { name: "HealthLab", status: "due" } },
];
const names = (f) => filterCards(cards, f).map((x) => x.b.name);

test("默认只看进行中：已停用 / 已结束 / 已付清的不出现", () => {
  assert.deepEqual(names({ q: "", st: "active" }), ["网络", "HealthLab"]);
});
test("已结束：停用、结束、已付清", () => {
  assert.deepEqual(names({ q: "", st: "inactive" }), ["旧健身房", "HOA", "Endeavor Health"]);
});
test("全部 + 搜索：名称或服务商，不分大小写", () => {
  assert.equal(names({ q: "", st: "all" }).length, 5);
  assert.deepEqual(names({ q: "xfinity", st: "all" }), ["网络"]);
  assert.deepEqual(names({ q: "health", st: "active" }), ["HealthLab"]);
});
