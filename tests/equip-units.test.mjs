// 能记多个位置的设备类型（data/house.js 是全局脚本，这里按文本检查）：node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../data/house.js", import.meta.url), "utf8");
const line = (id) => src.split("\n").find((l) => l.includes(`{ id: "${id}",`) && l.includes('kind: "equipment"')) || "";

test("排水槽、报警器、漏水传感器、排风扇、摄像头有「位置与数量」；温控器没有", () => {
  for (const id of ["gutters", "smoke_alarm", "leak_sensor", "bath_fan", "security_system", "heat_pump", "ac"]) assert.match(line(id), /units: true/, id);
  assert.ok(line("thermostat") && !/units: true/.test(line("thermostat")));
});
