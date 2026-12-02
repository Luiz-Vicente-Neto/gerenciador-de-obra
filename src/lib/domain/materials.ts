import { roundMoney } from "@/lib/domain/finance";
import type { MaterialItem, MaterialQuote, MaterialsSummary } from "@/types/obra";

/**
 * Calcula o custo total de uma cotação considerando quantidade + taxa de entrega/frete.
 */
export function getQuoteTotalCost(quote: Pick<MaterialQuote, "unitPrice" | "deliveryFee">, quantity: number): number {
  return roundMoney(quote.unitPrice * quantity + quote.deliveryFee);
}

/**
 * Retorna a cotação de menor custo total para o item.
 */
export function getBestQuote(material: MaterialItem): MaterialQuote | null {
  if (material.quotes.length === 0) return null;
  return material.quotes.reduce((best, current) => {
    const bestTotal = getQuoteTotalCost(best, material.quantity);
    const currentTotal = getQuoteTotalCost(current, material.quantity);
    return currentTotal < bestTotal ? current : best;
  });
}

/**
 * Retorna a cotação selecionada pelo usuário ou, caso nenhuma esteja marcada, a de menor preço.
 */
export function getSelectedOrBestQuote(material: MaterialItem): MaterialQuote | null {
  if (material.quotes.length === 0) return null;
  return material.quotes.find((q) => q.isSelected) ?? getBestQuote(material);
}

/**
 * Retorna o custo efetivo do material (cotação escolhida/melhor cotação ou valor estimado inicial).
 */
export function getMaterialEffectiveTotal(material: MaterialItem): number {
  const chosen = getSelectedOrBestQuote(material);
  if (chosen) {
    return getQuoteTotalCost(chosen, material.quantity);
  }
  return roundMoney(material.quantity * material.estimatedUnitPrice);
}

/**
 * Calcula a economia obtida ao cotar em mais de um fornecedor (maior cotação - cotação escolhida/melhor).
 */
export function getMaterialSavings(material: MaterialItem): number {
  if (material.quotes.length < 2) return 0;
  const totals = material.quotes.map((q) => getQuoteTotalCost(q, material.quantity));
  const highest = Math.max(...totals);
  const chosen = getSelectedOrBestQuote(material);
  if (!chosen) return 0;
  const chosenTotal = getQuoteTotalCost(chosen, material.quantity);
  return roundMoney(Math.max(0, highest - chosenTotal));
}

/**
 * Consolida indicadores da lista de materiais da obra.
 */
export function calculateMaterialsSummary(materials: MaterialItem[]): MaterialsSummary {
  let toBuyCount = 0;
  let quotedCount = 0;
  let purchasedCount = 0;
  let deliveredCount = 0;
  let totalEstimatedOrQuoted = 0;
  let pendingPurchaseTotal = 0;
  let totalSavingsFromQuotes = 0;

  for (const item of materials) {
    const total = getMaterialEffectiveTotal(item);
    totalEstimatedOrQuoted = roundMoney(totalEstimatedOrQuoted + total);
    totalSavingsFromQuotes = roundMoney(totalSavingsFromQuotes + getMaterialSavings(item));

    switch (item.status) {
      case "a_comprar":
        toBuyCount += 1;
        pendingPurchaseTotal = roundMoney(pendingPurchaseTotal + total);
        break;
      case "cotado":
        quotedCount += 1;
        pendingPurchaseTotal = roundMoney(pendingPurchaseTotal + total);
        break;
      case "comprado":
        purchasedCount += 1;
        break;
      case "entregue":
        deliveredCount += 1;
        break;
    }
  }

  return {
    totalItems: materials.length,
    toBuyCount,
    quotedCount,
    purchasedCount,
    deliveredCount,
    totalEstimatedOrQuoted,
    pendingPurchaseTotal,
    totalSavingsFromQuotes,
  };
}

/**
 * Monta link direto de WhatsApp (padrão Brasil +55 quando DDD + número sem DDI).
 */
export function buildWhatsAppUrl(phone: string, message?: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const normalized = digits.length <= 11 ? `55${digits}` : digits;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${query}`;
}
