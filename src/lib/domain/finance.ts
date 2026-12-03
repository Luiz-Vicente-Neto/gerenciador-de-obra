import { addMonthsISO, getTodayISO } from "@/lib/utils";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/domain/templates";
import type {
  CategoryFinancialSummary,
  Expense,
  ExpenseCategory,
  ExpenseInstallment,
  ExpenseStatus,
  FinancialSummary,
  MonthlyCashflowPoint,
  Phase,
  PhaseFinancialSummary,
  Project,
  UpcomingInstallmentItem,
} from "@/types/obra";

/**
 * Arredonda valores monetários para 2 casas decimais evitando erros de ponto flutuante.
 */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Gera parcelas a partir de um valor total ajustando eventual sobra de centavos na última parcela.
 */
export function generateInstallments(params: {
  expenseId: string;
  totalAmount: number;
  paymentMode: "pago" | "pendente" | "parcelado";
  installmentsCount?: number;
  expenseDate: string;
  firstDueDate?: string;
  firstInstallmentPaid?: boolean;
  idFactory?: (index: number) => string;
}): ExpenseInstallment[] {
  const {
    expenseId,
    totalAmount,
    paymentMode,
    expenseDate,
    firstDueDate,
    firstInstallmentPaid = false,
    idFactory = (index) => `${expenseId}-inst-${index + 1}`,
  } = params;

  const count =
    paymentMode === "parcelado" ? Math.max(2, Math.min(60, Math.floor(params.installmentsCount ?? 2))) : 1;

  const baseAmount = Math.floor((totalAmount / count) * 100) / 100;
  const remainder = roundMoney(totalAmount - baseAmount * count);
  const startDate = firstDueDate || expenseDate;

  return Array.from({ length: count }, (_, index) => {
    const isLast = index === count - 1;
    const amount = isLast ? roundMoney(baseAmount + remainder) : baseAmount;
    const dueDate = addMonthsISO(startDate, index);

    const isPaid =
      paymentMode === "pago" || (paymentMode === "parcelado" && index === 0 && firstInstallmentPaid);

    return {
      id: idFactory(index),
      expenseId,
      installmentNumber: index + 1,
      totalInstallments: count,
      amount,
      dueDate,
      paidAt: isPaid ? expenseDate : null,
      status: isPaid ? "pago" : "pendente",
    };
  });
}

/**
 * Deriva o status consolidado da despesa com base no pagamento de suas parcelas.
 */
export function deriveExpenseStatus(installments: ExpenseInstallment[]): ExpenseStatus {
  if (installments.length === 0) return "pago";
  const paidCount = installments.filter((item) => item.status === "pago").length;
  if (paidCount === installments.length) return "pago";
  if (paidCount === 0) return "pendente";
  return "parcial";
}

export function getExpensePaidAmount(expense: Expense): number {
  if (expense.installments.length === 0) {
    return expense.status === "pago" ? expense.totalAmount : 0;
  }
  return roundMoney(
    expense.installments
      .filter((item) => item.status === "pago")
      .reduce((acc, item) => acc + item.amount, 0)
  );
}

export function getExpensePendingAmount(expense: Expense): number {
  return roundMoney(Math.max(0, expense.totalAmount - getExpensePaidAmount(expense)));
}

