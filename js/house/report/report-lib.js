/* 验房报告导入：发给 AI 之前的整理（去个人信息、按页分块）、提示词、识别结果的整理。纯函数，不碰页面 / 网络，方便测试。
 *  · 个人信息（买家姓名、检查员联系方式、街道地址）在本机先去掉再发；PDF 本身不上传。
 *  · 材料 / 设施 / 设备类型的 id 由调用方按房屋数据传进来（ctx），AI 只能从里面选，不认识的丢掉。 */

const ADDRESS = /\b\d{1,6}\s+[A-Za-z0-9.' ]{2,40}?\s(?:Ln|Lane|St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Ct|Court|Blvd|Boulevard|Way|Pl|Place|Cir|Circle|Ter|Terrace|Pkwy|Parkway)\b\.?(?:,?\s*[A-Za-z .]+,?\s*[A-Z]{2}\.?\s*\d{5}(?:-\d{4})?)?/g;
const PERSONAL_LINE = /prepared for|^\s*inspector\s*:|e-?mail\s*:|phone|tel\s*:|@[\w-]+\.|licen[sc]e\s*#?/i;

/** 去个人信息：整行删掉「为谁准备 / 检查员 / 邮箱 / 电话」，街道地址换成 [address] */
export function redact(text) {
  return String(text || "").split("\n").filter((l) => !PERSONAL_LINE.test(l)).join("\n").replace(ADDRESS, "[address]").replace(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g, "[phone]");
}

/** 按页攒成块（每块不超过 maxChars，每页前加 [p.N]）；一页就超长也单独成块，不拆页 */
export function chunkPages(pages, maxChars = 14000) {
  const chunks = []; let cur = null;
  for (const p of pages) {
    const body = redact(p.text);
    if (!body.trim()) continue;
    const piece = `[p.${p.n}]\n${body}\n`;
    if (cur && cur.text.length + piece.length > maxChars) { chunks.push(cur); cur = null; }
    cur ||= { from: p.n, to: p.n, text: "" };
    cur.text += piece; cur.to = p.n;
  }
  if (cur) chunks.push(cur);
  return chunks;
}

const EQUIP = { type: "id from the list or null", name: "short display name", brand: null, model: null, serial: null, manufacture_year: null, location: "short phrase, e.g. basement / exterior / kitchen", detail: "capacity, size, fuel, refrigerant … one short line, or null", condition: "ok|issue|unknown", issue: "the defect or recommendation if any, else null", page: 0 };
export const SHAPE = {
  house: { year_built: null, facts: [{ field: "roof|exterior|flooring|features", id: "an id from the list", quote: "the exact words copied from the text that prove it" }], notes: ["short facts that fit no field"], page: 0 },
  emergency: { gas_main: "where the main gas valve is, or null", water_main: null, panel: "where the electrical panel is (add the amp rating), or null", sump: null, notes: null, page: 0 },
  equipment: [EQUIP],
};

/** 提示词；ctx = { roofs, exteriors, floorings, features, types:[{id,name}] }，lang = "zh" | "en"（说明文字用哪种语言写） */
export function chunkPrompt(ctx, lang = "zh") {
  const ids = (a) => a.join(", "), types = ctx.types.map((x) => `${x.id}=${x.name}`).join(", ");
  return [
    "Text of a home INSPECTION REPORT (a few pages, each starting with [p.N]). Personal details were already removed.",
    "Extract ONLY facts stated in this text. Never guess; use null when it is not stated. Report each fact's page number as the N of the nearest [p.N] above it.",
    `house.facts = what the house HAS, each with an id and a verbatim quote copied from the text that states it. field roof: one of ${ids(ctx.roofs)}. field exterior (the WALL COVERING / siding only; not frame construction, foundation, patio or porch) from: ${ids(ctx.exteriors)}. field flooring from: ${ids(ctx.floorings)}. field features (furnace, central AC, heat pump, sump pump, basement, fireplace, deck, garage, security …) from: ${ids(ctx.features)}.`,
    "Only add a fact when the text states it in so many words (a quote that contains the word, e.g. 'Vinyl siding', 'Ceramic tile', 'Asphalt shingles'). Never infer from a section title, a chimney, or a related item. Leave it out if unsure; most chunks will have few facts.",
    "house.year_built = the age of home / year built if stated. house.notes = other useful facts (insulation type and depth, window type, counter material, attic access…) as short strings.",
    "emergency = where shutoffs and the panel are, only if stated. Keep each to one short phrase.",
    `equipment = every appliance / mechanical system that has its own entry (furnace, AC condenser, water heater, dishwasher, disposal, microwave, range / cooktop, refrigerator, washer, dryer, garage door opener, sump pump, electrical panel, thermostat, roof, gutters, deck …). type = the best id from: ${types}; null if none fits.`,
    "brand / model / serial / manufacture_year only when printed (for example 'Comfort Maker 2019' → brand Comfort Maker, manufacture_year 2019). condition = issue when the report flags a defect, repair, replacement, leak or something not working; then put it in issue. ok when it says it worked or is fine.",
    `Write detail, issue and notes in ${lang === "en" ? "English" : "Simplified Chinese"}. Do not copy person names, addresses or phone numbers.`,
    "Return exactly: " + JSON.stringify(SHAPE),
  ].join("\n");
}

const str = (v, n = 120) => { const s = noMark(v).replace(/\s+/g, " ").trim(); return s && !/^(null|n\/a|none|unknown)$/i.test(s) ? s.slice(0, n) : null; };
const yearOf = (v, min, max) => { const n = parseInt(String(v ?? "").match(/\d{4}/)?.[0], 10); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
const pick = (list, allowed) => [...new Set((Array.isArray(list) ? list : []).filter((x) => allowed.includes(x)))];
const pageOf = (v, chunk) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 && n < 1000 && (!chunk || (n >= chunk.from && n <= chunk.to)) ? n : null; };
const flat = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ");
/** 引用在这一块文字里的位置 → 它所在的页（最近的 [p.N] 标记）；找不到返回 null（= 引用不是原文，丢掉） */
export function quotePage(text, quote) {
  const q = flat(quote).trim(); if (q.length < 4) return null;
  const hay = flat(text), at = hay.indexOf(q); if (at < 0) return null;
  const marks = [...hay.slice(0, at + 1).matchAll(/\[p\.(\d+)\]/g)];
  return marks.length ? +marks[marks.length - 1][1] : null;
}
const noMark = (v) => String(v ?? "").replace(/\s*\[p\.\d+\]/g, "");

/** 一块的识别结果整理：id 只认 ctx 里有的；年份校验；房屋事实必须带「原文引用」且引用真的出现在这一块文字里，页码由引用的位置算出（不信 AI 报的页码）。
 *  opts.chunk = { from, to, text }：给了就做引用和页码校验；没给（测试）就不校验。 */
export function tidyFindings(raw, ctx, { chunk = null, now = new Date().getFullYear() } = {}) {
  const h = raw?.house || {}, e = raw?.emergency || {}, ids = ctx.types.map((x) => x.id);
  const allowed = { roof: ctx.roofs, exterior: ctx.exteriors, flooring: ctx.floorings, features: ctx.features };
  const house = { year_built: yearOf(h.year_built, 1800, now), roof: null, exterior: [], flooring: [], features: [], evidence: {}, notes: (Array.isArray(h.notes) ? h.notes : []).map((x) => str(x, 140)).filter(Boolean), page: null };
  for (const f of Array.isArray(h.facts) ? h.facts : []) {
    if (!allowed[f?.field]?.includes(f.id)) continue;
    const quote = str(f.quote, 160), page = chunk ? quotePage(chunk.text, quote) : pageOf(f.page);
    if (chunk && page == null) continue;   // 引用不是原文 = AI 编的，丢掉
    if (f.field === "roof") { house.roof ??= f.id; house.evidence["roof:" + f.id] = { quote, page }; continue; }
    if (!house[f.field].includes(f.id)) house[f.field].push(f.id);
    house.evidence[`${f.field}:${f.id}`] = { quote, page };
  }
  const equipment = (Array.isArray(raw?.equipment) ? raw.equipment : []).map((x) => ({
    type: ids.includes(x?.type) ? x.type : null, name: str(x?.name, 60), brand: str(x?.brand, 40), model: str(x?.model, 60), serial: str(x?.serial, 60),
    manufacture_year: yearOf(x?.manufacture_year, 1950, now), location: str(x?.location, 40), detail: str(x?.detail, 100),
    issue: x?.condition === "issue" ? str(x?.issue, 160) : null, page: pageOf(x?.page, chunk) })).filter((x) => x.name || x.type);
  return {
    house,
    emergency: Object.fromEntries([...["gas_main", "water_main", "panel", "sump", "notes"].map((k) => [k, str(e[k], 100)]), ["page", pageOf(e.page, chunk)]]),
    equipment,
  };
}

/** 各块合并：房屋资料取第一个有值的、列表求并集；设备按类型合并（同类型多台、没有类型的按名字分开） */
export function mergeFindings(list) {
  const out = { house: { year_built: null, roof: null, exterior: [], flooring: [], features: [], evidence: {}, notes: [], page: null }, emergency: {}, equipment: [] };
  for (const f of list) {
    const h = f.house; out.house.year_built ??= h.year_built; out.house.roof ??= h.roof; out.house.page ??= h.page; Object.assign(out.house.evidence, h.evidence);
    for (const k of ["exterior", "flooring", "features", "notes"]) out.house[k] = [...new Set([...out.house[k], ...h[k]])];
    for (const [k, v] of Object.entries(f.emergency)) if (v != null) out.emergency[k] ??= v;
    for (const x of f.equipment) {
      const same = out.equipment.find((y) => (x.type ? y.type === x.type && !fixture(x.type) : !y.type && y.name === x.name));
      if (!same) { out.equipment.push({ ...x }); continue; }
      for (const [k, v] of Object.entries(x)) if (v != null && same[k] == null) same[k] = v;
      if (x.issue && same.issue && !same.issue.includes(x.issue)) same.issue = `${same.issue}; ${x.issue}`.slice(0, 200);
    }
  }
  return out;
}
const FIXTURE = new Set(["toilet", "faucet_shower", "doors", "windows", "outlets", "bathtub"]);
const fixture = (type) => FIXTURE.has(type);
