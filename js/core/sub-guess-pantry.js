/* 日常储备（药品健康、个人护理、纸品清洁、母婴耗材、宠物、食品里新拆的小类）的名称识别规则（2026-11-29）。
 * 格式、规则和 sub-guess.js 的 RULES 一样：[从哪些分类来, 正则, 新分类, 新小类]；同一组里先具体后笼统，第一条命中的算；
 * 正则只用 PostgreSQL 也认的写法（迁移 115 原样用 ~*）。sub-guess.js 把这几组放在 RULES 里合适的位置。
 * 为什么个人护理、药品健康放在食品规则前面：面霜（cream）、鱼油（鱼）、维生素水这类名字会被食品规则抢先认走。 */
export const w = (...words) => words.map((x) => `(^|[^a-z])${x}([^a-z]|$)`).join("|");
const PC = ["personal_care"], HL = ["health"], HLP = ["health", "personal_care", "gear_baby", "baby"];

/** 个人护理：先防晒、彩妆、护肤，再洗发沐浴等 */
export const PERSONAL_RULES = [
  [PC, "nasal gel|saline nasal|鼻腔凝胶", "health", "感冒过敏"],   // 鼻腔保湿凝胶：名字里常带「防晒霜」之类的别名，先挑出来
  [PC, "防晒|sunscreen|sunblock|spf", "personal_care", "防晒"],
  [PC, "彩妆|眼影|口红|唇膏|睫毛|眉笔|眉粉|粉底|遮瑕|腮红|卸妆|makeup|eyeshadow|lipstick|mascara|eyebrow|foundation|concealer|blush", "personal_care", "彩妆"],
  [PC, "面霜|面膜|精华|眼霜|爽肤|化妆水|润肤|保湿|护手霜|身体乳|洗面奶|马鲁拉|face cream|facial|serum|lotion|moisturi|retinol|hyaluron|niacinamide|cleanser|toner|body butter|hand cream|marula", "personal_care", "护肤"],
  [PC, "牙膏|牙刷|漱口|牙线|口腔|toothpaste|toothbrush|mouthwash|floss", "personal_care", "口腔护理"],
  [PC, "剃须|刮胡|剃刀|脱毛|染发|发胶|发蜡|razor|shav|depilat|hair dye|hair gel|hair spray", "personal_care", "剃须美发"],
  [PC, "卫生巾|卫生棉|棉条|护垫|tampon|sanitary|panty liner", "personal_care", "卫生用品"],
  [PC, "洗发|沐浴|护发|润发|shampoo|conditioner|body wash|shower gel", "personal_care", "洗发沐浴"],
];

/** 药品健康：器具 → 保健品 → 维生素 → 处方药 → 外用药 → 肠胃 → 感冒过敏 → 急救 → 常备药（其余常见退烧止痛） */
export const HEALTH_RULES = [
  [HLP, "洗鼻|鼻腔冲洗|sinus rinse|neti pot|nasal wash|nasal rinse|nasal irrigat|体温计|额温|耳温|forehead|infrared thermom|non-contact thermom|口罩|n95|kn95|surgical mask|血压计|血糖仪|血氧|oximeter|blood pressure|雾化|nebulizer|吸鼻器|nasal aspirator|检测试纸|test strips|covid test", "health", "护理器具"],
  [HL, "鱼油|fish oil|omega|益生菌|probiotic|褪黑素|melatonin|蛋白粉|protein powder|胶原蛋白|collagen|辅酶|coq10|叶黄素|lutein|葡萄糖胺|glucosamine|灵芝|人参|蜂胶|螺旋藻|spirulina|elderberry|接骨木", "health", "维生素保健"],
  [HL, "维生素|vitamin|钙片|钙镁|calcium (pill|tablet|chew|supplement)|zinc|锌片|叶酸|folic|magnesium|multivitamin|d3|b12|supplement", "health", "维生素保健"],
  [HL, "处方|prescription|(^|[^a-z])rx([^a-z]|$)", "health", "处方药"],
  [HL, "药膏|软膏|痔疮|hemorrhoid|ointment|hydrocortisone|贴布|膏药|撒隆巴斯|salonpas|眼药水|eye drops|ear drops|滴耳|止痒|antifungal|lidocaine|icy hot|tiger balm|红花油|消炎", "health", "外用药"],
  [HL, "开塞露|glycerin|suppositor|止泻|泻药|胃药|健胃|消化|antacid|tums|pepto|imodium|laxative|miralax|simethicone|gas-x|mylanta|omeprazole|pepcid|famotidine|oral rehydration|pedialyte|电解质", "health", "肠胃"],
  [HL, "感冒|咳嗽|止咳|喉糖|润喉|鼻塞|鼻喷|抗过敏|过敏药|cold medicine|cold & flu|cough|lozenge|decongest|antihistamin|allergy relief|zyrtec|claritin|benadryl|cetirizine|loratadine|mucinex|nasal spray|sudafed|dayquil|nyquil|theraflu", "health", "感冒过敏"],
  [HL, "创可贴|纱布|碘伏|酒精棉|棉签|绷带|冰袋|热敷|医用胶带|bandage|band-aid|gauze|first aid|antiseptic|cotton swab|ice pack|heating pad|neosporin|bacitracin", "health", "急救护理"],
  [HL, "退烧|止痛|布洛芬|对乙酰氨基酚|泰诺|tylenol|advil|motrin|ibuprofen|acetaminophen|aspirin|naproxen|aleve|fever|pain relie", "health", "退烧止痛"],
];

