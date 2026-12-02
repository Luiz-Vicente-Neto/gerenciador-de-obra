import { addMonthsISO, getTodayISO } from "@/lib/utils";
import { DEFAULT_RESIDENTIAL_PHASES } from "@/lib/domain/templates";
import { generateInstallments, roundMoney } from "@/lib/domain/finance";
import type { Expense, MaterialItem, Phase, Project, Supplier } from "@/types/obra";

export interface DemoStoreState {
  projects: Project[];
  phases: Phase[];
  expenses: Expense[];
  suppliers: Supplier[];
  materials: MaterialItem[];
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

  const suppliers: Supplier[] = [
    {
      id: "demo-sup-1",
      projectId,
      name: "Cerâmica São Bento",
      category: "material",
      phone: "(11) 99123-4410",
      pixKey: "12.345.678/0001-90",
      notes: "Entrega grátis para pedidos acima de R$ 2.500. Vendedor: Marcos.",
      createdAt: `${shiftDays(today, -95)}T10:00:00Z`,
    },
    {
      id: "demo-sup-2",
      projectId,
      name: "Equipe Mestre Carlos",
      category: "mao_de_obra",
      phone: "(11) 98455-2201",
      pixKey: "carlos.mestreobra@email.com",
      notes: "Empreitada estrutural, alvenaria e reboco. Medições toda sexta-feira.",
      createdAt: `${shiftDays(today, -100)}T10:00:00Z`,
    },
    {
      id: "demo-sup-3",
      projectId,
      name: "Casa da Elétrica & Hidráulica",
      category: "material",
      phone: "(11) 97211-8890",
      pixKey: "financeiro@casaeletrica.com.br",
      notes: "8% de desconto no PIX à vista para fiação e tubos Tigre.",
      createdAt: `${shiftDays(today, -40)}T10:00:00Z`,
    },
    {
      id: "demo-sup-4",
      projectId,
      name: "Madeireira & Telhas Sul",
      category: "material",
      phone: "(11) 96320-1144",
      pixKey: "34.987.120/0001-55",
      notes: "Prazo de 7 dias úteis para telha sanduíche sob medida.",
      createdAt: `${shiftDays(today, -20)}T10:00:00Z`,
    },
    {
      id: "demo-sup-5",
      projectId,
      name: "Marcelo Eletricista Predial",
      category: "mao_de_obra",
      phone: "(11) 99744-5532",
      pixKey: "(11) 99744-5532",
      notes: "Orçamento fechado de passagem de cabos, quadro geral e pontos de iluminação.",
      createdAt: `${shiftDays(today, -15)}T10:00:00Z`,
    },
    {
      id: "demo-sup-6",
      projectId,
      name: "Studio Arq & Eng",
      category: "servico",
      phone: "(11) 98801-3300",
      pixKey: "contato@studioarqeng.com.br",
      notes: "Responsável técnica (RRT) e acompanhamento mensal de obra.",
      createdAt: `${shiftDays(today, -118)}T10:00:00Z`,
    },
  ];

