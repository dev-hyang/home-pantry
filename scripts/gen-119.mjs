// 生成 supabase/migrations/119_pantry_regroup.sql + 119_preview.sql，并把迁移合并进 supabase/schema.sql（名称规则只有一份：js/core/sub-guess.js）。
// 用法（在 home-pantry 目录）：node scripts/gen-119.mjs
// 2026-11-30.7 日常消耗品重整：「粮油干货」拆成 米面主食 / 调味油酱 / 罐头腌渍 / 煲汤干货，蔬菜细分，豆制品 → 肉蛋奶豆，药品小类合并改名……
//   A. 按旧小类一一对应（不用确认）：dry/调味品 → condiment/调味品 等，换大类也不打标记；
//   B. 按名称判断（先于 A，同一件物品 B 优先）：薯芋、开边莲、红枣桂圆等跨大类的打「请确认分类」标记（cat_check），原来的 分类/小类 记在 cat_prev；
//   连着的花费、采购清单（还是旧分类的）跟着换。只跑一次（表注释记着）。前置：118。不删任何数据。
import { readFileSync, writeFileSync } from "node:fs";
import { RULES } from "../js/core/sub-guess.js";

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const reOf = (cat, sub) => RULES.filter(([, , c, s]) => c === cat && s === sub).map(([, re]) => re).join("|");
const VEG = { 根茎薯芋: reOf("fresh", "根茎薯芋"), 叶菜: reOf("fresh", "叶菜"), 葱姜蒜香草: reOf("fresh", "葱姜蒜香草"), 瓜茄果菜: reOf("fresh", "瓜茄果菜") };

/** A：[旧大类, 旧小类, 新大类, 新小类] */
const A = [
  ["dry", "罐头", "canned", "罐头"], ["dry", "干货菌菇", "soup_dry", "菌菇木耳"], ["dry", "食用油", "condiment", "食用油"], ["dry", "调味品", "condiment", "调味品"],
  ["dry", "果酱蜂蜜", "condiment", "果酱蜂蜜"], ["dry", "烘焙原料", "dry", "面粉烘焙"],
  ["fresh", "菌菇", "fresh", "新鲜菌菇"], ["fresh", "豆制品", "meat_dairy", "豆制品"], ["fresh", "面包烘焙", "dry", "面包饼皮"], ["fresh", "泡菜腌渍", "canned", "泡菜腌渍"],
  ["snacks", "饼干糖果", "snacks", "饼干糕点"], ["snacks", "巧克力", "snacks", "糖果巧克力"],
  ["health", "常备药", "health", "退烧止痛"], ["health", "维生素营养", "health", "维生素保健"], ["health", "保健品", "health", "维生素保健"],
];
const EMPTY = "(i.subcategory is null or i.subcategory = '')";
/** B：[说明, where 条件（items i），新大类, 新小类, 打标记] —— 优先级从高到低；SQL 里先插入的赢（on conflict do nothing） */
const B = [
  ["蔬菜里的椰子 → 水果", `i.category = 'fresh' and (i.subcategory = '蔬菜' or ${EMPTY}) and i.name ~* '椰子'`, "fresh", "水果", false],
  ["米面杂粮里的薯芋 → 蔬果 · 根茎薯芋", `i.category = 'dry' and i.subcategory = '米面杂粮' and i.name ~* '紫薯|芋头|红薯|山药|地瓜|甘薯|土豆'`, "fresh", "根茎薯芋", true],
  ["米面杂粮里的开边莲 / 莲子 → 煲汤干货 · 汤料药材", `i.category = 'dry' and i.subcategory = '米面杂粮' and i.name ~* '开边莲|莲子'`, "soup_dry", "汤料药材", true],
  ["米面杂粮里的麦片 → 早餐谷物", `i.category = 'dry' and i.subcategory = '米面杂粮' and i.name ~* '燕麦片|麦片|granola|cereal|oatmeal|cheerios'`, "dry", "早餐谷物", false],
  ["零食里的红枣桂圆枸杞 → 煲汤干货 · 滋补干果", `i.category = 'snacks' and i.subcategory = '坚果果干' and i.name ~* '红枣|干枣|灰枣|蜜枣|桂圆|龙眼|枸杞'`, "soup_dry", "滋补干果", true],
  ["蜂蜜 → 调味油酱 · 果酱蜂蜜", `i.category = 'dry' and i.subcategory = '调味品' and i.name ~* '蜂蜜|honey'`, "condiment", "果酱蜂蜜", false],
  ["糖果软糖 → 零食 · 糖果巧克力", `i.category = 'snacks' and i.subcategory = '饼干糖果' and i.name ~* '糖|gummy|fruit snack|candy'`, "snacks", "糖果巧克力", false],
  ["肉蛋奶里没小类的豆腐干 → 豆制品", `i.category = 'meat_dairy' and ${EMPTY} and i.name ~* '豆腐|豆干'`, "meat_dairy", "豆制品", false],
  ["唇膏 → 个人护理 · 护肤", `i.category = 'personal_care' and i.subcategory = '口腔护理' and i.name ~* '唇膏|lip'`, "personal_care", "护肤", false],
  ["冷冻肉禽 / 水产里的饺子包子 → 速冻面点", `i.category = 'frozen' and i.subcategory in ('冷冻肉禽', '冷冻水产') and i.name ~* '饺|馄饨|包子|馒头|汤圆'`, "frozen", "速冻面点", false],
  // 蔬菜细分：根茎 → 叶菜 → 葱姜蒜香草 → 瓜茄果菜 → 其他蔬菜
  ...Object.entries(VEG).map(([sub, re]) => [`蔬菜 → 蔬果 · ${sub}`, `i.category = 'fresh' and (i.subcategory = '蔬菜' or ${EMPTY}) and i.name ~* ${q(re)}`, "fresh", sub, false]),
  ["其余蔬菜 → 蔬果 · 其他蔬菜", `i.category = 'fresh' and (i.subcategory = '蔬菜' or ${EMPTY})`, "fresh", "其他蔬菜", false],
];

