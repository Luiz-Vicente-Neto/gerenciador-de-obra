import { formatDateBR } from "@/lib/utils";
import { EXPENSE_CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/domain/templates";
import { getExpensePaidAmount, getExpensePendingAmount } from "@/lib/domain/finance";
import type { Expense, Phase } from "@/types/obra";

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(";") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatNumberBR(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

/**
 * Gera CSV compatível com Excel em português (separador ';' e BOM UTF-8).
 */
export function buildExpensesCsv(expenses: Expense[], phases: Phase[]): string {
  const phaseMap = new Map(phases.map((p) => [p.id, p.name]));

  const headers = [
    "Data",
    "Descrição",
    "Fase da Obra",
    "Categoria",
    "Fornecedor",
    "Forma de Pagamento",
    "Status",
    "Valor Total (R$)",
    "Valor Pago (R$)",
    "Valor Pendente (R$)",
    "Parcelas",
    "Observações",
  ];

  const rows = expenses.map((expense) => [
    formatDateBR(expense.expenseDate),
    expense.description,
    expense.phaseId ? (phaseMap.get(expense.phaseId) ?? "Sem fase") : "Geral da obra",
    EXPENSE_CATEGORY_LABELS[expense.category],
    expense.supplierName || "—",
    PAYMENT_METHOD_LABELS[expense.paymentMethod],
    expense.status === "pago" ? "Pago" : expense.status === "parcial" ? "Parcial" : "Pendente",
    formatNumberBR(expense.totalAmount),
    formatNumberBR(getExpensePaidAmount(expense)),
    formatNumberBR(getExpensePendingAmount(expense)),
    `${expense.installments.filter((i) => i.status === "pago").length}/${Math.max(1, expense.installments.length)}`,
    expense.notes || "",
  ]);

  const lines = [headers, ...rows].map((cols) => cols.map(escapeCsvCell).join(";"));
  return `\uFEFF${lines.join("\r\n")}`;
}
