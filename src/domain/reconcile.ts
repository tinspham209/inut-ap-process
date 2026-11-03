import {
  validatePaidCards,
  type PaidCardInput,
  type PaidCardIssue,
  type ArchivedPaidCard,
} from "./paid-card.js";
import { createReportRange, isInReportRange, type ReportRange } from "./report-range.js";

export type ReconciliationFailureCode =
  | "INVALID_PAID_CARD_DATA"
  | "ARCHIVED_PAID_CARD"
  | "TOTAL_OVERFLOW"
  | "CATEGORY_TOTAL_MISMATCH";

export type ReconciliationResult =
  | {
      ok: true;
      month: string;
      start: string;
      end: string;
      asOf: string;
      totalCardCount: number;
      noInvoiceCardCount: number;
      noInvoiceSpentVnd: number;
      totalSpentVnd: number;
      cashSpentVnd: number;
      bankTransferSpentVnd: number;
      spentByExpenseType: Array<{
        expenseType: string;
        spentVnd: number;
      }>;
    }
  | {
      ok: false;
      code: ReconciliationFailureCode;
      issues: PaidCardIssue[];
      archivedPaidCards: ArchivedPaidCard[];
    };

const MAX_SAFE_TOTAL = BigInt(Number.MAX_SAFE_INTEGER);

export function reconcilePaidCards(
  cards: readonly PaidCardInput[],
  paidListId: string,
  asOf: Date,
  expenseTypeOrder: readonly string[],
  range: ReportRange = createReportRange(asOf)!,
): ReconciliationResult {
  const orderedExpenseTypes = [
    ...new Set(expenseTypeOrder.map((expenseType) => expenseType.trim())),
  ];
  const allowedExpenseTypes = new Set(orderedExpenseTypes);
  const validation = validatePaidCards(
    cards,
    paidListId,
    asOf,
    allowedExpenseTypes,
  );

  if (validation.archivedPaidCards.length > 0) {
    return {
      ok: false,
      code: "ARCHIVED_PAID_CARD",
      issues: validation.issues,
      archivedPaidCards: validation.archivedPaidCards,
    };
  }
  if (validation.issues.length > 0) {
    return {
      ok: false,
      code: "INVALID_PAID_CARD_DATA",
      issues: validation.issues,
      archivedPaidCards: [],
    };
  }

  let cashSpentVnd = 0n;
  let bankTransferSpentVnd = 0n;
  let totalCardCount = 0;
  let noInvoiceCardCount = 0;
  let noInvoiceSpentVnd = 0n;
  const categoryTotals = new Map<string, bigint>();
  for (const card of validation.validCards) {
    if (!isInReportRange(new Date(card.fields.paidAt), range)) {
      continue;
    }
    const amount = BigInt(card.fields.amountVnd);
    totalCardCount += 1;
    if (card.labels.some((label) => label.name === "NO_INVOICE")) {
      noInvoiceCardCount += 1;
      noInvoiceSpentVnd += amount;
    }
    const expenseType = card.fields.expenseType.trim();
    categoryTotals.set(
      expenseType,
      (categoryTotals.get(expenseType) ?? 0n) + amount,
    );
    if (card.fields.paymentMethod === "Tiền mặt") {
      cashSpentVnd += amount;
    } else {
      bankTransferSpentVnd += amount;
    }
  }

  const totalSpentVnd = cashSpentVnd + bankTransferSpentVnd;
  const categoryTotalVnd = [...categoryTotals.values()].reduce(
    (sum, amount) => sum + amount,
    0n,
  );
  if (
    cashSpentVnd > MAX_SAFE_TOTAL ||
    bankTransferSpentVnd > MAX_SAFE_TOTAL ||
    totalSpentVnd > MAX_SAFE_TOTAL ||
    categoryTotalVnd > MAX_SAFE_TOTAL ||
    noInvoiceSpentVnd > MAX_SAFE_TOTAL ||
    !Number.isSafeInteger(totalCardCount) ||
    !Number.isSafeInteger(noInvoiceCardCount)
  ) {
    return {
      ok: false,
      code: "TOTAL_OVERFLOW",
      issues: [],
      archivedPaidCards: [],
    };
  }
  if (categoryTotalVnd !== totalSpentVnd) {
    return {
      ok: false,
      code: "CATEGORY_TOTAL_MISMATCH",
      issues: [],
      archivedPaidCards: [],
    };
  }

  return {
    ok: true,
    month: range.month,
    start: range.start,
    end: range.end,
    asOf: asOf.toISOString(),
    totalCardCount,
    noInvoiceCardCount,
    noInvoiceSpentVnd: Number(noInvoiceSpentVnd),
    totalSpentVnd: Number(totalSpentVnd),
    cashSpentVnd: Number(cashSpentVnd),
    bankTransferSpentVnd: Number(bankTransferSpentVnd),
    spentByExpenseType: orderedExpenseTypes.flatMap((expenseType) => {
      const spentVnd = categoryTotals.get(expenseType) ?? 0n;
      return spentVnd > 0n
        ? [{ expenseType, spentVnd: Number(spentVnd) }]
        : [];
    }),
  };
}