const bSql = B.map(([why, where, cat, sub, flag]) => `  -- B：${why}\n  insert into _m select i.id, i.name, i.category, i.subcategory, ${q(cat)}, ${q(sub)}, ${flag} from public.items i where ${where} on conflict (id) do nothing;`).join("\n");
const aVals = A.map(([oc, os, c, s]) => `      (${q(oc)}, ${q(os)}, ${q(c)}, ${q(s)})`).join(",\n");
const aSql = `  -- A：按旧小类一一对应\n  insert into _m select i.id, i.name, i.category, i.subcategory, v.cat, v.sub, false from public.items i
    join (values\n${aVals}\n    ) as v(oc, os, cat, sub) on i.category = v.oc and i.subcategory = v.os on conflict (id) do nothing;`;
const tmp = `  create temporary table _m (id uuid primary key, name text, old_cat text, old_sub text, cat text, sub text, flag boolean) on commit drop;`;

const head = `-- 119 日常消耗品重整（2026-11-30.7）：「粮油干货」拆成 米面主食 / 调味油酱 / 罐头腌渍 / 煲汤干货（新大类 id：condiment / canned / soup_dry；dry 留给米面主食），
-- 蔬菜细分成 叶菜 / 瓜茄果菜 / 根茎薯芋 / 葱姜蒜香草 / 其他蔬菜，豆制品 → 肉蛋奶豆，面包 → 米面主食，泡菜 → 罐头腌渍，药品「常备药」改叫「退烧止痛」、维生素和保健品合并。
-- 名称规则和 js/core/sub-guess.js 是同一份（由 scripts/gen-119.mjs 生成，别手改）。
--   · A 按旧小类一一对应的，换了大类也不打标记；B 按名称判断、跨大类的（薯芋、开边莲、红枣桂圆）打 cat_check（首页「请确认分类」），原来的 分类/小类 记在 cat_prev，可以改回去。
--   · 连着的花费、采购清单（还是旧分类的）跟着换。只跑一次（表注释记着）。先跑 119_preview.sql 看会动哪些（只读）。前置：118。不删任何数据。
`;
const body = `do $$
begin
  if exists (select 1 from pg_catalog.pg_description d join pg_catalog.pg_class c on c.oid = d.objoid
              where c.relname = 'items' and d.objsubid = 0 and d.description like '%regroup 119 done%') then return; end if;

${tmp}
${bSql}
${aSql}
  delete from _m where cat = old_cat and sub is not distinct from old_sub;

  update public.purchases p set category = m.cat from _m m where p.item_id = m.id and m.cat <> m.old_cat and p.category = m.old_cat;
  update public.shopping_list s set category = m.cat from _m m where s.item_id = m.id and m.cat <> m.old_cat and s.category = m.old_cat;

  update public.items i set
      cat_prev = case when m.flag and m.cat <> m.old_cat then m.old_cat || '/' || coalesce(m.old_sub, '') else i.cat_prev end,
      cat_check = case when m.flag and m.cat <> m.old_cat then true else i.cat_check end,
      category = m.cat, subcategory = m.sub
    from _m m where i.id = m.id;

  execute format('comment on table public.items is %L', coalesce(obj_description('public.items'::regclass, 'pg_class'), '') || '; regroup 119 done');
end $$;
`;
const preview = `-- 119 预览（只读，不改任何数据）：列出 119_pantry_regroup.sql 会搬动的物品。
do $$ begin end $$;
`;
// 预览用临时表也不能（只读查询里不建表）：用 CTE 链复刻 B → A 的优先顺序
const cte = [...B.map(([why, where, cat, sub, flag], n) => `b${n} as (select i.id, i.name, i.category as old_cat, i.subcategory as old_sub, ${q(cat)} as cat, ${q(sub)} as sub, ${flag} as flag, ${n} as pri from public.items i where ${where})`),
  `a as (select i.id, i.name, i.category as old_cat, i.subcategory as old_sub, v.cat, v.sub, false as flag, ${B.length} as pri from public.items i join (values\n${aVals}\n    ) as v(oc, os, cat, sub) on i.category = v.oc and i.subcategory = v.os)`,
  `allm as (${B.map((_, n) => `select * from b${n}`).join(" union all ")} union all select * from a)`,
  `m as (select distinct on (id) * from allm order by id, pri)`].join(",\n");
