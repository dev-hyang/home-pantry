/* 房间与点位模板（2026-11-30.9，位置重构）：每套房产 / 每辆车有自己的「房间 → 点位」清单，这里只放内置模板，纯数据、不依赖界面。
 *   · 房间类型决定默认有哪些点位：卧室有衣柜、床头柜，书房 / 办公室没有衣柜，露台有户外储物箱……
 *   · 点位的 builtIn = 房屋自带（墙面橱柜、壁橱、浴室柜）；否则是家具 / 家电（电视柜、床头柜、冰箱）。
 *   · 地区差别：北美卧室的衣柜是房屋自带的壁橱，中国的多是家具衣柜；北美有洗衣房 / 地下室 / 阁楼 / 车库 / 院子，中国有阳台 / 玄关 / 储藏间。
 *   · 名称有中英文（en），界面按语言显示；用户自己改的名字原样显示。 */
const S = (id, zh, en, builtIn = false, region = "both") => ({ id, zh, en, builtIn, region });

export const ROOM_GROUPS = [
  { id: "living", zh: "起居", en: "Living" }, { id: "sleep", zh: "卧室", en: "Bedrooms" }, { id: "bath", zh: "卫浴与洗衣", en: "Baths & laundry" },
  { id: "storage", zh: "储物", en: "Storage" }, { id: "outdoor", zh: "室外", en: "Outdoor" },
];

export const ROOM_TYPES = {
  kitchen: { zh: "厨房", en: "Kitchen", group: "living", spots: [S("fridge", "冰箱冷藏", "Fridge"), S("freezer", "冰箱冷冻", "Freezer"), S("wall_cab", "墙面橱柜", "Wall cabinets", true), S("base_cab", "下橱柜", "Base cabinets", true),
    S("under_sink", "水槽下柜", "Under-sink cabinet", true), S("counter_cab", "台面橱柜", "Countertop cabinet", true), S("drawer", "抽屉", "Drawers", true), S("pantry_cab", "食品储藏柜", "Pantry cabinet", true), S("island", "岛台", "Island"), S("corner_shelf", "墙角置物架", "Corner shelf")] },
  dining: { zh: "餐厅", en: "Dining room", group: "living", spots: [S("buffet", "餐边柜", "Buffet"), S("china_cab", "碗柜", "China cabinet")] },
  nook: { zh: "早餐角", en: "Breakfast nook", group: "living", spots: [S("shelf", "置物架", "Shelf")] },
  living: { zh: "客厅", en: "Living room", group: "living", spots: [S("tv_cab", "电视柜", "TV cabinet"), S("bookshelf", "书架", "Bookshelf"), S("side_cab", "边柜", "Side cabinet"), S("corner_stand", "墙角置物架", "Corner stand")] },
  family: { zh: "家庭室", en: "Family room", group: "living", spots: [S("tv_cab", "电视柜", "TV cabinet"), S("toy_shelf", "玩具架", "Toy shelf"), S("storage_cab", "储物柜", "Storage cabinet")] },
  study: { zh: "书房", en: "Study / office", group: "living", spots: [S("desk_cab", "书桌柜", "Desk cabinet"), S("bookshelf", "书架", "Bookshelf"), S("file_cab", "文件柜", "File cabinet")] },
  bedroom: { zh: "卧室", en: "Bedroom", group: "sleep", spots: [S("closet", "衣柜", "Closet", true, "na"), S("wardrobe", "衣柜", "Wardrobe", false, "cn"), S("walk_in", "衣帽间", "Walk-in closet", true), S("nightstand", "床头柜", "Nightstand"),
    S("dresser", "梳妆台 / 抽屉柜", "Dresser"), S("under_bed", "床下", "Under the bed")] },
  bath: { zh: "浴室", en: "Bathroom", group: "bath", spots: [S("vanity", "浴室柜", "Vanity", true), S("under_sink", "水槽下柜", "Under-sink cabinet", true), S("shower_shelf", "淋浴置物架", "Shower shelf", true), S("linen", "毛巾柜", "Linen cabinet"), S("wall_shelf", "墙面置物架", "Wall shelf")] },
  laundry: { zh: "洗衣房", en: "Laundry room", group: "bath", spots: [S("laundry_cab", "洗衣房柜", "Laundry cabinets", true), S("shelf", "置物架", "Shelf"), S("above_washer", "洗衣机上方柜", "Cabinet above washer", true), S("utility_sink", "水槽下柜", "Under-sink cabinet", true)] },
  mudroom: { zh: "玄关", en: "Entry / mudroom", group: "storage", spots: [S("shoe_cab", "鞋柜", "Shoe cabinet"), S("closet", "壁橱", "Coat closet", true), S("coat_rack", "衣帽架", "Coat rack")] },
  stairs: { zh: "楼梯 / 过道", en: "Stairs & hallway", group: "storage", spots: [S("under_stairs", "楼梯下", "Under the stairs", true), S("hall_cab", "过道柜", "Hall cabinet"), S("hall_shelf", "过道置物架", "Hall shelf")] },
  storage: { zh: "储物间", en: "Storage room", group: "storage", spots: [S("shelf", "置物架", "Shelving"), S("bins", "收纳箱", "Storage bins"), S("storage_cab", "储物柜", "Storage cabinet")] },
  basement: { zh: "地下室", en: "Basement", group: "storage", spots: [S("shelf", "置物架", "Shelving"), S("freezer", "冷冻柜", "Chest freezer"), S("bins", "收纳箱", "Storage bins"), S("workbench", "工具台", "Workbench"), S("storage_room", "储藏室", "Storage room", true)] },
  attic: { zh: "阁楼", en: "Attic", group: "storage", spots: [S("shelf", "置物架", "Shelving"), S("bins", "收纳箱", "Storage bins")] },
  storage_unit: { zh: "独立储藏间", en: "Storage unit", group: "storage", spots: [S("shelf", "置物架", "Shelving")] },
  balcony: { zh: "阳台", en: "Balcony", group: "outdoor", spots: [S("washer_spot", "洗衣机位", "Washer spot"), S("shelf", "置物架", "Shelf"), S("storage_cab", "储物柜", "Storage cabinet")] },
  garage: { zh: "车库", en: "Garage", group: "outdoor", spots: [S("shelving", "货架", "Shelving"), S("tool_wall", "工具墙", "Tool wall"), S("overhead_cab", "吊柜", "Overhead cabinets", true), S("freezer", "冷冻柜", "Chest freezer")] },
  cabin: { zh: "车内", en: "Inside the car", group: "outdoor", spots: [] },   // 车辆的房间：区域和点位用 VEHICLE_ROOMS（见文件末尾）
  exterior: { zh: "房屋外围", en: "Exterior", group: "outdoor", spots: [] },   // 整栋房子的外面：外墙面（一面外墙常常横跨好几个房间）
  yard: { zh: "院子", en: "Yard", group: "outdoor", spots: [S("shed", "棚屋", "Shed"), S("outdoor_cab", "户外储物柜", "Outdoor storage")] },
  patio: { zh: "露台", en: "Patio / deck", group: "outdoor", spots: [S("deck_box", "户外储物箱", "Deck box"), S("grill_spot", "烧烤位", "Grill spot")] },
  // 自建房间用的通用类型：只负责决定它归在哪一组（没有预设点位）；「储物」组用 type = null
  other_living: { zh: "其他起居", en: "Other living space", group: "living", spots: [] },
  other_sleep: { zh: "其他卧室", en: "Other bedroom", group: "sleep", spots: [] },
  other_bath: { zh: "其他卫浴", en: "Other bath / laundry", group: "bath", spots: [] },
  other_outdoor: { zh: "其他室外", en: "Other outdoor space", group: "outdoor", spots: [] },
};

