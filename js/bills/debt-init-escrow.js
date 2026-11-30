/* 初始 Escrow：把一笔账单缴费标成「开户存进 Escrow 的钱」（不是月供、不占一期），或取消标记。
 * 标记 = 这笔缴费的借贷流水 type 改成 escrow、金额全算 Escrow；摊还引擎看到就跳过它，期数和余额随之重算。 */
import { Store } from "../core/store.js";
import { num, uid } from "../core/util.js";
import { state } from "../core/state.js";
import { billOfDebt, debtTxns, normTxn, r2 } from "./debt-logic-common.js";
import { resplitDebt } from "./debt-split-logic.js";
import { spendChanged } from "../core/spend-data.js";

const reload = async () => { state.debtTxns = (await Store.listDebtTxns()).map(normTxn); spendChanged(); };
/** 标记：这一笔缴费 = 初始 Escrow。原来拆出的本金那行花费删掉（整笔都是 Escrow，没有本金） */
export async function markInitEscrow(d, paymentId) {
  const bill = billOfDebt(d); if (!bill) return;
  const p = (await Store.listPaymentsOfBill(bill.id)).find((x) => x.id === paymentId); if (!p) return;
  const old = debtTxns().find((x) => x.bill_payment_id === paymentId), total = r2(num(p.amount) + num(p.late_fee));
  if (old?.purchase_id) await Store.deletePurchases([old.purchase_id]);
  await Store.upsertDebtTxns([{ id: old?.id || uid(), debt_id: d.id, txn_date: p.paid_on, type: "escrow", principal_amount: 0, interest_amount: 0, fee_amount: 0, escrow_amount: total, total,
    bill_payment_id: p.id, purchase_id: null, income_record_id: null, income_repayment_id: null, split_source: "manual", notes: old?.notes || null, extra_principal: 0 }]);
  await reload();
  await resplitDebt(d, { onlyChanged: true });
}
/** 取消标记：删掉这条流水，重新按摊还表拆（会按日期对到对应的一期） */
export async function unmarkInitEscrow(d, paymentId) {
  const x = debtTxns().find((y) => y.bill_payment_id === paymentId && y.type === "escrow"); if (!x) return;
  await Store.deleteDebtTxns([x.id]);
  await reload();
  await resplitDebt(d, { onlyChanged: true });
}
