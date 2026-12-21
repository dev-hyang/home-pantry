import test from "node:test";
import assert from "node:assert/strict";
import { brandCanonFor, channelOf, channelSums, groupByBrand } from "../js/core/store-brand.js";
import { shopScope, storeRanks } from "../js/pantry/store-insights-lib.js";

const SHOPS = [{ id: 1, name: "Costco" }, { id: 2, name: "Jewel-Osco" }, { id: 3, name: "ALDI" }, { id: 4, name: "H Mart" }, { id: 5, name: "Target" }];
const STORES = ["Costco", "COSTCO WHSE BLOOMINGDALE", "WWW COSTCO COM", "Costco online", "COSTCO GAS MELROSE", "Amazon", "AMAZON MKTPL 0E32381A3",
  "Amazon.com 5311I8D12 Amzn.com/bill", "AMAZON PRIME", "Jewel Osco", "JEWEL OSCO BARTLETT", "Weee!", "WEEE INC. 510-573-4967", "ALDI BARTLETT BARTLETT",
  "TARGET.COM WWW.TARGET.CO", "TRADER JOE S", "Trader Joe's", "WHOLEFDS ELM ELMHURST", "H MART NILES", "WALMART.COM", "Walmart", "Zelle to Mom", "Emerald Island Cafe"];

test("同一家店的不同写法归成一家，Costco Gas / Amazon Prime 单独一组", () => {
  const c = brandCanonFor(STORES, SHOPS), name = (v) => c(v).name;
  for (const v of ["Costco", "COSTCO WHSE BLOOMINGDALE", "WWW COSTCO COM", "Costco online"]) assert.equal(c(v).key, "shop:1", v);
  assert.equal(name("COSTCO GAS MELROSE"), "Costco Gas"); assert.equal(c("COSTCO GAS MELROSE").kind, "other");
  assert.equal(name("AMAZON PRIME"), "Amazon Prime"); assert.equal(c("AMAZON PRIME").kind, "other");
  for (const v of ["Amazon", "AMAZON MKTPL 0E32381A3", "Amazon.com 5311I8D12 Amzn.com/bill"]) assert.equal(name(v), "Amazon", v);
  assert.equal(c("JEWEL OSCO BARTLETT").key, c("Jewel Osco").key); assert.equal(name("Jewel Osco"), "Jewel-Osco");
  assert.equal(name("WEEE INC. 510-573-4967"), "Weee!"); assert.equal(name("ALDI BARTLETT BARTLETT"), "ALDI");
  assert.equal(name("TARGET.COM WWW.TARGET.CO"), "Target"); assert.equal(name("TRADER JOE S"), "Trader Joe's");
  assert.equal(name("WHOLEFDS ELM ELMHURST"), "Whole Foods"); assert.equal(name("H MART NILES"), "H Mart"); assert.equal(name("WALMART.COM"), "Walmart");
  assert.equal(c("Zelle to Mom").key, "");   // 转账不算商店
  assert.notEqual(c("Emerald Island Cafe").name, "ALDI");   // 「aldi」夹在单词中间不算
});

test("门店 / 网购", () => {
  const c = brandCanonFor(STORES, SHOPS), ch = (v) => c(v).channel;
  assert.equal(ch("COSTCO WHSE BLOOMINGDALE"), "store"); assert.equal(ch("Costco"), "store");
  assert.equal(ch("WWW COSTCO COM"), "online"); assert.equal(ch("Costco online"), "online");
  assert.equal(ch("Amazon"), "online"); assert.equal(ch("Weee!"), "online"); assert.equal(ch("WALMART.COM"), "online"); assert.equal(ch("Walmart"), "store");
  assert.equal(channelOf("TARGET T-1950 STREAMWOOD"), "store");
});

const row = (store, day, amount, category, extra = {}) => ({ store, purchased_at: `${day}T15:00:00`, amount, quantity: 1, currency: "USD", name: "x", unit: "", category, ...extra });

test("商店范围：有购物的店整笔都算，排除加油 / 会员 / 账单；餐馆不算", () => {
  const rows = [row("Costco", "2026-12-01", 50, "fresh"), row("COSTCO WHSE MELROSE", "2026-12-05", 300, "grocery_misc"), row("WWW COSTCO COM", "2026-12-06", 200, "grocery_misc"),
    row("COSTCO GAS MELROSE", "2026-12-05", 40, "grocery_misc"), row("Costco", "2026-12-07", 65, "bill_membership"), row("Amazon", "2026-12-02", 30, "life_gifts"),
    row("AMAZON PRIME", "2026-12-03", 15, "bill_membership"), row("Pho Place", "2026-12-04", 25, "life_dining"), row("ComEd", "2026-12-04", 90, "bill_electric")];
  const canon = brandCanonFor(rows.map((r) => r.store), SHOPS), shopping = (r) => ["fresh", "grocery_misc"].includes(r.category);
  const R = storeRanks(shopScope(rows, { canon, shopping }), { canon });
  assert.deepEqual(R.map((s) => [s.name, s.spend]), [["Costco", 550]]);   // Amazon 只有礼物，没有购物 → 不算；餐馆、电费、加油、会员不算
  assert.deepEqual(R[0].ch, { store: { trips: 2, spend: 350 }, online: { trips: 1, spend: 200 } });
  assert.equal(R[0].trips, 3);
});

test("收款方页：同一家的不同写法合成一行，原写法记在 members 里", () => {
  const a = (key, name, total) => ({ key, name, total, count: 1, byL2: { grocery: total }, last: "" });
  const L = groupByBrand([a("costco whse melrose", "COSTCO WHSE MELROSE", 300), a("www costco com", "WWW COSTCO COM", 200), a("costco gas melrose", "COSTCO GAS MELROSE", 40), a("comed", "ComEd", 90), a("__none__", "", 5)], SHOPS);
  const g = L.find((x) => x.name === "Costco");
  assert.equal(g.total, 500); assert.equal(g.count, 2); assert.deepEqual(g.byL2, { grocery: 500 });
  assert.deepEqual(g.members.map((m) => [m.key, m.channel]), [["costco whse melrose", "store"], ["www costco com", "online"]]);
  assert.deepEqual(channelSums(g.members), { store: 300, online: 200 });
  assert.ok(L.some((x) => x.key === "costco gas melrose" && !x.members));   // 只有一种写法：保持原样
  assert.equal(L.length, 4);
});
