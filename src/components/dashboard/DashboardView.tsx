"use client";

import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/Badge";
import { EXPENSE_CATEGORY_COLORS } from "@/lib/domain/templates";
import { formatCurrency, formatDateBR, formatShortCurrency } from "@/lib/utils";
import type { FinancialSummary, Project } from "@/types/obra";

interface DashboardViewProps {
  project: Project;
  summary: FinancialSummary;
  onMarkInstallmentPaid: (expenseId: string, installmentId: string) => Promise<void>;
  onNavigateTab: (tab: "expenses" | "phases") => void;
  onOpenNewExpense: () => void;
}

/**
 * Barra de progresso técnica segmentada em 20 blocos discretos (estilo prancha de engenharia).
 */
function SegmentedProgressBar({
  percentage,
  fillClassName,
}: {
  percentage: number;
  fillClassName: string;
}) {
  const totalSegments = 20;
  const filledSegments = Math.min(
    totalSegments,
    Math.max(0, Math.round((Math.min(100, percentage) / 100) * totalSegments))
  );

  return (
    <div
      className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1"
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: totalSegments }, (_, index) => (
        <span
          key={index}
          className={`h-2.5 rounded-[2px] ${
            index < filledSegments ? fillClassName : "bg-[#EFECE6]"
          }`}
        />
      ))}
    </div>
  );
}

