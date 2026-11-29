// 生成 /pantry-orders 技能用的分类表：把 data.js / data/house.js 里的分类（id、名称、小类）和 cat-hints.js 的说明整理成一张表，
// 技能给每个商品行填 cat / sub 时照着挑。改了分类或说明后重新跑一次，别手改输出。
// 用法（在 home-pantry 目录）：node scripts/gen-skill-categories.mjs [输出文件，默认 ~/.claude/skills/pantry-orders/categories.md]
import "../tests/_dom-stub.mjs";
import "../tests/_win-stub.mjs";
import vm from "node:vm";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { CAT_HINTS } from "../js/core/cat-hints.js";

const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["data.js", "data/house.js"]) vm.runInContext(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), ctx, { filename: f });
const SPACE = { pantry: "日常消耗品（会用完）", house: "汽车房屋消耗品（会用完）", gear: "家居耐用品（买一次用很久）" };
const rows = [];
for (const sp of ["pantry", "house", "gear"]) {
  rows.push(`\n## ${SPACE[sp]}\n\n| cat（id） | 名称 | sub（小类，只能从这里选） | 说明（这类放什么、别的去哪） |\n|---|---|---|---|`);
  for (const c of ctx.CATEGORIES.filter((x) => x.space === sp)) rows.push(`| ${c.id} | ${c.name} | ${(c.subs || []).join("、")} | ${(CAT_HINTS[c.id] || "").replace(/\|/g, "/")} |`);
}
const out = `# 爱家小助手分类表（由 home-pantry/scripts/gen-skill-categories.mjs 生成，别手改）

给订单 JSON 的每个**商品行**填 \`cat\`（上表的 id）和 \`sub\`（该分类的小类，原样照抄）。判断顺序：先看是**会用完的消耗品**还是**买一次用很久的耐用品**，再看给谁 / 放哪用。
没把握就**不填**（整个 cat / sub 都不要写，导入时会按名称再猜一次，确认页里还能改）；\`sub\` 不确定可以只填 \`cat\`。税费、运费等 fee 行不填。
${rows.join("\n")}
`;
const target = process.argv[2] || join(homedir(), ".claude", "skills", "pantry-orders", "categories.md");
writeFileSync(target, out);
console.log(`${target}: ${ctx.CATEGORIES.length} 个分类`);
