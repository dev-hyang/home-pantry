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
  // 安防摄像头、门铃、烟雾 / 一氧化碳报警器：能搬走的买来先记数量放哪（已装好要保养的用设备档案）；放在「相机」前面，免得 security camera 被当成相机
  [null, "摄像头|监控|门铃|doorbell|security cam|surveillance|烟雾报警|烟感|一氧化碳|smoke (alarm|detector)|carbon monoxide|co alarm|co detector", "gear_digital", "智能家居"],
  [null, "摄影机|摄像机|照相机|相机|camcorder|dslr|mirrorless|gopro|camera", "gear_digital", "相机"],
  [null, "手机壳|手机膜|手机支架|钢化膜|phone case|phone stand|phone holder|screen protector", "gear_digital", "手机配件"],
  [null, "手机|iphone|smartphone|cell ?phone|mobile phone|android phone", "gear_digital", "手机"],
  // 家具、家纺、装饰收纳
  [null, "string light|灯串|串灯|fairy light|led strip|灯带", "gear_furniture", "灯具"],
  [null, "电视柜|梳妆台|tv stand|vanity|console table", "gear_furniture", "柜子床头柜"],
  [null, "隔尿垫|mattress protector|mattress pad|waterproof mattress|床笠|床上用品", "gear_home", "床品被褥"],
  [null, "鞋架|鞋柜|shoe rack|shoe organizer|shoe bench|门垫|door mat|玄关|entryway", "gear_decor", "鞋架门厅"],
  [null, "衣夹|衣服夹|clothes ?pin", "gear_decor", "晾晒·浴室收纳"],
  [null, "垃圾桶|废纸篓|trash ?can|garbage ?can|waste ?basket|waste ?bin", "gear_decor", "收纳箱"],   // 桶本身是耐用品；垃圾袋是纸品清洁 · 厨房耗材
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
  [["gear_travel"], "bike rack|自行车(停放|架)|bicycle|helmet|头盔", "gear_travel", "自行车"],
  [["gear_travel"], "篮网|basketball|篮球|soccer|足球|badminton|羽毛球|racket|yoga|瑜伽|dumbbell|哑铃|跳绳", "gear_travel", "运动器材"],
  // 房屋耗材
  [["house_repair", "gear_tools", "study"], "扎带|束线|zip ?ties?|cable ?ties?", "house_repair", "螺丝五金"],
  [["house_water"], "花洒|shower head|showerhead|水龙头|faucet|起泡器", "house_water", "花洒水龙头"],
  // 门：门本身、已装好的把手 / 锁是固定装置（设备档案）；买来换的零件才是房屋耗材
  [["house_repair", "house_water", "house_safety"], "门把手|门锁|门框|door ?knob|doorknob|door ?handle|deadbolt|lockset|door frame", "house_repair", "替换零件"],
  [["house_repair", "house_water", "house_safety"], "合页|铰链|hinge", "house_repair", "螺丝五金"],
  [["house_pest"], "ant killer|杀蚁|杀虫|roach|蟑螂|insect killer|wasp|hornet", "house_pest", "防虫诱饵"],
];
