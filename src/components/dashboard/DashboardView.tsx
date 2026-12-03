"use client";

import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CalendarClock,
  Check,
  Layers,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EXPENSE_CATEGORY_COLORS } from "@/lib/domain/templates";
import { formatCurrency, formatDateBR } from "@/lib/utils";
import type { FinancialSummary, Project } from "@/types/obra";

interface DashboardViewProps {
  project: Project;
  summary: FinancialSummary;
  onMarkInstallmentPaid: (expenseId: string, installmentId: string) => Promise<void>;
  onNavigateTab: (tab: "expenses" | "phases") => void;
  onOpenNewExpense: () => void;
}

/**
 * Barra de progresso técnica segmentada em 20 blocos discretos (referência Stitch + DESIGN.md).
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
  const activePhasesList = summary.phaseBreakdown
    .filter((p) => p.plannedBudget > 0 || p.spentAmount > 0)
    .slice(0, 6);

  const maxPhaseValue = Math.max(
    1,
    ...activePhasesList.map((p) => Math.max(p.plannedBudget, p.spentAmount))
  );
  const maxMonthTotal = Math.max(
    1,
    ...summary.monthlyCashflow.map((m) => m.totalAmount)
  );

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
      {/* Cabeçalho técnico da prancha (inspirado na revisão Stitch) */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            {project.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Badge variant="warning">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
              {activePhasesCount}{" "}
              {activePhasesCount === 1 ? "etapa em execução" : "etapas em execução"}
            </Badge>
            {project.address && <span className="text-xs text-[#52525B]">{project.address}</span>}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 text-xs sm:items-end">
          {project.startDate && (
            <div className="font-data inline-flex items-center gap-1.5 text-[11px] text-[#52525B]">
              <Calendar className="h-3.5 w-3.5 text-[#52525B]" strokeWidth={1.75} />
              <span>INÍCIO:</span>
              <strong className="text-[#18181B]">{formatDateBR(project.startDate)}</strong>
            </div>
          )}
          {project.targetEndDate && (
            <div className="font-data inline-flex items-center gap-1.5 text-[11px] text-[#52525B]">
              <CalendarCheck className="h-3.5 w-3.5 text-[#52525B]" strokeWidth={1.75} />
              <span>ENTREGA PREVISTA:</span>
              <strong className="text-[#18181B]">{formatDateBR(project.targetEndDate)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Faixa horizontal única com 4 KPIs divididos por 1px (#E4E2DD) */}
      <section className="grid overflow-hidden rounded-lg border border-[#E4E2DD] bg-white sm:grid-cols-2 xl:grid-cols-4">
        <div className="border-b border-[#E4E2DD] p-5 sm:border-r xl:border-b-0">
          <span className="font-data block text-[11px] font-medium tracking-wider text-[#52525B] uppercase">
            Orçamento previsto
          </span>
          <p className="font-data mt-2 text-2xl font-bold text-[#18181B]">
            {formatCurrency(summary.totalBudget)}
          </p>
        </div>

        <div className="border-b border-[#E4E2DD] p-5 xl:border-r xl:border-b-0">
          <span className="font-data block text-[11px] font-medium tracking-wider text-[#52525B] uppercase">
            Total pago
          </span>
          <p className="font-data mt-2 text-2xl font-bold text-[#15803D]">
            {formatCurrency(summary.totalPaid)}
          </p>
        </div>

        <div className="border-b border-[#E4E2DD] p-5 sm:border-r sm:border-b-0">
          <span className="font-data block text-[11px] font-medium tracking-wider text-[#52525B] uppercase">
            A pagar
          </span>
          <p className="font-data mt-2 text-2xl font-bold text-[#B45309]">
            {formatCurrency(summary.totalPending)}
          </p>
        </div>

        <div className="p-5">
          <span className="font-data block text-[11px] font-medium tracking-wider text-[#52525B] uppercase">
            {isBudgetExceeded ? "Estouro de orçamento" : "Saldo disponível"}
          </span>
          <p
            className={`font-data mt-2 text-2xl font-bold ${
              isBudgetExceeded ? "text-[#B91C1C]" : "text-[#18181B]"
            }`}
          >
            {formatCurrency(summary.remainingBudget)}
          </p>
        </div>
      </section>

      {/* Barras de progresso segmentadas — Execução Financeira & Avanço Físico */}
      <section className="grid gap-6 rounded-lg border border-[#E4E2DD] bg-white p-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <Wallet className="h-4 w-4 text-[#EA580C]" strokeWidth={1.75} />
              Execução Financeira
            </span>
            <span
              className={`font-data text-xs font-bold ${
                summary.budgetUsagePct > 100
                  ? "text-[#B91C1C]"
                  : summary.budgetUsagePct > 85
                    ? "text-[#B45309]"
                    : "text-[#EA580C]"
              }`}
            >
              {summary.budgetUsagePct.toFixed(1).replace(".", ",")}%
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
          <div className="font-data flex items-center justify-between text-[11px] text-[#52525B]">
            <span>{formatCurrency(summary.totalCommitted)} comprometidos</span>
            <span>Meta: {formatCurrency(summary.totalBudget)}</span>
          </div>
        </div>

        <div className="space-y-2.5 md:border-l md:border-[#E4E2DD] md:pl-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <Layers className="h-4 w-4 text-[#15803D]" strokeWidth={1.75} />
              Avanço Físico Ponderado
            </span>
            <span className="font-data text-xs font-bold text-[#15803D]">
              {summary.physicalProgressPct},0%
            </span>
          </div>
          <SegmentedProgressBar
            percentage={summary.physicalProgressPct}
            fillClassName="bg-[#15803D]"
          />
          <div className="font-data flex items-center justify-between text-[11px] text-[#52525B]">
            <span>
              {completedPhasesCount} concluídas • {activePhasesCount} em execução
            </span>
            <span>Total: {summary.phaseBreakdown.length} etapas</span>
          </div>
        </div>
      </section>

      {/* Alerta objetivo de estouro em etapas */}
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

      {/* Grid 2 Colunas: Previsto vs Realizado (barras horizontais duplas) + Composição de Custos */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-[#E4E2DD] bg-white p-5 lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#18181B]">
                Previsto vs Realizado por Etapa
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B]">
                Comparativo financeiro acumulado por fase construtiva
              </p>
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

          {activePhasesList.length === 0 ? (
            <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-[#E4E2DD] text-xs text-[#52525B]">
              Cadastre etapas e lançamentos para ver o comparativo.
            </div>
          ) : (
            <div className="space-y-4">
              {activePhasesList.map((phase) => {
                const plannedWidth = Math.max(
                  2,
                  Math.round((phase.plannedBudget / maxPhaseValue) * 100)
                );
                const spentWidth =
                  phase.spentAmount > 0
                    ? Math.max(2, Math.round((phase.spentAmount / maxPhaseValue) * 100))
                    : 0;

                return (
                  <div key={phase.phaseId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-[#18181B]">
                        {phase.phaseName}
                      </span>
                      <span className="font-data shrink-0 text-[11px]">
                        <strong
                          className={
                            phase.isOverBudget ? "text-[#B91C1C]" : "text-[#18181B]"
                          }
                        >
                          {formatCurrency(phase.spentAmount)}
                        </strong>
                        <span className="text-[#52525B]">
                          {" "}
                          / {formatCurrency(phase.plannedBudget)}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[#F7F6F2]">
                        <div
                          className="h-full rounded-[2px] bg-[#D6D3CD]"
                          style={{ width: `${plannedWidth}%` }}
                        />
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[#F7F6F2]">
                        <div
                          className={`h-full rounded-[2px] ${
                            phase.isOverBudget ? "bg-[#B91C1C]" : "bg-[#EA580C]"
                          }`}
                          style={{ width: `${spentWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Composição de Custos por Categoria */}
        <section className="flex flex-col justify-between rounded-lg border border-[#E4E2DD] bg-white p-5 lg:col-span-6">
          <div>
            <div className="mb-5">
              <h2 className="text-base font-semibold text-[#18181B]">
                Composição de Custos por Categoria
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B]">
                Distribuição do total comprometido (
                <span className="font-data">{formatCurrency(summary.totalCommitted)}</span>)
              </p>
            </div>

            {summary.categoryBreakdown.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center rounded-md border border-dashed border-[#E4E2DD] p-4 text-center">
                <p className="text-xs text-[#52525B]">Sem lançamentos registrados.</p>
                <button
                  type="button"
                  onClick={onOpenNewExpense}
                  className="mt-3 rounded-md bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  Novo lançamento
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Barra horizontal empilhada */}
                <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-[3px] bg-[#EFECE6]">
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

                {/* Tabela alinhada CATEGORIA | PART. | VALOR */}
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="font-data border-b border-[#E4E2DD] text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                      <th className="pb-2">Categoria</th>
                      <th className="pb-2 text-right">Part.</th>
                      <th className="pb-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E2DD]">
                    {summary.categoryBreakdown.map((item) => (
                      <tr key={item.category}>
                        <td className="py-3">
                          <span className="inline-flex items-center gap-2 font-medium text-[#18181B]">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                              style={{ backgroundColor: EXPENSE_CATEGORY_COLORS[item.category] }}
                            />
                            {item.label}
                          </span>
                        </td>
                        <td className="font-data py-3 text-right text-[#52525B]">
                          {item.percentage.toFixed(1).replace(".", ",")}%
                        </td>
                        <td className="font-data py-3 text-right font-semibold text-[#18181B]">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Projeção de Fluxo de Caixa Mensal (Pago vs. A Vencer mês a mês) */}
      {summary.monthlyCashflow.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E2DD] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">Fluxo de Caixa Mensal</h2>
              <p className="text-xs text-[#52525B]">
                Histórico desembolsado e projeção de parcelas a vencer mês a mês
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#52525B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#15803D]" />
                Pago
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D97706]" />
                A vencer
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="font-data border-b border-[#E4E2DD] bg-[#F7F6F2] text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                  <th className="px-5 py-2.5">Mês</th>
                  <th className="px-4 py-2.5">Distribuição</th>
                  <th className="px-4 py-2.5 text-right">Pago</th>
                  <th className="px-4 py-2.5 text-right">A Vencer</th>
                  <th className="px-5 py-2.5 text-right">Total do Mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {summary.monthlyCashflow.map((month) => {
                  const paidWidth = Math.round((month.paidAmount / maxMonthTotal) * 100);
                  const pendingWidth = Math.round((month.pendingAmount / maxMonthTotal) * 100);
                  return (
                    <tr
                      key={month.monthKey}
                      className={month.isCurrentMonth ? "bg-[#FFF7ED]/60" : "hover:bg-[#F7F6F2]/60"}
                    >
                      <td className="font-data whitespace-nowrap px-5 py-2.5">
                        <span className="font-semibold text-[#18181B] uppercase">
                          {month.label}
                        </span>
                        {month.isCurrentMonth && (
                          <span className="ml-2 text-[10px] font-semibold text-[#EA580C] uppercase">
                            · Atual
                          </span>
                        )}
                      </td>
                      <td className="w-1/3 px-4 py-2.5">
                        <div className="flex h-2.5 w-full overflow-hidden rounded-[2px] bg-[#EFECE6]">
                          {paidWidth > 0 && (
                            <div
                              className="h-full bg-[#15803D]"
                              style={{ width: `${paidWidth}%` }}
                            />
                          )}
                          {pendingWidth > 0 && (
                            <div
                              className="h-full bg-[#D97706]"
                              style={{ width: `${pendingWidth}%` }}
                            />
                          )}
                        </div>
                      </td>
                      <td className="font-data whitespace-nowrap px-4 py-2.5 text-right text-[#15803D]">
                        {formatCurrency(month.paidAmount)}
                      </td>
                      <td className="font-data whitespace-nowrap px-4 py-2.5 text-right text-[#B45309]">
                        {formatCurrency(month.pendingAmount)}
                      </td>
                      <td className="font-data whitespace-nowrap px-5 py-2.5 text-right font-bold text-[#18181B]">
                        {formatCurrency(month.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tabela técnica de Próximos Vencimentos */}
      <section className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E2DD] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#18181B]" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-[#18181B]">Próximos Vencimentos</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-data hidden text-[11px] font-medium text-[#52525B] uppercase sm:inline">
              {summary.upcomingInstallments.length} pendente(s)
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab("expenses")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              Ver extrato
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {summary.upcomingInstallments.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#15803D]">
            Nenhuma parcela em aberto no momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="font-data border-b border-[#E4E2DD] bg-[#F7F6F2] text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                  <th className="px-5 py-2.5">Lançamento</th>
                  <th className="px-4 py-2.5">Etapa</th>
                  <th className="px-4 py-2.5">Situação</th>
                  <th className="px-4 py-2.5 text-right">Vencimento</th>
                  <th className="px-4 py-2.5 text-right">Valor</th>
                  <th className="px-5 py-2.5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {summary.upcomingInstallments.slice(0, 6).map((item) => (
                  <tr key={item.installmentId} className="hover:bg-[#F7F6F2]/60">
                    <td className="px-5 py-3">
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
                            : `Vence em ${item.daysUntilDue}d`}
                        </Badge>
                      ) : (
                        <span className="text-xs text-[#52525B]">Programada</span>
                      )}
                    </td>
                    <td className="font-data whitespace-nowrap px-4 py-3 text-right text-[#52525B]">
                      {formatDateBR(item.dueDate)}
                    </td>
                    <td className="font-data whitespace-nowrap px-4 py-3 text-right font-semibold text-[#18181B]">
                      {formatCurrency(item.amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onMarkInstallmentPaid(item.expenseId, item.installmentId)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] transition hover:border-[#15803D] hover:bg-[#DCFCE7] hover:text-[#15803D]"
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
