import { describe, expect, it } from "vitest";
import {
  buildHeadline,
  diffDays,
  formatDueLabel,
  formatLongDatePT,
  formatMoney,
  formatPerTenSentence,
  formatVisitDatePT,
  pickNextPurchase,
  splitPerTen,
} from "@/lib/domain/overview";
import type { MaterialItem } from "@/types/obra";

const nbsp = (text: string) => text.replace(/ /g, " ");

describe("datas por extenso", () => {
  it("formata a data longa com dia da semana", () => {
    expect(formatLongDatePT("2026-12-03")).toBe("Quinta-feira, 3 de dezembro");
  });

  it("usa 1º no primeiro dia do mês", () => {
    expect(formatVisitDatePT("2026-12-01")).toBe("Terça, 1º de dezembro");
  });

  it("calcula a diferença em dias corridos", () => {
    expect(diffDays("2026-12-03", "2026-12-07")).toBe(4);
    expect(diffDays("2026-12-03", "2026-11-29")).toBe(-4);
  });
});

describe("formatDueLabel", () => {
  const today = "2026-12-03";

  it("descreve vencimentos passados e futuros em linguagem do dia a dia", () => {
    expect(formatDueLabel("2026-11-29", today)).toBe("Venceu domingo, 29/11");
    expect(formatDueLabel("2026-12-02", today)).toBe("Venceu ontem");
    expect(formatDueLabel("2026-12-03", today)).toBe("Vence hoje");
    expect(formatDueLabel("2026-12-04", today)).toBe("Vence amanhã");
    expect(formatDueLabel("2026-12-07", today)).toBe("Vence segunda, 7/12");
    expect(formatDueLabel("2026-12-19", today)).toBe("Vence em 19/12");
    expect(formatDueLabel("2026-11-10", today)).toBe("Venceu em 10/11");
  });
});

describe("formatMoney", () => {
  it("omite centavos só quando o valor é redondo", () => {
    expect(nbsp(formatMoney(170580))).toBe("R$ 170.580");
    expect(nbsp(formatMoney(8266.67))).toBe("R$ 8.266,67");
  });
});

describe("buildHeadline", () => {
  it("resume obra e dinheiro para a casa do modo demonstração", () => {
    expect(
      buildHeadline({
        physicalProgressPct: 49,
        budgetUsagePct: 53.31,
        remainingBudget: 149420,
        hasExpenses: true,
      })
    ).toEqual({
      progress: "Quase metade da casa está de pé.",
      money: "O dinheiro anda um pouco à frente da obra.",
    });
  });

  it("avisa quando o orçamento estourou", () => {
    expect(
      buildHeadline({
        physicalProgressPct: 92,
        budgetUsagePct: 104,
        remainingBudget: -12000,
        hasExpenses: true,
      })
    ).toEqual({ progress: "Falta pouco para terminar.", money: "O orçamento estourou." });
  });

  it("não fala de dinheiro à frente quando não há gastos", () => {
    expect(
      buildHeadline({
        physicalProgressPct: 0,
        budgetUsagePct: 0,
        remainingBudget: 100000,
        hasExpenses: false,
      })
    ).toEqual({ progress: "A obra ainda não começou.", money: "Nenhum gasto lançado ainda." });
  });
});

describe("splitPerTen", () => {
  it("reparte dez partes que sempre somam dez", () => {
    const parts = splitPerTen([
      { label: "Material", amount: 120800 },
      { label: "Mão de Obra", amount: 32300 },
      { label: "Projeto e Taxas", amount: 16500 },
      { label: "Equipamentos", amount: 980 },
    ]);
    expect(parts).toEqual([
      { label: "Material", parts: 7 },
      { label: "Mão de Obra", parts: 2 },
      { label: "Projeto e Taxas", parts: 1 },
    ]);
    expect(formatPerTenSentence(parts)).toBe(
      "R$ 7 foram em material, R$ 2 em mão de obra e R$ 1 em projeto e taxas"
    );
  });

  it("devolve lista vazia sem gastos", () => {
    expect(splitPerTen([])).toEqual([]);
    expect(formatPerTenSentence([])).toBe("");
  });
});

describe("pickNextPurchase", () => {
  const base: MaterialItem = {
    id: "m1",
    projectId: "p",
    phaseId: null,
    name: "Porcelanato",
    quantity: 140,
    unit: "m²",
    estimatedUnitPrice: 98,
    status: "cotado",
    notes: "",
    linkedExpenseId: null,
    createdAt: "",
    quotes: [
      {
        id: "q1",
        materialId: "m1",
        supplierId: null,
        supplierName: "Mega Pisos",
        unitPrice: 96.9,
        deliveryFee: 320,
        notes: "",
        isSelected: false,
        createdAt: "",
      },
      {
        id: "q2",
        materialId: "m1",
        supplierId: null,
        supplierName: "São Bento",
        unitPrice: 84.5,
        deliveryFee: 0,
        notes: "",
        isSelected: true,
        createdAt: "",
      },
    ],
  };

  it("escolhe a maior compra aberta e ordena as cotações pela mais barata", () => {
    const result = pickNextPurchase([
      base,
      { ...base, id: "m2", name: "Entregue", status: "entregue" },
      { ...base, id: "m3", name: "Sem cotação", quotes: [] },
    ]);
    expect(result?.material.id).toBe("m1");
    expect(result?.quotes.map((q) => q.quote.supplierName)).toEqual(["São Bento", "Mega Pisos"]);
    expect(result?.quotes[0]?.total).toBe(11830);
    expect(result?.belowEstimate).toBe(1890);
  });

  it("devolve null quando nada está cotado", () => {
    expect(pickNextPurchase([{ ...base, quotes: [] }])).toBeNull();
  });
});
