// 2026-11-28.43 新增的小类识别：笔盒里的东西 → 文具；浴帘 → 窗帘地毯；晾衣杆等 → 晾晒·浴室收纳
import test from "node:test";
import assert from "node:assert/strict";
import { guessFor } from "../js/core/sub-guess.js";

test("文具耗材里的橡皮、圆规、练习本", () => {
  assert.deepEqual(guessFor("橡皮擦", "study", null), ["study", "文具"]);
  assert.deepEqual(guessFor("YPLUS Geometry Set, Protractor and Compass Set", "study", null), ["study", "文具"]);
  assert.deepEqual(guessFor("练习本 10 本", "study", null), ["study", "练习本"]);
});
test("浴帘归窗帘地毯；英文 shower curtain 也行", () => {
  assert.deepEqual(guessFor("浴帘", "gear_home", null), ["gear_home", "窗帘地毯"]);
  assert.deepEqual(guessFor("Shower Curtain Liner", "gear_home", null), ["gear_home", "窗帘地毯"]);
});
test("晾衣杆、毛巾架、浴室置物架归装饰收纳 · 晾晒·浴室收纳", () => {
  for (const n of ["晾衣杆", "不锈钢毛巾架", "浴室置物架", "Clothes Drying Rack"]) assert.deepEqual(guessFor(n, "gear_decor", null), ["gear_decor", "晾晒·浴室收纳"], n);
});

// 2026-11-29.13 新增的小类
test("垃圾桶归装饰收纳 · 垃圾桶回收桶（浴室垃圾桶原来在收纳箱）", () => {
  for (const n of ["浴室垃圾桶", "Trash Can 13 gal", "废纸篓"]) assert.deepEqual(guessFor(n, "gear_decor", "收纳箱"), ["gear_decor", "垃圾桶回收桶"], n);
});
test("手动拖把、扫把归工具 · 清洁工具；电动拖地机仍是清洁电器", () => {
  for (const n of ["拖把", "Flat Mop", "扫把簸箕套装"]) assert.deepEqual(guessFor(n, "gear_tools", null), ["gear_tools", "清洁工具"], n);
  assert.deepEqual(guessFor("扫地机器人", "gear_appliance", null), ["gear_appliance", "清洁电器"]);
});
test("手套、护目镜归防护用品；雪铲、吹雪机归铲雪除冰", () => {
  assert.deepEqual(guessFor("耐脏手套", "gear_tools", "手动工具"), ["gear_tools", "防护用品"]);
  for (const n of ["Snow Shovel", "吹雪机", "冰铲"]) assert.deepEqual(guessFor(n, "gear_garden", null), ["gear_garden", "铲雪除冰"], n);
});
test("房屋消耗品新小类：水管、马桶水箱、烧烤燃料、庭院、车用、应急；炉子滤网不被抢走", () => {
  assert.deepEqual(guessFor("马桶水箱翻板", "house_repair", null), ["house_water", "马桶水箱配件"]);
  assert.deepEqual(guessFor("生料带", "house_repair", null), ["house_water", "水管配件"]);
  assert.deepEqual(guessFor("丙烷罐", "house_season", null), ["house_season", "烧烤燃料"]);
  assert.deepEqual(guessFor("覆盖物 Mulch", "house_season", null), ["house_season", "庭院耗材"]);
  assert.deepEqual(guessFor("车内空调滤芯", "house_car", null), ["house_car", "滤芯电瓶"]);
  assert.deepEqual(guessFor("防冻液", "house_car", null), ["house_car", "油液"]);
  assert.deepEqual(guessFor("应急蜡烛", "house_safety", null), ["house_safety", "应急备用"]);
  assert.notDeepEqual(guessFor("炉子空气滤网 Furnace Air Filter", "house_hvac", null)?.[1], "滤芯电瓶");
});

// 2026-11-29.14 新大类：安全应急、户外庭院
test("烟雾 / CO 报警器、灭火器、保险箱、手电筒归安全应急", () => {
  assert.deepEqual(guessFor("烟雾报警器", "gear_digital", "智能家居"), ["gear_safety", "报警器"]);
  assert.deepEqual(guessFor("Kidde Smoke & Carbon Monoxide Detector", "gear_digital", null), ["gear_safety", "报警器"]);
  assert.deepEqual(guessFor("Fire Extinguisher 2.5 lb", "gear_tools", null), ["gear_safety", "灭火器"]);
  assert.deepEqual(guessFor("防火保险箱", "gear_decor", null), ["gear_safety", "保险箱"]);
  assert.deepEqual(guessFor("LED Flashlight", "gear_tools", null), ["gear_safety", "手电应急灯"]);
  assert.deepEqual(guessFor("应急包", "gear_travel", null), ["gear_safety", "应急包"]);
});
test("摄像头、门铃仍是智能家居，不被安全应急抢走", () => {
  for (const n of ["Ring Doorbell", "安全摄像头"]) assert.deepEqual(guessFor(n, "gear_digital", null), ["gear_digital", "智能家居"], n);
});
test("烧烤炉、遮阳伞、火盆、太阳能灯、庭院家具归户外庭院；木炭是燃料不是烧烤炉", () => {
  assert.deepEqual(guessFor("Weber Gas Grill", "gear_travel", null), ["gear_outdoor", "烧烤炉"]);
  assert.deepEqual(guessFor("Patio Umbrella 9ft", "gear_decor", null), ["gear_outdoor", "遮阳伞"]);
  assert.deepEqual(guessFor("Fire Pit", "gear_garden", null), ["gear_outdoor", "户外取暖"]);
  assert.deepEqual(guessFor("Solar Path Lights 12 pack", "gear_garden", null), ["gear_outdoor", "户外灯具"]);
  assert.deepEqual(guessFor("Outdoor Dining Table", "gear_furniture", null), ["gear_outdoor", "庭院家具"]);
  assert.deepEqual(guessFor("Kingsford Charcoal Briquettes", "house_season", null), ["house_season", "烧烤燃料"]);
});

