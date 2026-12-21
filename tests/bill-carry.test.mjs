import test from "node:test";
import assert from "node:assert/strict";
import { carryFrom, carryRow, cleanUrl } from "../js/bills/bill-carry-lib.js";
import { onetimeFromScan } from "../js/bills/scan-lib.js";

const bills = [
  { id: "1", provider: "Clinic A", bill_date: "2026-01-01", patient: "Kid", patient_id: "k", guarantor: "Mom", guarantor_id: "m", billing_phone: "555-0100", pay_url: "https://old.example.com", refs: [{ type: "guarantor", value: "G1" }, { type: "account", value: "A1" }] },
  { id: "2", provider: "clinic  a", bill_date: "2026-03-01", patient_id: "x", guarantor_id: "d", billing_phone: null, pay_url: "https://new.example.com", refs: [{ type: "account", value: "A2" }] },
  { id: "3", provider: "Lab B", bill_date: "2026-04-01", billing_phone: "555-0199" },
];
test("带出：各取同一机构最近一张有的；担保人编号要同一担保人", () => {
  const c = carryFrom(bills, { provider: " CLINIC A ", guarantor_id: "m" });
  assert.equal(c.billing_phone, "555-0100"); assert.equal(c.pay_url, "https://new.example.com"); assert.equal(c.guarantor.value, "G1"); assert.equal(c.account.value, "A2");
  assert.equal(carryFrom(bills, { provider: "Clinic A", guarantor_id: "d" }).guarantor, null);
  assert.equal(carryFrom(bills, { provider: "Clinic A", guarantor: "mom" }).guarantor.value, "G1");
  assert.equal(carryFrom(bills, { provider: "Clinic A" }).guarantor, null);
  assert.equal(carryFrom(bills, { provider: "" }).billing_phone, null);
});
test("直接建账单：只补空的，同一患者带上次的担保人，Account # 不自动填", () => {
  const r = carryRow({ provider: "Clinic A", patient_id: "k", billing_phone: "555-0111", refs: null }, bills);
  assert.equal(r.billing_phone, "555-0111"); assert.equal(r.guarantor_id, "m"); assert.deepEqual(r.refs.map((x) => x.value), ["G1"]);
  const n = carryRow({ provider: "New", refs: null }, bills); assert.equal(n.refs, null); assert.equal(n.billing_phone, null); assert.equal(n.guarantor_id, undefined);
  assert.deepEqual(carryRow({ provider: "Clinic A", guarantor_id: "m", refs: [{ type: "guarantor", value: "G9" }] }, bills).refs.map((x) => x.value), ["G9"]);
});
test("网址：补 https://，不像网址的不要", () => {
  assert.equal(cleanUrl("pay.example.com/bill"), "https://pay.example.com/bill"); assert.equal(cleanUrl("http://a.co"), "http://a.co");
  for (const x of ["javascript:alert(1)", "call us", "", null, "hospital", "mailto:a@b.com"]) assert.equal(cleanUrl(x), "", String(x));
});
test("扫描：电话和网址进账单", () => {
  const r = onetimeFromScan({ provider: "X", billed_amount: 5, billing_phone: "555-0100", pay_url: "pay.example.com" }, { kind: "medical", currency: "USD", visibility: "private" });
  assert.equal(r.billing_phone, "555-0100"); assert.equal(r.pay_url, "https://pay.example.com");
});
