import { getQuoteTotalCost } from "@/lib/domain/materials";
import type { MaterialItem, MaterialQuote } from "@/types/obra";

/**
 * Textos e recortes da tela Início: transformam os números da obra em frases
 * que o dono da obra lê sem precisar interpretar um painel.
 */

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WEEKDAYS_LONG = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];
const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function parseISO(isoDate: string): Date {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function dayOfMonthPT(date: Date): string {
  const day = date.getUTCDate();
  return day === 1 ? "1º" : String(day);
}

function shortDayMonth(date: Date): string {
  return `${date.getUTCDate()}/${date.getUTCMonth() + 1}`;
}

/** Dias corridos entre duas datas ISO (positivo quando `toISO` é depois). */
export function diffDays(fromISO: string, toISO: string): number {
  return Math.round((parseISO(toISO).getTime() - parseISO(fromISO).getTime()) / 86_400_000);
}

/** "Quinta-feira, 3 de dezembro" */
export function formatLongDatePT(isoDate: string): string {
  const date = parseISO(isoDate);
  return `${WEEKDAYS_LONG[date.getUTCDay()]}, ${dayOfMonthPT(date)} de ${MONTHS[date.getUTCMonth()]}`;
}

/** "Terça, 1º de dezembro" */
export function formatVisitDatePT(isoDate: string): string {
  const date = parseISO(isoDate);
  return `${capitalize(WEEKDAYS[date.getUTCDay()] ?? "")}, ${dayOfMonthPT(date)} de ${MONTHS[date.getUTCMonth()]}`;
}

/** "3 de junho de 2027" */
export function formatFullDatePT(isoDate: string): string {
  const date = parseISO(isoDate);
  return `${dayOfMonthPT(date)} de ${MONTHS[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

/** "Venceu domingo, 29/11" · "Vence hoje" · "Vence segunda, 7/12" · "Vence em 19/12" */
export function formatDueLabel(dueISO: string, todayISO: string): string {
  const days = diffDays(todayISO, dueISO);
  const due = parseISO(dueISO);
  const weekday = WEEKDAYS[due.getUTCDay()];

  if (days === 0) return "Vence hoje";
  if (days === 1) return "Vence amanhã";
  if (days === -1) return "Venceu ontem";
  if (days < 0) {
    return days >= -6 ? `Venceu ${weekday}, ${shortDayMonth(due)}` : `Venceu em ${shortDayMonth(due)}`;
  }
  return days <= 6 ? `Vence ${weekday}, ${shortDayMonth(due)}` : `Vence em ${shortDayMonth(due)}`;
}

/** Valor em reais sem centavos quando o número é redondo: "R$ 170.580" / "R$ 8.266,67". */
export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(safe);
}

export interface OverviewHeadline {
  /** Frase sobre o quanto da casa está construído. */
  progress: string;
  /** Frase sobre a relação entre dinheiro comprometido e obra feita. */
  money: string;
}

export function buildHeadline(params: {
  physicalProgressPct: number;
  budgetUsagePct: number;
  remainingBudget: number;
  hasExpenses: boolean;
}): OverviewHeadline {
  const { physicalProgressPct: built, budgetUsagePct: used, remainingBudget, hasExpenses } = params;

  let progress: string;
  if (built >= 100) progress = "A obra está concluída.";
  else if (built >= 90) progress = "Falta pouco para terminar.";
  else if (built >= 60) progress = "A maior parte da casa está de pé.";
  else if (built >= 50) progress = "Metade da casa está de pé.";
  else if (built >= 40) progress = "Quase metade da casa está de pé.";
  else if (built >= 15) progress = "A casa começa a tomar forma.";
  else if (built > 0) progress = "A obra está no começo.";
  else progress = "A obra ainda não começou.";

  let money: string;
  const gap = used - built;
  if (remainingBudget < 0) money = "O orçamento estourou.";
  else if (!hasExpenses) money = "Nenhum gasto lançado ainda.";
  else if (gap > 10) money = "O dinheiro está bem à frente da obra.";
  else if (gap > 3) money = "O dinheiro anda um pouco à frente da obra.";
  else if (gap < -3) money = "A obra anda à frente do dinheiro.";
  else money = "Dinheiro e obra andam juntos.";

  return { progress, money };
}

/** Rótulo de momento de uma etapa em andamento. */
export function describePhaseMoment(progressPct: number): string {
  if (progressPct >= 75) return "quase pronta";
  if (progressPct >= 35) return "no meio";
  return "começando";
}

export interface PerTenPart {
  label: string;
  parts: number;
}

/**
 * Reparte 10 "partes" entre as categorias na proporção dos valores
 * (maiores restos), para a frase "de cada R$ 10 gastos...".
 */
export function splitPerTen(items: Array<{ label: string; amount: number }>): PerTenPart[] {
  const positive = items.filter((item) => item.amount > 0);
  const total = positive.reduce((acc, item) => acc + item.amount, 0);
  if (total <= 0) return [];

  const shares = positive.map((item) => {
    const exact = (item.amount / total) * 10;
    return { label: item.label, parts: Math.floor(exact), rest: exact - Math.floor(exact) };
  });

  let missing = 10 - shares.reduce((acc, item) => acc + item.parts, 0);
  [...shares]
    .sort((a, b) => b.rest - a.rest)
    .forEach((item) => {
      if (missing > 0) {
        item.parts += 1;
        missing -= 1;
      }
    });

  return shares
    .filter((item) => item.parts > 0)
    .sort((a, b) => b.parts - a.parts)
    .map(({ label, parts }) => ({ label, parts }));
}

/** "R$ 7 foram em material, R$ 2 em mão de obra e R$ 1 em projeto e taxas" */
export function formatPerTenSentence(parts: PerTenPart[]): string {
  if (parts.length === 0) return "";
  const pieces = parts.map((item, index) => {
    const verb = index === 0 ? (item.parts === 1 ? "foi em " : "foram em ") : "em ";
    return `R$ ${item.parts} ${verb}${item.label.toLowerCase()}`;
  });
  if (pieces.length === 1) return pieces[0] ?? "";
  return `${pieces.slice(0, -1).join(", ")} e ${pieces[pieces.length - 1]}`;
}

export interface NextPurchase {
  material: MaterialItem;
  /** Cotações ordenadas da mais barata para a mais cara (total com frete). */
  quotes: Array<{ quote: MaterialQuote; total: number }>;
  estimatedTotal: number;
  /** Quanto a melhor cotação fica abaixo (positivo) ou acima (negativo) do estimado. */
  belowEstimate: number;
}

/** Maior compra ainda não fechada que já tem cotação. */
export function pickNextPurchase(materials: MaterialItem[]): NextPurchase | null {
  const candidates = materials
    .filter(
      (item) =>
        (item.status === "a_comprar" || item.status === "cotado") && item.quotes.length > 0
    )
    .map((material) => {
      const quotes = material.quotes
        .map((quote) => ({ quote, total: getQuoteTotalCost(quote, material.quantity) }))
        .sort((a, b) => a.total - b.total);
      const estimatedTotal = Math.round(material.quantity * material.estimatedUnitPrice * 100) / 100;
      const best = quotes[0]?.total ?? estimatedTotal;
      return {
        material,
        quotes,
        estimatedTotal,
        belowEstimate: Math.round((estimatedTotal - best) * 100) / 100,
      };
    });

  if (candidates.length === 0) return null;
  return candidates.reduce((biggest, current) =>
    (current.quotes[0]?.total ?? 0) > (biggest.quotes[0]?.total ?? 0) ? current : biggest
  );
}
