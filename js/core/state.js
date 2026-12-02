
export const state = {
  route: { section: "today", sub: null, id: null, q: new URLSearchParams() },
  prevRoute: null,                     // 进入物品编辑页之前所在的页面，用于“返回”
  listReturn: null,                    // 进花费 / 收入详情或表单之前的清单页：返回时恢复位置、保留已加载的行
  prevHash: null,                     // 进入表单页之前的网址：枢纽页“返回”直接跳回去
  houseProfile: null,                  // 房屋资料（第一期：房型、材料、设施）
  houseEnabled: (() => { try { return localStorage.getItem("hmh-house-off") !== "1"; } catch { return true; } })(),
  gearEnabled: (() => { try { return localStorage.getItem("hmh-gear-off") !== "1"; } catch { return true; } })(),
  billsEnabled: (() => { try { return localStorage.getItem("hmh-bills-off") !== "1"; } catch { return true; } })(),
  items: [], logs: [], shopping: [], members: [],   // 花费不在浏览器里整表存（迁移 057）：统计读聚合、明细分页、其余按需查
  assets: [], maintLogs: [], seasonalDone: [], places: [],   // places = 房间与点位（迁移 120）  // 第二期：设备档案、保养记录、季节任务完成记录
  assetsEnriched: [],
  properties: [], propertyId: null,            // 多房产：当前查看的房产（房屋资料、设备、季节任务按它过滤）
  houseProfiles: {},                           // 全部房产的房屋资料 { property_id: profile }（提醒总线要看所有房产）
  today: (() => { try { return JSON.parse(localStorage.getItem("hmh-today") || "{}"); } catch { return {}; } })(),   // 首页偏好：{ mode: severity|property, mine, focus }
  bills: [], billPayments: [], billsEnriched: [],   // 账单 B1
  debts: [], debtTxns: [], debtsOk: false, debtsErr: "", debtUi: {},   // 借贷（迁移 058）
  balances: [], valuations: [], nwSnapshots: [], nwOk: false, nwErr: "", nwUi: {},   // 净资产（迁移 059）：余额历史、估值历史、每月快照
  assetFilter: { q: "", type: "all", service: "all", warranty: "all", loc: "all", sort: "alert" },   // 设备保养页的搜索与筛选
  billsFilter: { property: "all", cat: "all", autopay: "all", channel: "all", q: "", sort: "category" },
  ovFilter: { range: "m", asset: "all", group: "asset" },   // 财务 → 账单概览（bills/overview-views.js）：范围记在本机，资产每次进来回到全部
  allFilter: { q: "", range: "all", asset: "all", type: "all", cat: "all", status: "all", pay: "all", sort: "due" },   // 财务 → 全部账单（bills/all-views.js）
  payFilter: { bill: "all", year: "all", status: "all", sort: "new" },   // 缴费记录的筛选与排序（服务器分页，读到的页在 bills/views.js 的 payList）
  shopFilter: { st: "open", cat: "all", q: "", sort: "mode" },                             // 购物车的筛选与排序
  dealQ: "",                                // 交易页搜索框里的字（事项 / 进展记录）
  dealFilter: "all", dealStage: "all", dealActFilter: "all",   // 时间线：完成情况 / 阶段（计划、对比）；实际：进展记录 / 勾选完成
  dealSort: (() => { try { return localStorage.getItem("hmh-deal-sort") === "asc" ? "asc" : "desc"; } catch { return "desc"; } })(),   // 时间线排序：desc 由近及远（默认）/ asc 由远及近                                                               // 交易清单：全部 / 未完成 / 逾期 / 必须
  tasksOnlyUndone: false,                                                          // 季节任务：只看未完成
  editProperty: null,                          // 设置页：正在编辑的房产 id（"new" = 新建）
  deleteProperty: null,                        // 设置页：正在确认彻底删除的已归档房产 id
  deals: [], dealDone: [],                     // 房产交易（买入 / 卖出 / 退租）与清单完成记录
  assess: [], assessItems: [],   // 周期性账单的特别摊派 + 付款计划（迁移 080）
  plans: [], planCands: [], planOffers: [], planEdit: null,   // 买卖计划（迁移 078）
  dealClosing: { heads: [], items: [], off: false, loaded: false, loading: false },   // 交易的 Closing statement 明细（迁移 122；打开那一页才读）
  dealOverrides: [], dealCustom: [], dealEvents: [],   // 交易清单：模板任务的应完成日期调整、自定义事项、实际发生的事（进展记录）
  pendingMembers: [],                          // 家主看到的加入申请（等批准）
  dealEventEdit: null, dealAi: {}, dealAiBusy: false,   // 进展记录：正在编辑的 { deal, id, key }；AI 对照分析的结果
  dealTaskEdit: null,                          // 交易清单：正在编辑的事项 { deal, key } 或新建 { deal, key: "", stage }
  dealView: (() => { try { const v = localStorage.getItem("hmh-deal-view"); return v === "timeline" ? "plan" : ["plan", "actual", "compare"].includes(v) ? v : "list"; } catch { return "list"; } })(),   // 交易页视图：list 清单 / plan 计划 / actual 实际 / compare 对比
  closeoutDeal: null,                       // 交易页：退出向导对应哪一笔交易（同时有买入和卖出时用）
  closeout: null,                           // 交易页：退出向导是否展开
  quickEdit: false,                    // 首页：快捷操作编辑模式
  quickAdd: false,                     // 首页：正在添加自定义快捷操作
  tasksYM: null,                       // 季节任务页当前查看的年月 "YYYY-MM"（null = 本月）
  customSeasonal: [],                  // 自定义季节任务（每年重复 / 一次性，按房产）
  seasonForm: null,                    // 正在编辑的自定义任务 { id } 或新建 { id: null }
  incomes: [],                                 // 成员收入：家主是全家，其他人只有自己的一行
  incomePrompt: false,                         // 刚改了收入：问家主要不要重新生成预算
  budget: null,                                // 预算设置：{ income_amount, income_period, savings_pct, cat_budgets }
  shopAdvice: null,                            // 购物车：刚加入的带预估金额的项目的预算提示
  spendEdit: null,                             // 花费记录：正在就地编辑的那一笔 id
  spendSel: null,                              // 花费记录：多选删除模式下选中的 id 集合（null = 不在多选）
  spendFilter: { q: "", cat: "all", nat: "all", prop: "all", store: "all", stores: null, grp: null, amt: "all", amin: "", amax: "", year: "all", mon: "all", months: null, dmax: null, batch: null, dpre: "all", dfrom: "", dto: "", sort: "new" },   // 花费记录的搜索、筛选、排序（服务器分页，读到的页在 stats/views.js 的 spendList）
  stats: { months: (() => { try { return localStorage.getItem("hmh-fin-range") || "m"; } catch { return "m"; } })(), month: null, itemId: null, exCap: (() => { try { return localStorage.getItem("hmh-fin-excap") !== "0"; } catch { return true; } })(), exInv: (() => { try { return localStorage.getItem("hmh-fin-exinv") !== "0"; } catch { return true; } })(), node: null, byTrip: false, storeL1: "all" },   // 花费统计：时间范围、月份、排除资本性 / 投资、分类页选中的节点、旅行按行程、商店页的一级分类
  filter: { space: "pantry", cat: "all", sub: "all", q: "", status: "all", loc: "all", owner: "all", ownerScope: false, added: "all", addKind: "all", aud: "all", sort: "default" },   // 库存清单：空间、分类、关键词、状态、存放位置
  locForm: null,                               // 设置 → 存放位置：正在新建 / 重命名的位置 { id?, name, grp, replaces?, oldName? }
  skipAutosave: false,                         // 点了取消 / 保存 / 删除后离开表单页：不自动保存
  tabReset: null,                              // 刚手动点了哪个底部页签：进入后恢复该页签的默认筛选
  diet: localStorage.getItem("hmh-diet") || "general",
  mealShift: 0,
  user: null, household: null, households: [], displayName: "我",
  loginMode: "email", phonePending: null,   // 登录页：邮箱 / 手机号 / 邀请码；已发送验证码的手机号
  cards: [], cardPick: { cat: "grocery", amount: "", abroad: false, merchant: "" },
  people: [], personEdit: null, personMerge: null, medBills: [], medPayments: [], medEnriched: [], medFilter: { q: "", kind: "all", patient: "all", provider: "all", status: "all", year: "all", property: "all" }, medYear: null,   // 医疗账单（事件型账单）
  pending: {},                              // 读得慢、先放过去的表（maint / seasonal / payments / logs）：true = 还在后台读
  pendingJoin: null,                        // 邀请码直接进入：匿名登录成功后要加入的 { code, name }
  lastAlertCount: null,
};

export const STATUS = {
  out:  { label: "缺货",     cls: "b-out",  rank: 0 },
  low:  { label: "少货",     cls: "b-low",  rank: 1 },
  soon: { label: "即将告罄", cls: "b-soon", rank: 2 },
  ok:   { label: "充足",     cls: "b-ok",   rank: 3 },
};
