// 2026-11-29：药品健康、个人护理、纸品清洁、母婴、食品里新拆的小类识别
import test from "node:test";
import assert from "node:assert/strict";
import { guessFor, guessNew } from "../js/core/sub-guess.js";

const pantry = new Set(["health", "personal_care", "daily", "baby", "drink", "dry", "snacks", "fresh", "meat_dairy", "frozen", "pet"]);
const spaceOf = (c) => (pantry.has(c) ? "pantry" : String(c).startsWith("house") ? "house" : "gear");
const cases = [
  ["NeilMed Sinus Rinse洗鼻器套装", "health", ["health", "护理器具"]],
  ["Braun Forehead Non-Contact Infrared Thermometer", "gear_baby", ["health", "护理器具"]],
  ["NM鱼油 300CT", "health", ["health", "保健品"]],
  ["Puregen Labs Vitamin C 250 mg", "health", ["health", "维生素营养"]],
  ["PREPARATION H Hemorrhoid Suppositories痔疮膏", "health", ["health", "外用药"]],
  ["Fleet Glycerin Suppositories开塞露", "health", ["health", "肠胃"]],
  ["撒隆巴斯贴布", "health", ["health", "外用药"]],
  ["泰诺", "health", ["health", "常备药"]],
  ["CeraVe Vitamin C Serum for Face", "personal_care", ["personal_care", "护肤"]],
  ["Moisturizer SPF 50 Facial Sunscreen", "personal_care", ["personal_care", "防晒"]],
  ["Dawn Dish Soap", "personal_care", ["daily", "洗碗用品"]],
  ["Lansinoh防溢乳垫", "baby", ["baby", "哺乳耗材"]],
  ["Up&Up 尿布桶袋子", "baby", ["baby", "尿布桶袋"]],
  ["Aquaphor Baby Healing Ointment", "gear_baby", ["baby", "婴儿洗护"]],
  ["Hot Tub Filter Cleaner清洁剂", "daily", ["house_water", "浴缸水疗"]],
  ["椰子水", "drink", ["drink", "果汁汽水"]],
  ["Honey Nut Cheerios", "dry", ["dry", "早餐谷物"]],
  ["peanut butter", "dry", ["dry", "果酱蜂蜜"]],
  ["Beef Jerky", "dry", ["snacks", "肉干海苔"]],
];
for (const [name, cat, want] of cases) test(`${name} → ${want.join(" / ")}`, () => assert.deepEqual(guessFor(name, cat, null), want));
test("新物品：食品名不会被药品规则抢走", () => {
  assert.deepEqual(guessNew("Cold brew coffee", "pantry", spaceOf), ["drink", "茶咖啡冲饮"]);
  assert.deepEqual(guessNew("cream cheese", "pantry", spaceOf), ["meat_dairy", "奶酪黄油"]);
  assert.deepEqual(guessNew("Grisi Aloe Vera Face Cream面霜", "pantry", spaceOf), ["personal_care", "护肤"]);
});
