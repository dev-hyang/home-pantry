/* 按店名找商店：Photon 是模糊搜索，名字对不上的去掉（店名去掉空格、标点后包含所填的字，或所填的每个词都出现）；全对不上时保留原结果。不引用别的模块，测试可以直接加载 */
const squash = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9\u3040-\u9fff]+/g, "");
export function nameHits(rows, q) {
  const k = squash(q), words = String(q || "").toLowerCase().split(/\s+/).map(squash).filter(Boolean);
  const hit = rows.filter((x) => { const nm = squash(x.name); return (k && nm.includes(k)) || (words.length && words.every((w) => nm.includes(w))); });
  return hit.length ? hit : rows;
}