  const materials: MaterialItem[] = [
    {
      id: "demo-mat-1",
      projectId,
      phaseId: phases[6]?.id ?? null,
      name: "Porcelanato acetinado 80x80 cm (área interna)",
      quantity: 140,
      unit: "m²",
      estimatedUnitPrice: 98,
      status: "cotado",
      notes: "Considerar 10% de perda para recortes e rodapé.",
      linkedExpenseId: null,
      createdAt: `${shiftDays(today, -5)}T10:00:00Z`,
      quotes: [
        {
          id: "demo-q-1",
          materialId: "demo-mat-1",
          supplierId: null,
          supplierName: "Mega Pisos Home Center",
          unitPrice: 96.9,
          deliveryFee: 320,
          notes: "Entrega em 5 dias úteis",
          isSelected: false,
          createdAt: `${shiftDays(today, -4)}T10:00:00Z`,
        },
        {
          id: "demo-q-2",
          materialId: "demo-mat-1",
          supplierId: "demo-sup-1",
          supplierName: "Cerâmica São Bento",
          unitPrice: 84.5,
          deliveryFee: 0,
          notes: "Lote único retificado — frete grátis no PIX",
          isSelected: true,
          createdAt: `${shiftDays(today, -3)}T10:00:00Z`,
        },
        {
          id: "demo-q-3",
          materialId: "demo-mat-1",
          supplierId: null,
          supplierName: "Outlet Revestimentos",
          unitPrice: 88.0,
          deliveryFee: 250,
          notes: "Parcelamento em 3x no cartão",
          isSelected: false,
          createdAt: `${shiftDays(today, -3)}T14:00:00Z`,
        },
      ],
    },
    {
      id: "demo-mat-2",
      projectId,
      phaseId: phases[6]?.id ?? null,
      name: "Argamassa colante AC-III branca (20 kg)",
      quantity: 55,
      unit: "saco",
      estimatedUnitPrice: 44,
      status: "cotado",
      notes: "Indicada para porcelanato grande formato.",
      linkedExpenseId: null,
      createdAt: `${shiftDays(today, -4)}T11:00:00Z`,
      quotes: [
        {
          id: "demo-q-4",
          materialId: "demo-mat-2",
          supplierId: "demo-sup-1",
          supplierName: "Cerâmica São Bento",
          unitPrice: 38.9,
          deliveryFee: 0,
          notes: "Vai junto no caminhão do porcelanato",
          isSelected: true,
          createdAt: `${shiftDays(today, -3)}T11:30:00Z`,
        },
        {
          id: "demo-q-5",
          materialId: "demo-mat-2",
          supplierId: null,
          supplierName: "Depósito Constrular",
          unitPrice: 43.5,
          deliveryFee: 90,
          notes: "Pronta entrega",
          isSelected: false,
          createdAt: `${shiftDays(today, -3)}T12:00:00Z`,
        },
      ],
    },
    {
      id: "demo-mat-3",
      projectId,
      phaseId: phases[5]?.id ?? null,
      name: "Cabo flexível 2,5mm e 4,0mm (rolo 100 m)",
      quantity: 12,
      unit: "rolo",
      estimatedUnitPrice: 215,
      status: "a_comprar",
      notes: "Cores: azul, verde, vermelho e preto (marca Sil ou Corfio).",
      linkedExpenseId: null,
      createdAt: `${shiftDays(today, -2)}T09:00:00Z`,
      quotes: [],
    },
    {
      id: "demo-mat-4",
      projectId,
      phaseId: phases[7]?.id ?? null,
      name: "Esquadrias de alumínio linha Suprema preto fosco",
      quantity: 1,
      unit: "kit",
      estimatedUnitPrice: 23500,
      status: "a_comprar",
      notes: "Aguardar medição final após conclusão do reboco dos vãos.",
      linkedExpenseId: null,
      createdAt: `${shiftDays(today, -1)}T16:00:00Z`,
      quotes: [],
    },
    {
      id: "demo-mat-5",
      projectId,
      phaseId: phases[5]?.id ?? null,
      name: "Kit tubos Tigre água fria/esgoto + conduítes",
      quantity: 1,
      unit: "kit",
      estimatedUnitPrice: 8200,
      status: "entregue",
      notes: "Entregue e conferido no canteiro.",
      linkedExpenseId: "demo-exp-9",
      createdAt: `${shiftDays(today, -10)}T08:00:00Z`,
      quotes: [
        {
          id: "demo-q-6",
          materialId: "demo-mat-5",
          supplierId: "demo-sup-3",
          supplierName: "Casa da Elétrica & Hidráulica",
          unitPrice: 7850,
          deliveryFee: 0,
          notes: "Fechado com 8% de desconto no PIX",
          isSelected: true,
          createdAt: `${shiftDays(today, -8)}T15:00:00Z`,
        },
      ],
    },
  ];

  return { projects: [project], phases, expenses, suppliers, materials };
}
