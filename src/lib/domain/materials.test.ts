import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  calculateMaterialsSummary,
  getBestQuote,
  getMaterialEffectiveTotal,
  getMaterialSavings,
  getQuoteTotalCost,
} from "@/lib/domain/materials";
import type { MaterialItem } from "@/types/obra";

describe("Regras de materiais, cotações e fornecedores", () => {
  const porcelanato: MaterialItem = {
    id: "mat-1",
    projectId: "proj-1",
    phaseId: "phase-7",
    name: "Porcelanato Acetinado 80x80",
    quantity: 100,
    unit: "m²",
    estimatedUnitPrice: 95,
    status: "cotado",
    notes: "",
    linkedExpenseId: null,
    createdAt: "2026-03-01T10:00:00Z",
    quotes: [
      {
        id: "q-1",
        materialId: "mat-1",
        supplierId: null,
        supplierName: "Loja A",
        unitPrice: 92,
        deliveryFee: 350,
        notes: "",
        isSelected: false,
        createdAt: "2026-03-01T10:00:00Z",
      },
      {
        id: "q-2",
        materialId: "mat-1",
        supplierId: null,
        supplierName: "Loja B",
        unitPrice: 84.5,
        deliveryFee: 200,
        notes: "Frete agendado",
        isSelected: true,
        createdAt: "2026-03-02T10:00:00Z",
      },
    ],
  };

  it("calcula total da cotação incluindo frete e identifica a melhor proposta", () => {
    expect(getQuoteTotalCost(porcelanato.quotes[0], 100)).toBe(9550);
    expect(getQuoteTotalCost(porcelanato.quotes[1], 100)).toBe(8650);
    expect(getBestQuote(porcelanato)?.id).toBe("q-2");
    expect(getMaterialEffectiveTotal(porcelanato)).toBe(8650);
    expect(getMaterialSavings(porcelanato)).toBe(900);
  });

  it("consolida resumo da lista de materiais e economia total", () => {
    const fios: MaterialItem = {
      id: "mat-2",
      projectId: "proj-1",
      phaseId: "phase-6",
      name: "Fio flexível 2,5mm",
      quantity: 10,
      unit: "rolo",
      estimatedUnitPrice: 185,
      status: "a_comprar",
      notes: "",
      linkedExpenseId: null,
      quotes: [],
      createdAt: "2026-03-02T10:00:00Z",
    };

    const summary = calculateMaterialsSummary([porcelanato, fios]);
    expect(summary.totalItems).toBe(2);
    expect(summary.quotedCount).toBe(1);
    expect(summary.toBuyCount).toBe(1);
    expect(summary.totalEstimatedOrQuoted).toBe(10500);
    expect(summary.pendingPurchaseTotal).toBe(10500);
    expect(summary.totalSavingsFromQuotes).toBe(900);
  });

  it("formata link do WhatsApp com DDI 55 automaticamente", () => {
    expect(buildWhatsAppUrl("(11) 98765-4321")).toBe("https://wa.me/5511987654321");
    expect(buildWhatsAppUrl("5511987654321", "Olá orçamento")).toBe(
      "https://wa.me/5511987654321?text=Ol%C3%A1%20or%C3%A7amento"
    );
    expect(buildWhatsAppUrl("123")).toBeNull();
  });
});