/** 房屋本身的表面（墙面 / 天花板 / 墙角 / 外墙面）：可以挂画、贴挂钩、放东西，都是房屋自带；追加在各房间模板点位的最后。
 *  外墙面不属于某个房间：放在整栋房子的「房屋外围」里（独栋 / 联排才有）。 */
const WALL = S("wall_in", "内墙面", "Interior walls", true), CEIL = S("ceiling", "天花板", "Ceiling", true), CORNER = S("corner", "墙角", "Corners", true), OUTWALL = S("wall_out", "外墙面", "Exterior walls", true);
const SURFACES = {
  kitchen: [WALL, CEIL], dining: [WALL, CEIL, CORNER], nook: [WALL], living: [WALL, CEIL, CORNER], family: [WALL, CEIL, CORNER], study: [WALL, CEIL], bedroom: [WALL, CEIL, CORNER],
  bath: [WALL, CEIL], laundry: [WALL, CEIL], mudroom: [WALL], stairs: [WALL, CEIL], storage: [WALL, CEIL], basement: [WALL, CEIL, CORNER], attic: [WALL, CEIL],
  garage: [WALL, CEIL, CORNER], balcony: [WALL, CEIL], exterior: [OUTWALL],
};
for (const [type, extra] of Object.entries(SURFACES)) ROOM_TYPES[type].spots.push(...extra);

/** 自建房间选的分组 → 存进 places.type（储物 = null） */
export const CUSTOM_TYPE_OF = { living: "other_living", sleep: "other_sleep", bath: "other_bath", storage: null, outdoor: "other_outdoor" };

/** 车辆的区域和点位模板（place.asset_id = 车辆）：每辆车默认两个区域；点位按 key 补全，不覆盖用户改过名的；用户可以自己加区域 / 点位 */
export const VEHICLE_ROOMS = [
  { key: "cabin", type: "cabin", zh: "车内", en: "Inside the car", spots: [S("trunk", "后备箱", "Trunk"), S("trunk_floor", "后备箱地板下", "Under the trunk floor"), S("glovebox", "手套箱", "Glove box"), S("console", "中控储物", "Center console"),
    S("door_pocket", "车门储物格", "Door pockets"), S("under_seat_front", "前排座椅下", "Under the front seats"), S("under_seat_mid", "中排座椅下", "Under the middle seats"), S("under_seat_rear", "后排座椅下", "Under the rear seats")] },
  { key: "outside", type: null, zh: "车外 / 车底", en: "Outside / underneath", spots: [S("underbody", "车底（备胎位）", "Underbody (spare tire)"), S("roof", "车顶（行李架 / 行李箱）", "Roof (rack / cargo box)"), S("engine_bay", "引擎舱", "Engine bay")] },
];
