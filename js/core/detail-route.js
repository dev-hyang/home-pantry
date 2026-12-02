/* 「详情页 / 表单页」的网址判断（纯函数，不碰页面，方便测试）。
 *  - 物品、设备、账单、一次性账单：独立 section（FORM_SECTIONS）
 *  - 花费、收入：同一个 section 下带 ?view= / ?form= / ?add= 的网址（isSubDetail），和清单共用 routeKey */
export const FORM_SECTIONS = new Set(["item", "asset", "bill", "otbill"]);
export const isFormSection = (r) => FORM_SECTIONS.has(r?.section);

const SUB_PARAMS = { spend: ["view", "form", "add"], income: ["view", "form"] };
export const isSubDetail = (r) => r?.section === "bills" && (SUB_PARAMS[r.sub] || []).some((k) => r.q?.get(k));

export const isDetailRoute = (r) => isFormSection(r) || isSubDetail(r);

/** 换页时要不要保留清单已加载的行（不回到第一页）：
 *  从表单页回来、进详情 / 表单页（清单还要回来）、从花费 / 收入详情回到原清单（subBack）都保留；
 *  其余（换页面、改筛选钻取）照旧回到第一页。 */
export const keepListPages = (prev, next, subBack = false) => isFormSection(prev) || isDetailRoute(next) || !!subBack;
