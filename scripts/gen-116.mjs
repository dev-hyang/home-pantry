// 生成 supabase/migrations/116_category_subs2.sql + 116_preview.sql，并把迁移合并进 supabase/schema.sql（规则只有一份：js/core/sub-guess.js）。
// 用法（在 home-pantry 目录）：node scripts/gen-116.mjs
// 范围（2026-11-29.12–.14 新增的小类 / 大类）：只用「目标是新小类 / 新大类」的规则；只动「没有小类」的物品，
// 以及下面 MOVABLE 里列的几个「容易放错」的 分类/小类（浴室垃圾桶在 收纳箱、烟雾报警器在 智能家居、手套在 手动工具、手动拖把在 清洁电器…）。
// 换了分类的打上 cat_check（首页「请确认分类」），原来的 分类/小类 记在 cat_prev；只换小类的直接换。不删任何数据。
import { readFileSync, writeFileSync } from "node:fs";
import { RULES, DURABLE_FROM } from "../js/core/sub-guess.js";

const NEW_TARGETS = new Set([
  "gear_digital/手机", "gear_digital/手机配件", "gear_digital/相机", "gear_digital/智能家居",
  "gear_decor/垃圾桶回收桶", "gear_tools/清洁工具", "gear_tools/防护用品", "gear_garden/铲雪除冰",
  "gear_safety/*", "gear_outdoor/*",
  "house_water/马桶水箱配件", "house_water/水管配件", "house_season/烧烤燃料", "house_season/庭院耗材",
  "house_car/滤芯电瓶", "house_car/油液", "house_safety/应急备用", "house_repair/替换零件", "house_repair/螺丝五金",
]);
const MOVABLE = [["gear_decor", "收纳箱"], ["gear_decor", "摆件"], ["gear_digital", "智能家居"], ["gear_digital", "手机配件"], ["gear_tools", "手动工具"], ["gear_appliance", "清洁电器"]];

const q = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const arr = (a) => (a ? `array[${a.map(q).join(", ")}]` : "null");
const rules = RULES.filter(([, , cat, sub]) => cat && (NEW_TARGETS.has(`${cat}/${sub}`) || NEW_TARGETS.has(`${cat}/*`)));
const values = rules.map(([from, re, cat, sub], i) => `    (${i + 1}, ${arr(from)}, ${q(re)}, ${q(cat)}, ${q(sub)})`).join(",\n");
const movable = MOVABLE.map(([c, s]) => `(${q(c)}, ${q(s)})`).join(", ");
const matchSql = (indent) => `${indent}select distinct on (i.id) i.id, i.name, i.category as old_cat, i.subcategory as old_sub, r.cat, r.sub
${indent}  from public.items i
${indent}  join _r r on (case when r.from_cats is null then i.category = any(${arr(DURABLE_FROM)}) else i.category = any(r.from_cats) end)
${indent}           and i.name ~* r.re
${indent} where i.subcategory is null or (i.category, i.subcategory) in (${movable})
${indent} order by i.id, r.ord`;

const body = `do $$
begin
  if exists (select 1 from pg_catalog.pg_description d join pg_catalog.pg_class c on c.oid = d.objoid
              where c.relname = 'items' and d.objsubid = 0 and d.description like '%subs 116 done%') then return; end if;

  create temporary table _r (ord int, from_cats text[], re text, cat text, sub text) on commit drop;
  insert into _r values
${values};

  create temporary table _m on commit drop as
${matchSql("  ")};
  delete from _m where cat = old_cat and sub is not distinct from old_sub;

  update public.purchases p set category = m.cat from _m m where p.item_id = m.id and m.cat <> m.old_cat and p.category = m.old_cat;
  update public.shopping_list s set category = m.cat from _m m where s.item_id = m.id and m.cat <> m.old_cat and s.category = m.old_cat;

  update public.items i set
      cat_prev = case when m.cat <> m.old_cat then m.old_cat || '/' || coalesce(m.old_sub, '') else i.cat_prev end,
      cat_check = case when m.cat <> m.old_cat then true else i.cat_check end,
      category = m.cat, subcategory = m.sub
    from _m m where i.id = m.id;

  execute format('comment on table public.items is %L', coalesce(obj_description('public.items'::regclass, 'pg_class'), '') || '; subs 116 done');
end $$;
`;
const head = `-- 116 分类小类补全 2（2026-11-29.12–.14）：新增了 数码电子 · 手机，以及 清洁工具、防护用品、铲雪除冰、垃圾桶回收桶、水管配件、烧烤燃料、应急备用
-- 等小类，和 安全应急、户外庭院 两个大类（data.js / data/house.js）。这里把已有物品按名称搬过去。规则表和 js/core/sub-guess.js 是同一份
-- （由 scripts/gen-116.mjs 生成，别手改）。
--   · 只动「没有小类」的物品，以及几个容易放错的 分类/小类：收纳箱、摆件、智能家居、手机配件、手动工具、清洁电器。
--   · 换了分类的（烟雾报警器：智能家居 → 安全应急……）：打上 cat_check（首页「请确认分类」一件件确认），原来的「分类/小类」记在 cat_prev，
--     可以改回去；连着的花费、采购清单（还是旧分类的）跟着换。只换小类的（浴室垃圾桶：收纳箱 → 垃圾桶回收桶）直接换，不打标记。
-- 先跑 116_preview.sql 看会动哪些（只读）。只跑一次（表注释记着）。前置：115。不删任何数据。
`;
const preview = `-- 116 预览（只读，不改任何数据）：列出 116_category_subs2.sql 会搬动的物品，没有结果 = 什么都不会动。
with _r(ord, from_cats, re, cat, sub) as (values
${values}
), _m as (
${matchSql("  ")}
)
select m.name as "物品", coalesce(m.old_cat, '') || ' / ' || coalesce(m.old_sub, '（无小类）') as "现在", m.cat || ' / ' || m.sub as "会改成",
       case when m.cat <> m.old_cat then '换大类（打「请确认分类」）' else '只换小类' end as "类型"
  from _m m
 where not (m.cat = m.old_cat and m.sub is not distinct from m.old_sub)
 order by 4, 3, 1;
`;
writeFileSync(new URL("../supabase/migrations/116_category_subs2.sql", import.meta.url), head + body);
writeFileSync(new URL("../supabase/migrations/116_preview.sql", import.meta.url), preview);

// 合并进 supabase/schema.sql：头部清单加一行、末尾加（或替换）一段
const schemaUrl = new URL("../supabase/schema.sql", import.meta.url);
let s = readFileSync(schemaUrl, "utf8");
const nl = s.includes("\r\n") ? "\r\n" : "\n";
const listLine = "--   116  116：分类小类补全 2——手机、清洁工具、垃圾桶回收桶、水管配件等新小类和 安全应急 / 户外庭院 两个新大类，已有物品按名称搬过去（规则同 js/core/sub-guess.js，scripts/gen-116.mjs 生成）";
if (!s.includes("--   116  116：")) s = s.replace(/(--   115  115：[^\r\n]*\r?\n)/, (m) => m + listLine + nl);
const mark = "-- ───────────── 迁移 116：分类小类补全 2 ─────────────";
const at = s.indexOf(mark); if (at >= 0) s = s.slice(0, at).replace(/\s+$/, "") + nl;
s = s.replace(/\s+$/, "") + nl + nl + mark + nl + (head + body).replace(/\r?\n/g, nl);
writeFileSync(schemaUrl, s);
console.log(`116: ${rules.length} rules → migrations/116_category_subs2.sql, 116_preview.sql, schema.sql`);
