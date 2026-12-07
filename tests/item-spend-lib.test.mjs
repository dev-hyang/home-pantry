// 物品详情「关联花费」的汇总：node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
const { matchTerms, spendSummary, splitCandidates, unitPrice } = await import("../js/pantry/item-spend-lib.js");

test("单价：金额和数量都 > 0 才算", () => {
  assert.equal(unitPrice({ amount: 12, quantity: 4 }), 3);
  assert.equal(unitPrice({ amount: 10, quantity: 3 }), 3.33);
  assert.equal(unitPrice({ amount: 12, quantity: null }), null);
  assert.equal(unitPrice({ amount: -5, quantity: 1 }), null);
  assert.equal(unitPrice({ amount: 5, quantity: 0 }), null);
});

test("汇总：次数、净花费（退款扣掉）、件数、平均单价", () => {
  const [s] = spendSummary([
    { amount: 10, quantity: 2, currency: "USD" },
    { amount: 20, quantity: 2, currency: "USD" },
    { amount: -5, quantity: 1, currency: "USD" },   // 退款：扣金额，不算一次购买，不加件数
    { amount: 6, quantity: null, currency: "USD" },  // 没填数量：算一次、不进单价
  ]);
  assert.deepEqual(s, { currency: "USD", n: 3, sum: 31, qty: 4, avg: 7.5 });
});

test("汇总：不同币种分开，次数多的排前；没金额的笔不计", () => {
  const out = spendSummary([
    { amount: 3, quantity: 1, currency: "CNY" },
    { amount: 4, quantity: 1, currency: "USD" }, { amount: 5, quantity: 1, currency: "USD" },
    { amount: null, quantity: 1, currency: "USD" },
  ]);
  assert.deepEqual(out.map((x) => [x.currency, x.n, x.sum]), [["USD", 2, 9], ["CNY", 1, 3]]);
  assert.deepEqual(spendSummary([]), []);
  assert.deepEqual(spendSummary(null), []);
});

test("找同名花费的词：物品名 + 别名，去空去重，最多 6 个", () => {
  assert.deepEqual(matchTerms("牛奶", ["milk", " ", "牛奶", "全脂牛奶"]), ["牛奶", "milk", "全脂牛奶"]);
  assert.deepEqual(matchTerms("米", []), ["米"]);
  assert.equal(matchTerms("a1", ["b", "c", "d", "e", "f", "g"]).length, 6);
  assert.deepEqual(matchTerms("Homedics加湿器", []), ["Homedics加湿器", "加湿器"]);   // 补上中文部分
  assert.deepEqual(matchTerms("Homedics加湿器", [], false), ["Homedics加湿器"]);
  assert.deepEqual(matchTerms("牛奶", ["全脂牛奶"]), ["牛奶", "全脂牛奶"]);   // 本来就是纯中文，不重复补
});
test("候选花费：名字一样的 exact 排前（默认勾上），其余按新 → 旧", () => {
  const norm = (s) => String(s).trim().toLowerCase();
  const rows = [{ id: "1", name: "有机牛奶", purchased_at: "2026-12-03" }, { id: "2", name: "牛奶 ", purchased_at: "2026-11-01" }, { id: "3", name: "牛奶", purchased_at: "2026-12-01" }, { id: "4", name: "牛奶糖", purchased_at: "2026-12-05" }];
  const out = splitCandidates(rows, ["牛奶"], norm);
  assert.deepEqual(out.map((r) => [r.id, r.exact]), [["3", true], ["2", true], ["4", false], ["1", false]]);
});test("候选花费：空格 / 标点 / 大小写不同也算一样", () => {
  const norm = (s) => String(s).trim().toLowerCase();
  const out = splitCandidates([{ id: "1", name: "Whole-Milk", purchased_at: "2026-12-01" }, { id: "2", name: "牛 奶", purchased_at: "2026-12-02" }, { id: "3", name: "加湿器", purchased_at: "2026-12-03" }], ["whole milk", "牛奶", "加湿器"], norm);
  assert.deepEqual(out.map((r) => r.exact), [true, true, true]);
});