const previewSql = `-- 119 预览（只读，不改任何数据）：列出 119_pantry_regroup.sql 会搬动的物品；「类型」= 换大类（打请确认标记 / 不打标记）或只换小类。
with ${cte}
select m.name as "物品", m.old_cat || ' / ' || coalesce(nullif(m.old_sub, ''), '（无小类）') as "现在", m.cat || ' / ' || m.sub as "会改成",
       case when m.cat = m.old_cat then '只换小类' when m.flag then '换大类 · 打「请确认分类」' else '换大类 · 不打标记' end as "类型"
  from m where not (m.cat = m.old_cat and m.sub is not distinct from m.old_sub)
 order by 4, 3, 1;
`;
void preview;
writeFileSync(new URL("../supabase/migrations/119_pantry_regroup.sql", import.meta.url), head + body);
writeFileSync(new URL("../supabase/migrations/119_preview.sql", import.meta.url), previewSql);

const schemaUrl = new URL("../supabase/schema.sql", import.meta.url);
let s = readFileSync(schemaUrl, "utf8");
const nl = s.includes("\r\n") ? "\r\n" : "\n";
const listLine = "--   119  119：日常消耗品重整——粮油干货拆成 米面主食 / 调味油酱 / 罐头腌渍 / 煲汤干货，蔬菜细分，豆制品等搬家（规则同 js/core/sub-guess.js，scripts/gen-119.mjs 生成）";
if (!s.includes("--   119  119：")) s = s.replace(/(--   118  118：[^\r\n]*\r?\n)/, (m) => m + listLine + nl);
const mark = "-- ───────────── 迁移 119：日常消耗品重整 ─────────────";
const at = s.indexOf(mark); if (at >= 0) s = s.slice(0, at).replace(/\s+$/, "") + nl;
s = s.replace(/\s+$/, "") + nl + nl + mark + nl + (head + body).replace(/\r?\n/g, nl);
writeFileSync(schemaUrl, s);
console.log(`119: ${B.length} 条按名称、${A.length} 条按旧小类 → migrations/119_pantry_regroup.sql, 119_preview.sql, schema.sql`);
