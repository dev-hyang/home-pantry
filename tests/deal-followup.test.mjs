/* 已交割交易的交割后跟进：哪些交易还在期内、哪些事项算没做完 */
import test from "node:test";
import assert from "node:assert/strict";
import { FOLLOWUP_DAYS, followupOpen, inFollowupWindow } from "../js/house/deal-followup.js";

const today = new Date("2026-11-30T12:00:00");

test("只有已交割的交易才跟进：进行中 / 已取消不算", () => {
  assert.equal(inFollowupWindow({ outcome: null, closing_on: "2026-11-01" }, today), false);
  assert.equal(inFollowupWindow({ outcome: "cancelled", closing_on: "2026-11-01" }, today), false);
  assert.equal(inFollowupWindow({ outcome: "closed", closing_on: "2026-11-01" }, today), true);
});
test("交割日距今超过跟进期就不再提醒，刚好在期内还算", () => {
  const edge = new Date(today.getTime() - FOLLOWUP_DAYS * 86400000).toISOString().slice(0, 10);
  assert.equal(inFollowupWindow({ outcome: "closed", closing_on: edge }, today), true);
  assert.equal(inFollowupWindow({ outcome: "closed", closing_on: "2021-04-26" }, today), false);
});
test("没填交割日：用关闭时间；都没有就当作在期内", () => {
  assert.equal(inFollowupWindow({ outcome: "closed", closed_at: "2026-11-20T10:00:00Z" }, today), true);
  assert.equal(inFollowupWindow({ outcome: "closed", closed_at: "2021-01-01T10:00:00Z" }, today), false);
  assert.equal(inFollowupWindow({ outcome: "closed" }, today), true);
});
test("没做完的事项：只看交割后 / 补充事项，已完成和已跳过的不算", () => {
  const tasks = [
    { key: "a", stage: "post_closing", done: false, skipped: false },
    { key: "b", stage: "post_closing", done: true, skipped: false },
    { key: "c", stage: "special", done: false, skipped: false },
    { key: "d", stage: "post_closing", done: false, skipped: true },
    { key: "e", stage: "contract", done: false, skipped: false },
  ];
  assert.deepEqual(followupOpen(tasks).map((x) => x.key), ["a", "c"]);
});
