import test from "node:test";
import assert from "node:assert/strict";

import * as M from "../js/core/alert-snooze-lib.js";
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("延后到将来的、跳过的藏起来；到期了的回来", () => {
  const snoozes = [{ key: "bill|a|2026-12-01", until: "2999-01-01" }, { key: "season|p|t|2026-12", until: null }, { key: "bill|c|2026-12-05", until: today() }];
  const list = [{ key: "bill|a|2026-12-01", source: "bill" }, { key: "season|p|t|2026-12", source: "season" }, { key: "bill|c|2026-12-05", source: "bill" }, { source: "tax", title: "x", href: "#/t" }];
  const [shown, hidden] = M.splitSnoozed(list, snoozes, today());
  assert.deepEqual(shown.map((x) => x.key), ["bill|c|2026-12-05", "tax|||#/t||x"]);
  assert.deepEqual(hidden.map((x) => [x.key, x.snoozedUntil]), [["bill|a|2026-12-01", "2999-01-01"], ["season|p|t|2026-12", null]]);
});

test("跳过这一次只给有到期日 / 季节任务的", () => {
  assert.equal(M.canSkip({ source: "bill", due: "2026-12-01" }), true);
  assert.equal(M.canSkip({ source: "season" }), true);
  assert.equal(M.canSkip({ source: "pantry" }), false);
});