function diffDaysISO(fromISO: string, toISO: string): number {
  const from = new Date(`${fromISO.slice(0, 10)}T00:00:00Z`).getTime();
  const to = new Date(`${toISO.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

const PT_BR_MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export function formatMonthKeyBR(monthKey: string): string {
  const [year, monthStr] = monthKey.split("-");
  const idx = Number(monthStr) - 1;
  if (!year || idx < 0 || idx > 11) return monthKey;
  return `${PT_BR_MONTHS[idx]}/${year}`;
}

/**
 * Agrupa o fluxo de caixa (desembolso realizado + parcelas futuras a vencer) mês a mês.
 */
export function calculateMonthlyCashflow(
  expenses: Expense[],
  referenceDateISO: string = getTodayISO()
): MonthlyCashflowPoint[] {
  const currentMonthKey = referenceDateISO.slice(0, 7);
  const buckets = new Map<
    string,
    { paidAmount: number; pendingAmount: number; installmentsCount: number }
  >();

  for (const expense of expenses) {
    if (expense.installments.length === 0) {
      const monthKey = expense.expenseDate.slice(0, 7);
      const current = buckets.get(monthKey) ?? {
        paidAmount: 0,
        pendingAmount: 0,
        installmentsCount: 0,
      };
      if (expense.status === "pago") {
        current.paidAmount = roundMoney(current.paidAmount + expense.totalAmount);
      } else {
        current.pendingAmount = roundMoney(current.pendingAmount + expense.totalAmount);
      }
      current.installmentsCount += 1;
      buckets.set(monthKey, current);
      continue;
    }

    for (const inst of expense.installments) {
      const refDate = inst.status === "pago" && inst.paidAt ? inst.paidAt : inst.dueDate;
      const monthKey = refDate.slice(0, 7);
      const current = buckets.get(monthKey) ?? {
        paidAmount: 0,
        pendingAmount: 0,
        installmentsCount: 0,
      };
      if (inst.status === "pago") {
        current.paidAmount = roundMoney(current.paidAmount + inst.amount);
      } else {
        current.pendingAmount = roundMoney(current.pendingAmount + inst.amount);
      }
      current.installmentsCount += 1;
      buckets.set(monthKey, current);
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, data]) => ({
      monthKey,
      label: formatMonthKeyBR(monthKey),
      paidAmount: data.paidAmount,
      pendingAmount: data.pendingAmount,
      totalAmount: roundMoney(data.paidAmount + data.pendingAmount),
      installmentsCount: data.installmentsCount,
      isCurrentMonth: monthKey === currentMonthKey,
    }));
}

/**
 * Recalcula proporcionalmente os valores das parcelas existentes quando o valor total é editado,
 * preservando o status e as datas de cada parcela com ajuste de centavos na última.
 */
export function rebalanceInstallmentsAmount(
  installments: ExpenseInstallment[],
  newTotalAmount: number
): ExpenseInstallment[] {
  if (installments.length === 0) return [];
  const count = installments.length;
  const baseAmount = Math.floor((newTotalAmount / count) * 100) / 100;
  const remainder = roundMoney(newTotalAmount - baseAmount * count);

  return installments.map((inst, index) => ({
    ...inst,
    amount: index === count - 1 ? roundMoney(baseAmount + remainder) : baseAmount,
  }));
}

/**
 * Calcula todos os indicadores financeiros do dashboard, por fase e por categoria.
 */
export function calculateFinancialSummary(
  project: Project,
  phases: Phase[],
  expenses: Expense[],
  referenceDateISO: string = getTodayISO()
): FinancialSummary {
  const totalBudget = roundMoney(project.totalBudget);
  const totalCommitted = roundMoney(expenses.reduce((acc, item) => acc + item.totalAmount, 0));
  const totalPaid = roundMoney(expenses.reduce((acc, item) => acc + getExpensePaidAmount(item), 0));
  const totalPending = roundMoney(Math.max(0, totalCommitted - totalPaid));
  const remainingBudget = roundMoney(totalBudget - totalCommitted);
  const budgetUsagePct = totalBudget > 0 ? roundMoney((totalCommitted / totalBudget) * 100) : 0;

  // Avanço físico ponderado pelo orçamento previsto de cada fase (ou média simples se sem orçamento por fase)
  const totalPhasesPlanned = phases.reduce((acc, p) => acc + p.plannedBudget, 0);
  const physicalProgressPct =
    phases.length === 0
      ? 0
      : totalPhasesPlanned > 0
        ? Math.round(
            phases.reduce((acc, p) => acc + p.progressPct * (p.plannedBudget / totalPhasesPlanned), 0)
          )
        : Math.round(phases.reduce((acc, p) => acc + p.progressPct, 0) / phases.length);

  const phaseMap = new Map<string, Phase>();
  phases.forEach((p) => phaseMap.set(p.id, p));

  const phaseBreakdown: PhaseFinancialSummary[] = [...phases]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((phase) => {
      const phaseExpenses = expenses.filter((e) => e.phaseId === phase.id);
      const spentAmount = roundMoney(phaseExpenses.reduce((acc, e) => acc + e.totalAmount, 0));
      const paidAmount = roundMoney(phaseExpenses.reduce((acc, e) => acc + getExpensePaidAmount(e), 0));
      const pendingAmount = roundMoney(Math.max(0, spentAmount - paidAmount));
      const variance = roundMoney(phase.plannedBudget - spentAmount);

      return {
        phaseId: phase.id,
        phaseName: phase.name,
        plannedBudget: phase.plannedBudget,
        spentAmount,
        paidAmount,
        pendingAmount,
        progressPct: phase.progressPct,
        status: phase.status,
        variance,
        isOverBudget: phase.plannedBudget > 0 && spentAmount > phase.plannedBudget,
      };
    });

  // Agrupamento por categoria
  const categoryTotals = new Map<ExpenseCategory, number>();
  for (const expense of expenses) {
    categoryTotals.set(
      expense.category,
      roundMoney((categoryTotals.get(expense.category) ?? 0) + expense.totalAmount)
    );
  }

  const categoryBreakdown: CategoryFinancialSummary[] = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({
      category,
      label: EXPENSE_CATEGORY_LABELS[category],
      amount,
      percentage: totalCommitted > 0 ? roundMoney((amount / totalCommitted) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Parcelas pendentes ordenadas por vencimento (atrasadas primeiro, depois próximas)
  const upcomingInstallments: UpcomingInstallmentItem[] = [];
  for (const expense of expenses) {
    const phaseName = expense.phaseId ? (phaseMap.get(expense.phaseId)?.name ?? "Sem fase") : "Geral da obra";
    for (const inst of expense.installments) {
      if (inst.status !== "pendente") continue;
      const daysUntilDue = diffDaysISO(referenceDateISO, inst.dueDate);
      upcomingInstallments.push({
        installmentId: inst.id,
        expenseId: expense.id,
        expenseDescription: expense.description,
        phaseName,
        installmentNumber: inst.installmentNumber,
        totalInstallments: inst.totalInstallments,
        amount: inst.amount,
        dueDate: inst.dueDate,
        isOverdue: daysUntilDue < 0,
        daysUntilDue,
      });
    }
  }

  upcomingInstallments.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const monthlyCashflow = calculateMonthlyCashflow(expenses, referenceDateISO);

  return {
    totalBudget,
    totalCommitted,
    totalPaid,
    totalPending,
    remainingBudget,
    budgetUsagePct,
    physicalProgressPct,
    phaseBreakdown,
    categoryBreakdown,
    upcomingInstallments,
    monthlyCashflow,
  };
}
