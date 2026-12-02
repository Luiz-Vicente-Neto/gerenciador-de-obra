import { addMonthsISO, getTodayISO } from "@/lib/utils";
import { DEFAULT_RESIDENTIAL_PHASES } from "@/lib/domain/templates";
import { generateInstallments, roundMoney } from "@/lib/domain/finance";
import type { Expense, Phase, Project } from "@/types/obra";

export interface DemoStoreState {
  projects: Project[];
  phases: Phase[];
  expenses: Expense[];
}

function shiftDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createDemoSeedState(): DemoStoreState {
  const today = getTodayISO();
  const projectId = "demo-obra-casa-01";
  const totalBudget = 320000;

  const project: Project = {
    id: projectId,
    ownerId: "demo-user",
    name: "Casa Térrea 145 m² — Residencial Parque",
    address: "Rua das Acácias, Lote 14 — Bairro Jardim",
    totalBudget,
    startDate: shiftDays(today, -120),
    targetEndDate: addMonthsISO(today, 6),
    createdAt: new Date().toISOString(),
  };

  const progressPreset = [100, 100, 100, 85, 45, 25, 0, 0, 0, 0];
  const statusPreset = [
    "concluida",
    "concluida",
    "concluida",
    "em_andamento",
    "em_andamento",
    "em_andamento",
    "nao_iniciada",
    "nao_iniciada",
    "nao_iniciada",
    "nao_iniciada",
  ] as const;

  const phases: Phase[] = DEFAULT_RESIDENTIAL_PHASES.map((tpl, index) => ({
    id: `demo-phase-${index + 1}`,
    projectId,
    name: tpl.name,
    description: tpl.description,
    sortOrder: index + 1,
    plannedBudget: roundMoney(totalBudget * tpl.budgetShare),
    progressPct: progressPreset[index] ?? 0,
    status: statusPreset[index] ?? "nao_iniciada",
  }));

  const rawExpenses: Array<{
    id: string;
    phaseIndex: number;
    supplierName: string;
    description: string;
    category: Expense["category"];
    totalAmount: number;
    expenseDate: string;
    paymentMethod: Expense["paymentMethod"];
    paymentMode: "pago" | "pendente" | "parcelado";
    installmentsCount?: number;
    firstDueDate?: string;
    firstInstallmentPaid?: boolean;
    notes: string;
  }> = [
    {
      id: "demo-exp-1",
      phaseIndex: 0,
      supplierName: "Studio Arq & Eng",
      description: "Projeto arquitetônico, estrutural e aprovação na prefeitura",
      category: "taxas_projeto",
      totalAmount: 16500,
      expenseDate: shiftDays(today, -115),
      paymentMethod: "transferencia",
      paymentMode: "pago",
      notes: "Inclui ART estrutural e alvará de construção.",
    },
    {
      id: "demo-exp-2",
      phaseIndex: 1,
      supplierName: "Concreteira Vale Forte",
      description: "Concreto usinado FCK 25 + bomba para baldrames",
      category: "material",
      totalAmount: 18900,
      expenseDate: shiftDays(today, -92),
      paymentMethod: "pix",
      paymentMode: "pago",
      notes: "26 m³ entregues em 3 caminhões betoneira.",
    },
    {
      id: "demo-exp-3",
      phaseIndex: 1,
      supplierName: "Equipe Mestre Carlos",
      description: "Mão de obra fundação e impermeabilização de baldrame",
      category: "mao_de_obra",
      totalAmount: 14800,
      expenseDate: shiftDays(today, -84),
      paymentMethod: "pix",
      paymentMode: "pago",
      notes: "Medição 1 e 2 concluídas e conferidas.",
    },
    {
      id: "demo-exp-4",
      phaseIndex: 2,
      supplierName: "Aço & Ferro Brasil",
      description: "Ferragem armada CA-50 (pilares, vigas e malha da laje)",
      category: "material",
      totalAmount: 27400,
      expenseDate: shiftDays(today, -65),
      paymentMethod: "cartao",
      paymentMode: "parcelado",
      installmentsCount: 4,
      firstDueDate: shiftDays(today, -35),
      firstInstallmentPaid: true,
      notes: "Parcelado em 4x sem juros no cartão da obra.",
    },
    {
      id: "demo-exp-5",
      phaseIndex: 2,
      supplierName: "Lajes Nova Era",
      description: "Laje treliçada H12 com EPS (145 m²) + escoramento",
      category: "material",
      totalAmount: 22600,
      expenseDate: shiftDays(today, -52),
      paymentMethod: "boleto",
      paymentMode: "pago",
      notes: "Nota fiscal nº 4821 arquivada.",
    },
    {
      id: "demo-exp-6",
      phaseIndex: 3,
      supplierName: "Cerâmica São Bento",
      description: "Blocos cerâmicos 14x19x29 (6.500 un) + cimento e areia",
      category: "material",
      totalAmount: 19250,
      expenseDate: shiftDays(today, -30),
      paymentMethod: "pix",
      paymentMode: "pago",
      notes: "Entrega fracionada em duas viagens.",
    },
    {
      id: "demo-exp-7",
      phaseIndex: 3,
      supplierName: "Equipe Mestre Carlos",
      description: "Empreitada alvenaria, vergas e platibanda",
      category: "mao_de_obra",
      totalAmount: 17500,
      expenseDate: shiftDays(today, -14),
      paymentMethod: "pix",
      paymentMode: "parcelado",
      installmentsCount: 2,
      firstDueDate: shiftDays(today, -14),
      firstInstallmentPaid: true,
      notes: "Segunda parcela na conclusão da platibanda.",
    },
    {
      id: "demo-exp-8",
      phaseIndex: 4,
      supplierName: "Madeireira & Telhas Sul",
      description: "Telhas termoacústicas sanduíche + estrutura metálica",
      category: "material",
      totalAmount: 24800,
      expenseDate: shiftDays(today, -6),
      paymentMethod: "boleto",
      paymentMode: "parcelado",
      installmentsCount: 3,
      firstDueDate: shiftDays(today, 4),
      firstInstallmentPaid: false,
      notes: "Entrada no boleto para 4 dias e saldo em 30/60 dias.",
    },
    {
      id: "demo-exp-9",
      phaseIndex: 5,
      supplierName: "Casa da Elétrica & Hidráulica",
      description: "Kit tubos Tigre água fria/esgoto + conduítes corrugados",
      category: "material",
      totalAmount: 7850,
      expenseDate: shiftDays(today, -3),
      paymentMethod: "pix",
      paymentMode: "pago",
      notes: "Material já conferido no canteiro.",
    },
    {
      id: "demo-exp-10",
      phaseIndex: 3,
      supplierName: "LocaObra Equipamentos",
      description: "Locação de betoneira 400L e andaimes (mensal)",
      category: "equipamento",
      totalAmount: 980,
      expenseDate: shiftDays(today, -2),
      paymentMethod: "boleto",
      paymentMode: "pendente",
      firstDueDate: shiftDays(today, 5),
      notes: "Renovação mensal com devolução prevista no próximo mês.",
    },
  ];

  const expenses: Expense[] = rawExpenses.map((item) => {
    const installments = generateInstallments({
      expenseId: item.id,
      totalAmount: item.totalAmount,
      paymentMode: item.paymentMode,
      installmentsCount: item.installmentsCount,
      expenseDate: item.expenseDate,
      firstDueDate: item.firstDueDate,
      firstInstallmentPaid: item.firstInstallmentPaid,
    });

    const paidCount = installments.filter((i) => i.status === "pago").length;
    const status =
      paidCount === installments.length ? "pago" : paidCount === 0 ? "pendente" : "parcial";

    return {
      id: item.id,
      projectId,
      phaseId: phases[item.phaseIndex]?.id ?? null,
      supplierName: item.supplierName,
      description: item.description,
      category: item.category,
      totalAmount: item.totalAmount,
      expenseDate: item.expenseDate,
      paymentMethod: item.paymentMethod,
      status,
      receiptUrl: null,
      receiptName: null,
      notes: item.notes,
      installments,
      createdAt: `${item.expenseDate}T12:00:00Z`,
    };
  });

  return { projects: [project], phases, expenses };
}
