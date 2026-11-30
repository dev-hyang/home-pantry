/* 家庭成员的头像（emoji）：按类别 + 性别选，大人 / 孩子 / 宠物；没填性别就用中性的。
   family-people、医疗账单、一次性账单的选人下拉都用这一个，别各写各的。 */
export const avatarOf = (p) => {
  if (!p) return "🧑";
  const g = p.gender;
  if (p.kind === "pet") return "🐾";
  if (p.kind === "child") return g === "female" ? "👧" : g === "male" ? "👦" : "🧒";
  return g === "female" ? "👩" : g === "male" ? "👨" : "🧑";
};
