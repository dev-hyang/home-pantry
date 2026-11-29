// 生成 supabase/migrations/115_category_subs.sql：已有物品按名称补小类 / 搬到更合适的分类（规则只有一份：js/core/sub-guess.js）。
// 用法（在 home-pantry 目录）：node scripts/gen-115.mjs
// 只动「没有小类」的物品，以及药品健康里旧的 常备药 / 急救护理（里面有鱼油、洗鼻器）。换了分类的打上 cat_check（首页「请确认分类」），原来的写进 cat_prev。
import { writeFileSync } from "node:fs";
import { RULES, DURABLE_FROM } from "../js/core/sub-guess.js";

const q = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const arr = (a) => (a ? `array[${a.map(q).join(", ")}]` : "null");
const rules = RULES.filter(([, , cat]) => cat);   // 例外规则（cat = null）在 SQL 里不需要：没命中就不动
const values = rules.map(([from, re, cat, sub], i) => `    (${i + 1}, ${arr(from)}, ${q(re)}, ${q(cat)}, ${q(sub)})`).join(",\n");

const sql = `-- 115 分类小类补全（2026-11-29，docs/design-categories.md「小类展开」）：新增了药品健康、个人护理、装备等一批小类（data.js / data/house.js）。
-- 这里把已有物品里「没有小类」的，以及药品健康里旧的 常备药 / 急救护理，按名称搬到新小类。规则表和 js/core/sub-guess.js 是同一份（由 scripts/gen-115.mjs 生成，别手改）。
--   · 换了分类的（尿布桶袋、体温计、洗碗液、浴缸清洁剂……）：打上 cat_check（首页「请确认分类」一件件确认），原来的「分类/小类」记在 cat_prev，可以改回去；
--     连着的花费、采购清单（还是旧分类的）跟着换。
--   · 只换小类的：直接换，不打标记。猜不到的不动。
-- 只跑一次（表注释记着），重复跑不会把确认过的再改回去。前置：070。不删任何数据。
do $$
begin
  if exists (select 1 from pg_catalog.pg_description d join pg_catalog.pg_class c on c.oid = d.objoid
              where c.relname = 'items' and d.objsubid = 0 and d.description like '%subs 115 done%') then return; end if;

  create temporary table _r (ord int, from_cats text[], re text, cat text, sub text) on commit drop;
  insert into _r values
${values};

  create temporary table _m on commit drop as
  select distinct on (i.id) i.id, i.category as old_cat, i.subcategory as old_sub, r.cat, r.sub
    from public.items i
    join _r r on (case when r.from_cats is null then i.category = any(${arr(DURABLE_FROM)}) else i.category = any(r.from_cats) end)
             and i.name ~* r.re
   where i.subcategory is null or (i.category = 'health' and i.subcategory in ('急救护理', '常备药'))
   order by i.id, r.ord;
  delete from _m where cat = old_cat and sub is not distinct from old_sub;

  update public.purchases p set category = m.cat from _m m where p.item_id = m.id and m.cat <> m.old_cat and p.category = m.old_cat;
  update public.shopping_list s set category = m.cat from _m m where s.item_id = m.id and m.cat <> m.old_cat and s.category = m.old_cat;

  update public.items i set
      cat_prev = case when m.cat <> m.old_cat then m.old_cat || '/' || coalesce(m.old_sub, '') else i.cat_prev end,
      cat_check = case when m.cat <> m.old_cat then true else i.cat_check end,
      category = m.cat, subcategory = m.sub
    from _m m where i.id = m.id;

  execute format('comment on table public.items is %L', coalesce(obj_description('public.items'::regclass, 'pg_class'), '') || '; subs 115 done');
end $$;
`;
writeFileSync(new URL("../supabase/migrations/115_category_subs.sql", import.meta.url), sql);
console.log(`115_category_subs.sql: ${rules.length} rules`);