export function DashboardView({
  project,
  summary,
  onMarkInstallmentPaid,
  onNavigateTab,
  onOpenNewExpense,
}: DashboardViewProps) {
  const chartPhases = summary.phaseBreakdown
    .filter((p) => p.plannedBudget > 0 || p.spentAmount > 0)
    .slice(0, 8)
    .map((p) => ({
      name: p.phaseName.length > 14 ? `${p.phaseName.slice(0, 13)}…` : p.phaseName,
      fullName: p.phaseName,
      Previsto: p.plannedBudget,
      Realizado: p.spentAmount,
    }));

  const isBudgetExceeded = summary.remainingBudget < 0;
  const overBudgetPhases = summary.phaseBreakdown.filter((p) => p.isOverBudget);
  const activePhasesCount = summary.phaseBreakdown.filter(
    (p) => p.status === "em_andamento"
  ).length;
  const completedPhasesCount = summary.phaseBreakdown.filter(
    (p) => p.status === "concluida"
  ).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho técnico da prancha */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[11px] font-semibold tracking-wider text-[#EA580C] uppercase">
            Painel Geral • {activePhasesCount} etapas em execução
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            {project.name}
          </h1>
          {project.address && <p className="mt-0.5 text-xs text-[#52525B]">{project.address}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {project.startDate && (
            <div className="rounded-md border border-[#E4E2DD] bg-white px-3 py-1.5">
              <span className="text-[#52525B]">Início: </span>
              <span className="font-data font-semibold text-[#18181B]">
                {formatDateBR(project.startDate)}
              </span>
            </div>
          )}
          {project.targetEndDate && (
            <div className="rounded-md border border-[#E4E2DD] bg-white px-3 py-1.5">
              <span className="text-[#52525B]">Entrega prevista: </span>
              <span className="font-data font-semibold text-[#18181B]">
                {formatDateBR(project.targetEndDate)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Faixa de 4 KPIs essenciais em grade estruturada 1px */}
      <section className="grid overflow-hidden rounded-lg border border-[#E4E2DD] bg-white sm:grid-cols-2 xl:grid-cols-4">
        <div className="border-b border-[#E4E2DD] p-5 sm:border-r xl:border-b-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52525B]">Orçamento previsto</span>
            <span className="font-data text-[11px] text-[#52525B]">
              {summary.budgetUsagePct.toFixed(1)}% usado
            </span>
          </div>
          <p className="font-data mt-2 text-2xl font-bold text-[#18181B]">
            {formatCurrency(summary.totalBudget)}
          </p>
          <p className="mt-1.5 text-xs text-[#52525B]">
            Comprometido:{" "}
            <span className="font-data font-medium text-[#18181B]">
              {formatCurrency(summary.totalCommitted)}
            </span>
          </p>
        </div>

        <div className="border-b border-[#E4E2DD] p-5 xl:border-r xl:border-b-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52525B]">Total pago</span>
            <span className="h-2 w-2 rounded-full bg-[#15803D]" />
          </div>
          <p className="font-data mt-2 text-2xl font-bold text-[#15803D]">
            {formatCurrency(summary.totalPaid)}
          </p>
          <p className="mt-1.5 text-xs text-[#52525B]">Desembolso efetivado em caixa</p>
        </div>

        <div className="border-b border-[#E4E2DD] p-5 sm:border-r sm:border-b-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52525B]">A pagar</span>
            <span className="font-data text-[11px] font-medium text-[#B45309]">
              {summary.upcomingInstallments.length} aberto(s)
            </span>
          </div>
          <p className="font-data mt-2 text-2xl font-bold text-[#B45309]">
            {formatCurrency(summary.totalPending)}
          </p>
          <p className="mt-1.5 text-xs text-[#52525B]">Parcelas e contas pendentes</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52525B]">
              {isBudgetExceeded ? "Estouro orçamentário" : "Saldo disponível"}
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                isBudgetExceeded ? "bg-[#B91C1C]" : "bg-[#EA580C]"
              }`}
            />
          </div>
          <p
            className={`font-data mt-2 text-2xl font-bold ${
              isBudgetExceeded ? "text-[#B91C1C]" : "text-[#18181B]"
            }`}
          >
            {formatCurrency(summary.remainingBudget)}
          </p>
          <p className="mt-1.5 text-xs text-[#52525B]">
            {completedPhasesCount}/{summary.phaseBreakdown.length} etapas concluídas
          </p>
        </div>
      </section>

      {/* Barras segmentadas: Orçado vs. Realizado e Avanço Físico */}
      <section className="grid gap-6 rounded-lg border border-[#E4E2DD] bg-white p-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#18181B] uppercase">
              Execução Financeira (Orçado vs. Realizado)
            </span>
            <span
              className={`font-data text-sm font-bold ${
                summary.budgetUsagePct > 100
                  ? "text-[#B91C1C]"
                  : summary.budgetUsagePct > 85
                    ? "text-[#B45309]"
                    : "text-[#EA580C]"
              }`}
            >
              {summary.budgetUsagePct.toFixed(1)}%
            </span>
          </div>
          <SegmentedProgressBar
            percentage={summary.budgetUsagePct}
            fillClassName={
              summary.budgetUsagePct > 100
                ? "bg-[#B91C1C]"
                : summary.budgetUsagePct > 85
                  ? "bg-[#D97706]"
                  : "bg-[#EA580C]"
            }
          />
          <p className="font-data text-[11px] text-[#52525B]">
            {formatCurrency(summary.totalCommitted)} / {formatCurrency(summary.totalBudget)}
          </p>
        </div>

        <div className="space-y-2.5 md:border-l md:border-[#E4E2DD] md:pl-6">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#18181B] uppercase">
              Avanço Físico Ponderado
            </span>
            <span className="font-data text-sm font-bold text-[#15803D]">
              {summary.physicalProgressPct}%
            </span>
          </div>
          <SegmentedProgressBar
            percentage={summary.physicalProgressPct}
            fillClassName="bg-[#15803D]"
          />
          <p className="font-data text-[11px] text-[#52525B]">
            {completedPhasesCount} concluídas • {activePhasesCount} em execução •{" "}
            {summary.phaseBreakdown.length} etapas totais
          </p>
        </div>
      </section>

      {/* Alerta objetivo de fases acima do previsto */}
      {overBudgetPhases.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]"
              strokeWidth={1.75}
            />
            <div className="text-xs">
              <p className="font-semibold text-[#B91C1C]">
                Estouro de orçamento em {overBudgetPhases.length}{" "}
                {overBudgetPhases.length === 1 ? "etapa" : "etapas"}
              </p>
              <p className="font-data mt-0.5 text-[#991B1B]">
                {overBudgetPhases
                  .map((p) => `${p.phaseName} (+${formatCurrency(Math.abs(p.variance))})`)
                  .join(" | ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("phases")}
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-[#B91C1C]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2] sm:self-auto"
          >
            Revisar etapas
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Gráficos: Previsto vs. Realizado + Distribuição por Categoria */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-[#E4E2DD] bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-[#E4E2DD] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">
                Previsto vs. Realizado por Etapa
              </h2>
              <p className="text-xs text-[#52525B]">Comparativo orçamentário por fase da obra</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#52525B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D6D3CD]" />
                Previsto
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#EA580C]" />
                Realizado
              </span>
            </div>
          </div>

          {chartPhases.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-[#E4E2DD] text-xs text-[#52525B]">
              Cadastre etapas e lançamentos para gerar o comparativo.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPhases} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#E4E2DD" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#52525B" }}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={54}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#52525B" }}
                    tickFormatter={(v) => formatShortCurrency(Number(v))}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(Number(value))}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ""}
                    contentStyle={{
                      borderRadius: "6px",
                      borderColor: "#E4E2DD",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="Previsto" fill="#D6D3CD" radius={[3, 3, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="Realizado" fill="#EA580C" radius={[3, 3, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Distribuição por categoria em formato técnico/analítico */}
        <section className="rounded-lg border border-[#E4E2DD] bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-[#E4E2DD] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">Composição por Categoria</h2>
              <p className="text-xs text-[#52525B]">Peso percentual no custo comprometido</p>
            </div>
            <TrendingUp className="h-4 w-4 text-[#52525B]" strokeWidth={1.75} />
          </div>

          {summary.categoryBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-md border border-dashed border-[#E4E2DD] p-4 text-center">
              <p className="text-xs text-[#52525B]">Sem lançamentos financeiros registrados.</p>
              <button
                type="button"
                onClick={onOpenNewExpense}
                className="mt-3 rounded-md bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
              >
                Novo lançamento
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Barra empilhada única de composição */}
              <div className="flex h-3 w-full overflow-hidden rounded bg-[#EFECE6]">
                {summary.categoryBreakdown.map((item) => (
                  <div
                    key={item.category}
                    title={`${item.label}: ${item.percentage.toFixed(1)}%`}
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: EXPENSE_CATEGORY_COLORS[item.category],
                    }}
                  />
                ))}
              </div>

              <div className="divide-y divide-[#E4E2DD] border-y border-[#E4E2DD]">
                {summary.categoryBreakdown.map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-[2px]"
                        style={{ backgroundColor: EXPENSE_CATEGORY_COLORS[item.category] }}
                      />
                      <span className="font-medium text-[#18181B]">{item.label}</span>
                    </div>
                    <div className="font-data flex items-center gap-3">
                      <span className="text-[#52525B]">{item.percentage.toFixed(1)}%</span>
                      <span className="w-28 text-right font-semibold text-[#18181B]">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#52525B]">Total comprometido</span>
                <span className="font-data font-bold text-[#18181B]">
                  {formatCurrency(summary.totalCommitted)}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Tabela técnica de Próximos Vencimentos */}
      <section className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E2DD] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#EA580C]" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">Próximos Vencimentos</h2>
              <p className="text-xs text-[#52525B]">
                Parcelas pendentes ordenadas por data de vencimento
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("expenses")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
          >
            Ver extrato
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {summary.upcomingInstallments.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#15803D]">
            Nenhuma parcela em aberto no momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E2DD] bg-[#F7F6F2] text-[11px] font-semibold text-[#52525B] uppercase">
                  <th className="px-5 py-2.5">Vencimento</th>
                  <th className="px-4 py-2.5">Lançamento</th>
                  <th className="px-4 py-2.5">Etapa</th>
                  <th className="px-4 py-2.5">Situação</th>
                  <th className="px-4 py-2.5 text-right">Valor</th>
                  <th className="px-5 py-2.5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {summary.upcomingInstallments.slice(0, 6).map((item) => (
                  <tr key={item.installmentId} className="hover:bg-[#F7F6F2]/60">
                    <td className="font-data whitespace-nowrap px-5 py-3 font-medium text-[#18181B]">
                      {formatDateBR(item.dueDate)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#18181B]">
                        {item.expenseDescription}
                      </span>
                      {item.totalInstallments > 1 && (
                        <span className="font-data ml-2 text-[11px] text-[#52525B]">
                          ({item.installmentNumber}/{item.totalInstallments})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#52525B]">{item.phaseName}</td>
                    <td className="px-4 py-3">
                      {item.isOverdue ? (
                        <Badge variant="danger">Atrasada {Math.abs(item.daysUntilDue)}d</Badge>
                      ) : item.daysUntilDue <= 7 ? (
                        <Badge variant="warning">
                          {item.daysUntilDue === 0
                            ? "Vence hoje"
                            : `Em ${item.daysUntilDue}d`}
                        </Badge>
                      ) : (
                        <Badge variant="default">Programada</Badge>
                      )}
                    </td>
                    <td className="font-data whitespace-nowrap px-4 py-3 text-right font-semibold text-[#18181B]">
                      {formatCurrency(item.amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onMarkInstallmentPaid(item.expenseId, item.installmentId)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-semibold text-[#15803D] transition hover:bg-[#15803D] hover:text-white"
                      >
                        <Check className="h-3 w-3" strokeWidth={2} />
                        Dar baixa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
