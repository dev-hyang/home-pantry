// 2026-11-29：药品健康、个人护理、纸品清洁、母婴、食品里新拆的小类识别
import test from "node:test";
import assert from "node:assert/strict";
import { guessFor, guessNew } from "../js/core/sub-guess.js";

const pantry = new Set(["health", "personal_care", "daily", "baby", "drink", "dry", "snacks", "fresh", "meat_dairy", "frozen", "pet"]);
const spaceOf = (c) => (pantry.has(c) ? "pantry" : String(c).startsWith("house") ? "house" : "gear");
const cases = [
  ["NeilMed Sinus Rinse洗鼻器套装", "health", ["health", "护理器具"]],
  ["Braun Forehead Non-Contact Infrared Thermometer", "gear_baby", ["health", "护理器具"]],
  ["NM鱼油 300CT", "health", ["health", "维生素保健"]],
  ["Puregen Labs Vitamin C 250 mg", "health", ["health", "维生素保健"]],
  ["PREPARATION H Hemorrhoid Suppositories痔疮膏", "health", ["health", "外用药"]],
  ["Fleet Glycerin Suppositories开塞露", "health", ["health", "肠胃"]],
  ["撒隆巴斯贴布", "health", ["health", "外用药"]],
  ["泰诺", "health", ["health", "退烧止痛"]],
  ["CeraVe Vitamin C Serum for Face", "personal_care", ["personal_care", "护肤"]],
  ["Moisturizer SPF 50 Facial Sunscreen", "personal_care", ["personal_care", "防晒"]],
  ["Dawn Dish Soap", "personal_care", ["daily", "洗碗用品"]],
  ["Lansinoh防溢乳垫", "baby", ["baby", "哺乳耗材"]],
  ["Up&Up 尿布桶袋子", "baby", ["baby", "尿布桶袋"]],
  ["Aquaphor Baby Healing Ointment", "gear_baby", ["baby", "婴儿洗护"]],
  ["Hot Tub Filter Cleaner清洁剂", "daily", ["house_water", "浴缸水疗"]],
  ["椰子水", "drink", ["drink", "果汁汽水"]],
  ["Honey Nut Cheerios", "dry", ["dry", "早餐谷物"]],
  ["peanut butter", "dry", ["condiment", "果酱蜂蜜"]],
  ["Beef Jerky", "dry", ["snacks", "肉干海苔"]],
];
for (const [name, cat, want] of cases) test(`${name} → ${want.join(" / ")}`, () => assert.deepEqual(guessFor(name, cat, null), want));
test("新物品：食品名不会被药品规则抢走", () => {
  assert.deepEqual(guessNew("Cold brew coffee", "pantry", spaceOf), ["drink", "茶咖啡冲饮"]);
  assert.deepEqual(guessNew("cream cheese", "pantry", spaceOf), ["meat_dairy", "奶酪黄油"]);
  assert.deepEqual(guessNew("Grisi Aloe Vera Face Cream面霜", "pantry", spaceOf), ["personal_care", "护肤"]);
});

// 装备 / 房屋耗材（2026-11-29）
const gear = [
  ["THERMOS FUNTAINER Food Jar with Spoon", "gear_kitchen", ["gear_kitchen", "水杯保温"]],
  ["Stainless Steel Snack Containers不锈钢保鲜盒", "gear_kitchen", ["gear_kitchen", "保鲜盒"]],
  ["Swivel Vegetable Peeler削皮器", "gear_kitchen", ["gear_kitchen", "厨房小工具"]],
  ["Kid Chopsticks儿童筷子", "gear_kitchen", ["gear_kitchen", "餐具碗盘"]],
  ["Hair Dryer, 160,000 RPM High-Speed Ionic Blow Dryer", "gear_appliance", ["gear_appliance", "个护电器"]],
  ["Solar Bug Zapper 4500V太阳能防蚊器", "gear_appliance", ["house_pest", "驱蚊"]],
  ["加湿器", "gear_appliance", ["gear_appliance", "空调取暖"]],
  ["1.32''女士Smart Watch", "gear_digital", ["gear_digital", "智能穿戴"]],
  ["Koss KPH7 Lightweight Portable Headphone", "gear_study", ["gear_digital", "耳机音响"]],
  ["VILICK 4-Tier Shoe Rack 33\"鞋架", "gear_decor", ["gear_decor", "鞋架门厅"]],
  ["OLANLY Front Door Mat擦鞋垫", "gear_decor", ["gear_decor", "鞋架门厅"]],
  ["Outdoor String Lights 54FT", "gear_decor", ["gear_outdoor", "户外灯具"]],
  ["Fairy String Lights 33FT Indoor Bedroom", "gear_decor", ["gear_furniture", "灯具"]],
  ["电视柜", "gear_furniture", ["gear_furniture", "柜子床头柜"]],
  ["Waterproof Queen Size Mattress隔尿垫", "gear_home", ["gear_home", "床品被褥"]],
  ["Bedsure Queen Bed床上用品4件套", "gear_home", ["gear_home", "床品被褥"]],
  ["Mr. Pen- Large Wooden Clothes Pins衣服夹子", "gear_clothes", ["gear_decor", "晾晒·浴室收纳"]],
  ["MR.GREEN Baby Safety Nail Clippers", "gear_baby", ["gear_baby", "护理工具"]],
  ["Water Gun for Kids Toddler儿童水枪", "gear_toys", ["gear_toys", "户外玩具"]],
  ["Corciosy Magic Canvas Paint with Water水写布", "gear_toys", ["gear_toys", "手工绘画"]],
  ["EXPO Dry Erase Markers马克笔", "gear_study", ["study", "文具"]],
  ["Magnetic Lined Dry Erase Whiteboard 9 x 12", "gear_study", ["gear_study", "学习用品"]],
  ["双面胶", "gear_tools", ["house_repair", "修补材料"]],
  ["Adult Grabber Reacher Tool垃圾抓手", "gear_tools", ["gear_tools", "手动工具"]],
  ["7 x 100 Feet Feitore Deer Fence Netting防鹿拦网", "gear_garden", ["gear_garden", "围栏防护"]],
  ["Simple Houseware 5-Bike Floor Storage Rack 自行车停放架", "gear_travel", ["gear_travel", "自行车"]],
  ["Basketball Net Heavy Duty 7.16oz篮网", "gear_travel", ["gear_travel", "运动器材"]],
  ["Filtered Shower Head with Handheld", "house_water", ["house_water", "花洒水龙头"]],
  ["Terro T901-2 Ant Killer杀蚁药剂", "house_pest", ["house_pest", "防虫诱饵"]],
];
for (const [name, cat, want] of gear) test(`装备：${name.slice(0, 30)} → ${want.join(" / ")}`, () => assert.deepEqual(guessFor(name, cat, null), want));

// 手工材料、打印纸墨、美术用品、扎带（2026-11-29）
for (const [n, c, want] of [
  ["Chunky Yarn 毛线球 12 pack", "study", ["study", "手工材料"]],
  ["Knitting Kit 针织套装", "study", ["study", "手工材料"]],
  ["HP 67 Color Ink Cartridge 彩色墨盒", "study", ["study", "打印纸墨"]],
  ["Printer Paper 500 sheets", "study", ["study", "打印纸墨"]],
  ["Crayola Crayons 64 ct", "study", ["study", "美术用品"]],
  ["Assorted Size Cable Zip Ties 多种尺寸扎带", "house_repair", ["house_repair", "螺丝五金"]],
]) test(`${n} → ${want.join(" / ")}`, () => assert.deepEqual(guessFor(n, c, null), want));