// 2026-11-30.7 日常消耗品重整：蔬菜细分、粮油干货拆成四个大类、煲汤干货
const FRESH = ["fresh", "meat_dairy", "dry", "condiment", "canned", "soup_dry", "snacks", "drink"];
test("蔬菜细分：叶菜 / 瓜茄果菜 / 根茎薯芋 / 葱姜蒜香草；没小类的新鲜蔬果默认其他蔬菜", () => {
  for (const [n, sub] of [["上海青", "叶菜"], ["西兰花", "叶菜"], ["罗马生菜", "叶菜"], ["冬瓜", "瓜茄果菜"], ["藤蔓番茄", "瓜茄果菜"], ["彩椒", "瓜茄果菜"], ["红椒", "瓜茄果菜"], ["黄椒", "瓜茄果菜"], ["土豆 5磅装", "根茎薯芋"], ["紫薯", "根茎薯芋"], ["芋头", "根茎薯芋"], ["有机胡萝卜", "根茎薯芋"], ["生姜", "葱姜蒜香草"], ["香菜", "葱姜蒜香草"], ["红洋葱", "葱姜蒜香草"]])
    assert.deepEqual(guessFor(n, "fresh", null), ["fresh", sub], n);
  assert.deepEqual(guessFor("白蘑菇", "fresh", "菌菇"), ["fresh", "新鲜菌菇"]);
});
test("豆腐归肉蛋奶豆，面包归米面主食，泡菜归罐头腌渍，罐头归罐头腌渍", () => {
  assert.deepEqual(guessFor("嫩豆腐", "fresh", "豆制品"), ["meat_dairy", "豆制品"]);
  assert.deepEqual(guessFor("帕玛森贝果", "fresh", "面包烘焙"), ["dry", "面包饼皮"]);
  assert.deepEqual(guessFor("韩式泡菜", "fresh", null), ["canned", "泡菜腌渍"]);
  assert.deepEqual(guessFor("玉米罐头", "dry", "罐头"), ["canned", "罐头"]);
});
test("粮油干货拆开：调味 / 油 / 蜂蜜 → 调味油酱；面粉 → 面粉烘焙", () => {
  assert.deepEqual(guessFor("蒸鱼豉油", "dry", "调味品"), ["condiment", "调味品"]);
  assert.deepEqual(guessFor("Olive Oil橄榄油", "dry", "食用油"), ["condiment", "食用油"]);
  assert.deepEqual(guessFor("洋槐蜂蜜", "dry", "调味品"), ["condiment", "果酱蜂蜜"]);
  assert.deepEqual(guessFor("全麦面粉", "dry", "烘焙原料"), ["dry", "面粉烘焙"]);
  assert.deepEqual(guessFor("辣椒酱", "fresh", null), ["condiment", "调味品"]);
});
test("煲汤干货：党参淮山玉竹五指毛桃、干红枣桂圆、干香菇、瑶柱；西梅干仍是零食", () => {
  for (const [n, sub] of [["党参", "汤料药材"], ["淮山", "汤料药材"], ["五指毛桃", "汤料药材"], ["开边莲", "汤料药材"], ["去核灰枣", "滋补干果"], ["桂圆干", "滋补干果"], ["枸杞", "滋补干果"], ["干香菇", "菌菇木耳"], ["干木耳", "菌菇木耳"], ["瑶柱", "海味干货"], ["虾米", "海味干货"]])
    assert.deepEqual(guessFor(n, "dry", null), ["soup_dry", sub], n);
  assert.deepEqual(guessFor("Pitted Prunes西梅干", "snacks", null), ["snacks", "坚果果干"]);
});
test("零食：糖果巧克力 / 饼干糕点", () => {
  assert.deepEqual(guessFor("比利时黑巧克力", "snacks", "巧克力"), ["snacks", "糖果巧克力"]);
  assert.deepEqual(guessFor("Welch Fruit Snacks", "snacks", "饼干糖果"), ["snacks", "糖果巧克力"]);
  assert.deepEqual(guessFor("威化饼干", "snacks", "饼干糖果"), ["snacks", "饼干糕点"]);
});
void FRESH;