/** 纸品清洁里新拆的：洗碗、一次性餐具、洗衣机清洁；母婴、宠物 */
export const HOME_RULES = [
  [["daily", "personal_care", "gear_baby"], "洗洁精|洗碗|dish soap|dishwash|dish detergent|dishwasher", "daily", "洗碗用品"],
  [["daily"], "hot tub|浴缸水疗|spa filter", "house_water", "浴缸水疗"],
  [["daily"], "一次性|纸盘|纸杯|塑料杯|塑料叉|paper plate|paper cup|plastic cup|plastic fork|disposable|cutlery", "daily", "一次性餐具"],
  [["baby", "gear_baby"], "防溢乳垫|储奶|乳头霜|nursing pad|breast ?milk|lansinoh", "baby", "哺乳耗材"],
  [["baby", "gear_baby"], "尿布桶|diaper genie|pail", "baby", "尿布桶袋"],
  [["baby", "gear_baby"], "aquaphor|护臀|婴儿(乳液|洗发|沐浴|润肤)|diaper cream|desitin|baby (lotion|wash|shampoo|oil|powder)", "baby", "婴儿洗护"],
  [["pet"], "驱虫|跳蚤|flea|tick|dewormer|heartworm|nexgard|frontline", "pet", "保健驱虫"],
  [["pet"], "猫砂|尿垫|litter|pee pad", "pet", "猫砂尿垫"],
  [["pet"], "猫粮|狗粮|dog food|cat food|kibble", "pet", "主粮"],
];

/** 文具耗材里的打印纸墨、美术用品、手工材料（2026-11-29）；扎带归房屋耗材的螺丝五金（sub-guess-gear.js） */
export const STUDY_RULES = [
  [["study"], "毛线|针织(线|材料|套装|工具)|织毛衣|钩针|棒针|编织|刺绣|绣线|布料|串珠|珠子|毛毡|胶枪|热熔胶|扭扭棒|手工材料|yarn|knitting (kit|needle)|crochet|bead|felt|glue gun|pipe cleaner|craft supply", "study", "手工材料"],
  [["study"], "墨盒|墨水|硒鼓|打印纸|复印纸|ink cartridge|printer ink|toner|printer paper|copy paper|a4 paper", "study", "打印纸墨"],
  [["study"], "颜料|水彩|画笔|蜡笔|彩铅|涂色本|卡纸|折纸|watercolor|acrylic paint|tempera|paint ?brush|crayon|colored pencil|coloring book|cardstock|construction paper|origami", "study", "美术用品"],
];

/** 食品里新拆的小类：要放在调味品 / 饮用水 / 奶酪黄油 / 饼干糖果 / 肉禽 / 米面杂粮 之前 */
export const FOOD_EXTRA = (FOOD) => [
  // 煲汤干货（2026-11-30.7，广府煲汤）：先海味，再药材，再干果，最后菌菇木耳；放在最前面，免得「五指毛桃」被水果、「虾米」被水产抢走
  [FOOD, "瑶柱|干贝|虾米|海米|虾皮|鱿鱼干|墨鱼干|海带|紫菜|花胶|鱼胶|海参|蚝豉|dried scallop|dried shrimp|dried squid|kelp|laver|fish maw", "soup_dry", "海味干货"],
  [FOOD, "党参|淮山|怀山|玉竹|五指毛桃|北芪|黄芪|沙参|茯苓|陈皮|芡实|莲子|开边莲|百合|川贝|当归|川芎|熟地|杜仲|石斛|天麻|粉葛|葛根|扁豆|白术|罗汉果|无花果干|lotus seed|dried lily|astragalus|ginseng|poria|goji", "soup_dry", "汤料药材"],
  [FOOD, "红枣|干枣|灰枣|蜜枣|黑枣|桂圆|龙眼|枸杞|杞子|jujube|longan|red date", "soup_dry", "滋补干果"],
  [FOOD, "干香菇|香菇干|木耳|银耳|雪耳|竹荪|羊肚菌|干货|dried mushroom|dried shiitake|wood ear", "soup_dry", "菌菇木耳"],
  [FOOD, "椰子水|椰汁|coconut water", "drink", "果汁汽水"],
  [FOOD, "肉干|牛肉干|猪肉脯|海苔|jerky|seaweed snack|nori", "snacks", "肉干海苔"],
  [FOOD, "蜜饯|西梅|椰枣|prune|dried fruit|dates|medjool", "snacks", "坚果果干"],
  [FOOD, "麦片|谷物圈|玉米片|燕麦片|cereal|granola|cheerios|oatmeal", "dry", "早餐谷物"],
  [FOOD, "果酱|苹果酱|花生酱|榛子酱|蜂蜜|糖浆|枫糖|jam|jelly|peanut butter|nutella|honey|syrup|applesauce", "condiment", "果酱蜂蜜"],
  [FOOD, "泡菜|腌菜|榨菜|酸菜|酱菜|腐乳|kimchi|pickle|sauerkraut", "canned", "泡菜腌渍"],
  [FOOD, `培根|火腿|香肠|肉肠|热狗|腊肠|腊肉|午餐肉|bacon|sausage|hot ?dog|salami|pepperoni|deli meat|${w("ham")}`, "meat_dairy", "加工肉品"],
  [FOOD, "薯片|爆米花|膨化|虾片|chips|pretzel|popcorn|puffs|cheetos|doritos", "snacks", "膨化薯片"],
];
export const FROZEN_EXTRA = [
  [["frozen"], "披萨|pizza|薯条|fries|nugget|便当|burrito|lasagna|waffle|华夫|ready meal|entree", "frozen", "冷冻成品餐"],
];
