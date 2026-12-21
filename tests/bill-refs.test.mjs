import test from "node:test";
import assert from "node:assert/strict";
import { REF_MAX, findDupBill, normRefs, refName, refsFromScan } from "../js/bills/bill-refs-lib.js";
import { SCAN_SHAPE, onetimeFromScan } from "../js/bills/scan-lib.js";

test("编号清单：去空、去重、不认识的类型当其他、最多 REF_MAX 个", () => {
  assert.deepEqual(normRefs([{ type: "account", value: " A1 " }, { type: "account", value: "a1" }, { type: "xx", label: "Case", value: "9" }, { type: "visit", value: "" }, null]),
    [{ type: "account", label: "", value: "A1" }, { type: "other", label: "Case", value: "9" }]);
  assert.deepEqual(normRefs(null), []); assert.deepEqual(normRefs("x"), []);
  assert.equal(normRefs(Array.from({ length: 20 }, (_, i) => ({ type: "other", value: `v${i}` }))).length, REF_MAX);
  assert.equal(normRefs([{ type: "constructor", value: "1" }])[0].type, "other");
});
test("AI 读到的编号：敏感的不收，和账单号 / 第一个理赔号重复的去掉", () => {
  const r = refsFromScan({ bill_ref: "S1", claim_ref: "C1", refs: [{ type: "account", label: "Account Number", value: "A1" }, { type: "other", label: "MRN", value: "M1" }, { type: "other", label: "Member ID", value: "X" }, { type: "other", label: "Web Access Code", value: "Z" },
    { type: "claim", value: "C1" }, { type: "claim", value: "C2" }, { type: "other", label: "Statement", value: "S1" }] });
  assert.deepEqual(r.map((x) => x.value), ["A1", "C2"]);
  assert.deepEqual(refsFromScan({}), []);
});
test("叫法：固定类型用英文短名，其他用账单原文", () => {
  assert.equal(refName({ type: "guarantor", label: "Guar #" }), "Guarantor ID"); assert.equal(refName({ type: "other", label: "Case #" }), "Case #");
});
test("查重：账单号都有就只看账单号；同一个 Account # 的两张账单不算重复", () => {
  const old = { provider: "Clinic  A", bill_ref: "S1", bill_date: "2026-01-01", patient_amount: 10, refs: [{ type: "account", value: "A1" }] };
  assert.equal(findDupBill({ provider: "clinic a", bill_ref: "S1" }, [old]), old);
  assert.equal(findDupBill({ provider: "Clinic A", bill_ref: "S2", bill_date: "2026-01-01", patient_amount: 10, refs: old.refs }, [old]), null);
  assert.equal(findDupBill({ provider: "Clinic A", bill_ref: null, bill_date: "2026-01-01", patient_amount: "10", refs: old.refs }, [old]), old);
  assert.equal(findDupBill({ provider: "Clinic A", bill_ref: null, bill_date: "2026-02-01", patient_amount: 10, refs: old.refs }, [old]), null);
  assert.equal(findDupBill({ provider: "B", bill_ref: "S1" }, [old]), null);
});
test("扫描建一次性账单：编号进 refs，没有就是 null", () => {
  assert.ok("refs" in SCAN_SHAPE);
  const o = { kind: "medical", currency: "USD", visibility: "private" }, base = { provider: "X", billed_amount: 5 };
  assert.deepEqual(onetimeFromScan({ ...base, refs: [{ type: "guarantor", label: "Guarantor #", value: "G1" }] }, o).refs, [{ type: "guarantor", label: "Guarantor #", value: "G1" }]);
  assert.equal(onetimeFromScan(base, o).refs, null);
});
