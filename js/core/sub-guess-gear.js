/* 装备（耐用品）和房屋耗材里新拆的小类的名称识别规则（2026-11-29）。格式和 sub-guess.js 的 RULES 一样：
 * [从哪些分类来（null = 家居耐用品之间互相调整）, 正则, 新分类, 新小类]。放在 RULES 里家居耐用品那一段的最前面，
 * 因为「Shoe Rack」会先被通用的「鞋 → 鞋靴」抢走、「Mattress 隔尿垫」会先被「床垫 → 床架床垫」抢走。
 * 正则只用 PostgreSQL 也认的写法（迁移 115 原样用 ~*）。 */
export const GEAR_RULES = [
  // 厨具餐具
  [["gear_kitchen"], "保温杯|水杯|水壶|保温壶|thermos|tumbler|water bottle|food jar|funtainer|lunch box|饭盒|便当盒|bento", "gear_kitchen", "水杯保温"],
  [["gear_kitchen", "gear_baby"], "淘米|rice washer|strainer|colander|peeler|削皮|grater|刨丝|sealing ring|硅胶圈|密封圈", "gear_kitchen", "厨房小工具"],
  [["gear_kitchen"], "保鲜盒|food container|snack container|meal prep|密封盒", "gear_kitchen", "保鲜盒"],
  [["gear_kitchen"], "筷|碗|盘|勺|叉|chopstick|spoon|bowl|plate|dinnerware", "gear_kitchen", "餐具碗盘"],
  // 家用电器、数码
  [null, "吹风机|hair dryer|blow dryer|电动牙刷|electric toothbrush|剃须刀|electric shaver|卷发棒|直发|straightener|curling iron", "gear_appliance", "个护电器"],
  [["gear_appliance"], "bug zapper|防蚊|mosquito|驱蚊", "house_pest", "驱蚊"],
  [["gear_appliance"], "加湿器|humidifier|净化器|air purifier", "gear_appliance", "空调取暖"],
  [null, "smart ?watch|手表|手环|fitbit|apple watch|garmin|穿戴", "gear_digital", "智能穿戴"],
  [null, "headphone|耳机|earbuds|airpods", "gear_digital", "耳机音响"],
  // 安全应急（2026-11-29.14 新大类）：报警器、灭火器、保险箱、应急包、手电应急灯。放在智能家居、相机前面：烟雾报警器不是智能家居，手电筒不是电子产品
  [null, "烟雾报警|烟感|一氧化碳|漏水传感|水浸|报警器|smoke (alarm|detector)|carbon monoxide|co alarm|co detector|leak sensor|leak detector", "gear_safety", "报警器"],
  [null, "灭火器|灭火毯|fire extinguisher|fire blanket", "gear_safety", "灭火器"],
  [null, "保险箱|保险柜|防火箱|防火袋|fireproof (safe|box|bag|chest)|home safe|document safe|lock ?box", "gear_safety", "保险箱"],
  [null, "应急包|应急箱|避难包|逃生|救生毯|emergency kit|go bag|escape ladder|emergency blanket|survival kit", "gear_safety", "应急包"],
  [null, "手电筒|应急灯|头灯|手摇收音机|flashlight|headlamp|lantern|emergency light|hand crank radio|weather radio", "gear_safety", "手电应急灯"],
  // 户外庭院（新大类）：庭院家具、烧烤炉、遮阳伞、火盆、太阳能灯。「charcoal / bbq」单独出现是燃料（季节与庭院），所以烧烤炉要求带 grill / 烤架
  [null, "烧烤炉|烤肉架|烧烤架|bbq grill|barbecue grill|gas grill|charcoal grill|pellet grill|smoker grill|blackstone|griddle|grill cover", "gear_outdoor", "烧烤炉"],
  [null, "遮阳伞|庭院伞|遮阳帆|凉亭|patio umbrella|market umbrella|gazebo|shade sail", "gear_outdoor", "遮阳伞"],
  [null, "火盆|庭院取暖|fire pit|patio heater|chiminea", "gear_outdoor", "户外取暖"],
  [null, "太阳能灯|庭院灯|地灯|景观灯|solar light|landscape light|path light|flood light|motion light", "gear_outdoor", "户外灯具"],
  [null, "庭院桌|庭院椅|庭院家具|庭院沙发|露台家具|户外桌椅|吊床|patio (set|table|chair|furniture|sofa)|outdoor (chair|table|sofa|furniture|dining)|adirondack|hammock", "gear_outdoor", "庭院家具"],
  // 安防摄像头、门铃：能搬走的买来先记数量放哪（已装好要保养的用设备档案）；放在「相机」前面，免得 security camera 被当成相机
  [null, "摄像头|监控|门铃|doorbell|security cam|surveillance", "gear_digital", "智能家居"],
  [null, "摄影机|摄像机|照相机|相机|camcorder|dslr|mirrorless|gopro|camera", "gear_digital", "相机"],
  [null, "手机壳|手机膜|手机支架|钢化膜|phone case|phone stand|phone holder|screen protector", "gear_digital", "手机配件"],
  [null, "手机|iphone|smartphone|cell ?phone|mobile phone|android phone", "gear_digital", "手机"],
  // 家具、家纺、装饰收纳
  [null, "(solar|outdoor|patio|户外|庭院|太阳能).*(string light|灯串|串灯|fairy light)|(string light|灯串|串灯).*(outdoor|patio|solar|户外|庭院|太阳能)", "gear_outdoor", "户外灯具"],   // 2026-11-30.5：户外 / 太阳能灯串归户外庭院（室内灯串仍是家具 · 灯具）
  [null, "string light|灯串|串灯|fairy light|led strip|灯带", "gear_furniture", "灯具"],
  [null, "电视柜|梳妆台|tv stand|vanity|console table", "gear_furniture", "柜子床头柜"],
  [null, "隔尿垫|mattress protector|mattress pad|waterproof mattress|床笠|床上用品", "gear_home", "床品被褥"],
  [null, "鞋架|鞋柜|shoe rack|shoe organizer|shoe bench|门垫|door mat|玄关|entryway", "gear_decor", "鞋架门厅"],
  [null, "衣夹|衣服夹|clothes ?pin", "gear_decor", "晾晒·浴室收纳"],
  [null, "垃圾桶|废纸篓|trash ?can|garbage ?can|waste ?basket|waste ?bin", "gear_decor", "垃圾桶回收桶"],   // 桶本身是耐用品；垃圾袋是纸品清洁 · 厨房耗材
  // 婴童、玩具、学习
  [["gear_baby"], "指甲剪|nail clipper|nail care|婴儿(剪|梳)|baby (brush|comb)", "gear_baby", "护理工具"],
  [["gear_toys", "gear_study"], "water gun|水枪|泡泡机|frisbee|飞盘|trampoline|滑板车", "gear_toys", "户外玩具"],
  [["gear_toys", "gear_study"], "water reveal|magic canvas|水写布|painting|paint by|coloring|colouring|涂色|绘画|craft kit|art kit|sticker", "gear_toys", "手工绘画"],
  [["gear_study"], "dry erase marker|marker|geometry set|protractor|compass set|白板笔|马克笔", "study", "文具"],
  [["gear_study"], "whiteboard|白板|黑板|chalkboard", "gear_study", "学习用品"],
  // 工具、园艺、运动
  [["gear_tools"], "双面胶|胶带|胶水|tape|glue|adhesive", "house_repair", "修补材料"],
  [["gear_tools"], "grabber|reacher|垃圾抓|猴钩|hook|plier|wrench|螺丝刀|screwdriver|hammer|锤|扳手|钳", "gear_tools", "手动工具"],
  [["gear_garden"], "fence|围栏|netting|拦网|trellis|栅栏", "gear_garden", "围栏防护"],
  // 2026-11-29.13：北美独栋常见的缺口（清洁工具、防护用品、铲雪）。手动拖把归清洁工具；电动 / 蒸汽的拖地机仍在 清洁电器（sub-guess.js）
  [["gear_tools", "gear_appliance", "gear_home"], "扫把|扫帚|簸箕|拖把|拖布|马桶刷|清洁刷|水桶|broom|dustpan|squeegee|plunger|toilet brush|scrub brush|mop bucket|flat mop|spin mop|string mop|dust mop", "gear_tools", "清洁工具"],
  [["gear_tools"], "手套|护目镜|口罩|耳塞|安全帽|护膝|gloves|goggles|respirator|ear ?plugs|hard hat|safety glasses|knee pads?", "gear_tools", "防护用品"],
  [["gear_tools", "gear_garden"], "铲雪|雪铲|吹雪机|冰铲|snow shovel|snow blower|snow thrower|ice chopper|roof rake", "gear_garden", "铲雪除冰"],
  [["gear_travel"], "bike rack|自行车(停放|架)|bicycle|helmet|头盔", "gear_travel", "自行车"],
  [["gear_travel"], "篮网|basketball|篮球|soccer|足球|badminton|羽毛球|racket|yoga|瑜伽|dumbbell|哑铃|跳绳", "gear_travel", "运动器材"],
  // 房屋耗材
  [["house_repair", "gear_tools", "study"], "扎带|束线|zip ?ties?|cable ?ties?", "house_repair", "螺丝五金"],
  [["house_water"], "花洒|shower head|showerhead|水龙头|faucet|起泡器", "house_water", "花洒水龙头"],
  // 2026-11-29.13：水管配件、马桶水箱配件、烧烤燃料、庭院耗材、车用滤芯电瓶、应急备用（正则只写具体的词，免得炉子空滤、花园软管被误判）
  [["house_water", "house_repair"], "马桶水箱|水箱配件|翻板|进水阀|flapper|fill valve|toilet tank|toilet repair", "house_water", "马桶水箱配件"],
  [["house_water", "house_repair"], "进水管|生料带|堵头|排水塞|水管配件|teflon tape|plumber|supply line|washer hose|p-trap|pipe fitting", "house_water", "水管配件"],
  [["house_season", "house_repair", "house_safety"], "烧烤燃料|烧烤木炭|丙烷|煤球|引火|propane|charcoal|briquette|lighter fluid|wood pellet", "house_season", "烧烤燃料"],
  [["house_season", "house_repair"], "覆盖物|除草剂|庭院垃圾袋|混合油|割草机汽油|汽油罐|mulch|weed killer|herbicide|yard waste|2-cycle|gas can", "house_season", "庭院耗材"],
  [["house_car"], "防冻液|刹车油|antifreeze|coolant|brake fluid", "house_car", "油液"],
  [["house_car"], "车内空调滤芯|汽车空调滤芯|发动机空滤|电瓶|蓄电池|汽车电池|cabin air filter|cabin filter|engine air filter|car battery", "house_car", "滤芯电瓶"],
  [["house_safety", "house_repair"], "蜡烛|火柴|应急饮水|荧光棒|candle|glow stick|emergency water|emergency food|waterproof match", "house_safety", "应急备用"],
  // 门：门本身、已装好的把手 / 锁是固定装置（设备档案）；买来换的零件才是房屋耗材
  [["house_repair", "house_water", "house_safety"], "门把手|门锁|门框|door ?knob|doorknob|door ?handle|deadbolt|lockset|door frame", "house_repair", "替换零件"],
  [["house_repair", "house_water", "house_safety"], "合页|铰链|hinge", "house_repair", "螺丝五金"],
  [["house_pest"], "ant killer|杀蚁|杀虫|roach|蟑螂|insect killer|wasp|hornet", "house_pest", "防虫诱饵"],
];
