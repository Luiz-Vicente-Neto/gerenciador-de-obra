import { describe, expect, it } from "vitest";
import {
  calculateFinancialSummary,
  calculateMonthlyCashflow,
  deriveExpenseStatus,
  generateInstallments,
  rebalanceInstallmentsAmount,
  roundMoney,
} from "@/lib/domain/finance";
import { buildExpensesCsv } from "@/lib/domain/csv";
import type { Expense, Phase, Project } from "@/types/obra";

describe("Regras financeiras do ObraTrack", () => {
  it("distribui parcelas com ajuste de centavos na última parcela", () => {
    const installments = generateInstallments({
      expenseId: "exp-1",
      totalAmount: 1000,
      paymentMode: "parcelado",
      installmentsCount: 3,
      expenseDate: "2026-01-31",
      firstDueDate: "2026-01-31",
      firstInstallmentPaid: true,
    });

    expect(installments).toHaveLength(3);
    expect(installments[0].amount).toBe(333.33);
    expect(installments[1].amount).toBe(333.33);
    expect(installments[2].amount).toBe(333.34);
    expect(roundMoney(installments.reduce((acc, i) => acc + i.amount, 0))).toBe(1000);
    expect(installments[0].status).toBe("pago");
    expect(installments[1].status).toBe("pendente");
    expect(installments[1].dueDate).toBe("2026-02-28");
    expect(deriveExpenseStatus(installments)).toBe("parcial");
  });

  it("calcula corretamente totais, saldo, estouro de fase e próximos vencimentos", () => {
    const project: Project = {
      id: "proj-1",
      ownerId: "user-1",
      name: "Casa Teste",
      address: "Rua A, 10",
      totalBudget: 100000,
      startDate: "2026-01-01",
      targetEndDate: "2026-12-31",
      createdAt: "2026-01-01T00:00:00Z",
    };

    const phases: Phase[] = [
      {
        id: "ph-1",
        projectId: "proj-1",
        name: "Fundação",
        description: "",
        sortOrder: 1,
        plannedBudget: 20000,
        progressPct: 100,
        status: "concluida",
      },
      {
        id: "ph-2",
        projectId: "proj-1",
        name: "Alvenaria",
        description: "",
        sortOrder: 2,
        plannedBudget: 30000,
        progressPct: 50,
        status: "em_andamento",
      },
    ];

    const expenses: Expense[] = [
      {
        id: "e-1",
        projectId: "proj-1",
        phaseId: "ph-1",
        supplierName: "Concreteira Central",
        description: "Concreto usinado fundação",
        category: "material",
        totalAmount: 22000,
        expenseDate: "2026-02-10",
        paymentMethod: "pix",
        status: "pago",
        receiptUrl: null,
        receiptName: null,
        notes: "",
        installments: generateInstallments({
          expenseId: "e-1",
          totalAmount: 22000,
          paymentMode: "pago",
          expenseDate: "2026-02-10",
        }),
        createdAt: "2026-02-10T10:00:00Z",
      },
      {
        id: "e-2",
        projectId: "proj-1",
        phaseId: "ph-2",
        supplierName: "Equipe João Pedreiro",
        description: "Empreitada alvenaria",
        category: "mao_de_obra",
        totalAmount: 10000,
        expenseDate: "2026-03-01",
        paymentMethod: "transferencia",
        status: "parcial",
        receiptUrl: null,
        receiptName: null,
        notes: "",
        installments: generateInstallments({
          expenseId: "e-2",
          totalAmount: 10000,
          paymentMode: "parcelado",
          installmentsCount: 2,
          expenseDate: "2026-03-01",
          firstDueDate: "2026-03-01",
          firstInstallmentPaid: true,
        }),
        createdAt: "2026-03-01T10:00:00Z",
      },
    ];

    const summary = calculateFinancialSummary(project, phases, expenses, "2026-03-25");

    expect(summary.totalCommitted).toBe(32000);
    expect(summary.totalPaid).toBe(27000);
    expect(summary.totalPending).toBe(5000);
    expect(summary.remainingBudget).toBe(68000);
    expect(summary.budgetUsagePct).toBe(32);
    expect(summary.physicalProgressPct).toBe(70); // (100*20k + 50*30k)/50k
    expect(summary.phaseBreakdown[0].isOverBudget).toBe(true);
    expect(summary.upcomingInstallments).toHaveLength(1);
    expect(summary.upcomingInstallments[0].dueDate).toBe("2026-04-01");
    expect(summary.upcomingInstallments[0].daysUntilDue).toBe(7);
  });

  it("gera CSV formatado para Excel em português", () => {
    const phases: Phase[] = [
      {
        id: "ph-1",
        projectId: "proj-1",
        name: "Fundação",
        description: "",
        sortOrder: 1,
        plannedBudget: 15000,
        progressPct: 100,
        status: "concluida",
      },
    ];

    const expenses: Expense[] = [
      {
        id: "e-1",
        projectId: "proj-1",
        phaseId: "ph-1",
        supplierName: "Depósito Bom Preço",
        description: "Cimento CP-II (40 sacos)",
        category: "material",
        totalAmount: 1480.5,
        expenseDate: "2026-03-15",
        paymentMethod: "pix",
        status: "pago",
        receiptUrl: null,
        receiptName: null,
        notes: "Entregue no lote",
        installments: generateInstallments({
          expenseId: "e-1",
          totalAmount: 1480.5,
          paymentMode: "pago",
          expenseDate: "2026-03-15",
        }),
        createdAt: "2026-03-15T09:00:00Z",
      },
    ];

    const csv = buildExpensesCsv(expenses, phases);
    expect(csv.startsWith("\uFEFFData;Descrição;Fase da Obra")).toBe(true);
    expect(csv).toContain("15/03/2026;Cimento CP-II (40 sacos);Fundação;Material;Depósito Bom Preço;PIX;Pago;1480,50;1480,50;0,00;1/1;Entregue no lote");
  });

  it("calcula fluxo de caixa mensal agrupando pago e a vencer por mês", () => {
    const expenses: Expense[] = [
      {
        id: "e-1",
        projectId: "proj-1",
        phaseId: null,
        supplierName: "Fornecedor X",
        description: "Telhas",
        category: "material",
        totalAmount: 9000,
        expenseDate: "2026-03-10",
        paymentMethod: "boleto",
        status: "parcial",
        receiptUrl: null,
        receiptName: null,
        notes: "",
        installments: generateInstallments({
          expenseId: "e-1",
          totalAmount: 9000,
          paymentMode: "parcelado",
          installmentsCount: 3,
          expenseDate: "2026-03-10",
          firstDueDate: "2026-03-10",
          firstInstallmentPaid: true,
        }),
        createdAt: "2026-03-10T10:00:00Z",
      },
    ];

    const cashflow = calculateMonthlyCashflow(expenses, "2026-03-20");
    expect(cashflow).toHaveLength(3);
    expect(cashflow[0]).toMatchObject({
      monthKey: "2026-03",
      label: "mar/2026",
      paidAmount: 3000,
      pendingAmount: 0,
      isCurrentMonth: true,
    });
    expect(cashflow[1]).toMatchObject({
      monthKey: "2026-04",
      label: "abr/2026",
      paidAmount: 0,
      pendingAmount: 3000,
      isCurrentMonth: false,
    });
  });

  it("rebalanceia parcelas existentes ao editar o valor total mantendo datas e status", () => {
    const original = generateInstallments({
      expenseId: "e-1",
      totalAmount: 1000,
      paymentMode: "parcelado",
      installmentsCount: 3,
      expenseDate: "2026-03-01",
      firstDueDate: "2026-03-01",
      firstInstallmentPaid: true,
    });

    const rebalanced = rebalanceInstallmentsAmount(original, 1500.01);
    expect(rebalanced[0].amount).toBe(500);
    expect(rebalanced[1].amount).toBe(500);
    expect(rebalanced[2].amount).toBe(500.01);
    expect(rebalanced[0].status).toBe("pago");
    expect(rebalanced[1].status).toBe("pendente");
  });
});
