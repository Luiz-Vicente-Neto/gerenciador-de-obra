"use client";

import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  PiggyBank,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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

  return (
    <div className="space-y-6">
      {/* Cabeçalho contextual da obra */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Visão Geral da Obra
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            {project.name}
          </h1>
          {project.address && <p className="text-sm text-slate-500">{project.address}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {project.startDate && (
            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              Início: <strong className="text-slate-700">{formatDateBR(project.startDate)}</strong>
            </span>
          )}
          {project.targetEndDate && (
            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              Previsão:{" "}
              <strong className="text-slate-700">{formatDateBR(project.targetEndDate)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Cards de KPIs Financeiros */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Orçamento Previsto</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(summary.totalBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Comprometido:{" "}
            <strong className="text-slate-800 tabular-nums">
              {formatCurrency(summary.totalCommitted)}
            </strong>{" "}
            ({summary.budgetUsagePct.toFixed(1)}%)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Pago (Caixa)</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {formatCurrency(summary.totalPaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Já desembolsado até hoje
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">A Pagar (Pendente)</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-amber-700 tabular-nums">
            {formatCurrency(summary.totalPending)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.upcomingInstallments.length}{" "}
            {summary.upcomingInstallments.length === 1 ? "parcela em aberto" : "parcelas em aberto"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {isBudgetExceeded ? "Estouro de Orçamento" : "Saldo Disponível"}
            </span>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isBudgetExceeded
                  ? "bg-rose-50 text-rose-700"
                  : "bg-orange-50 text-orange-700"
              }`}
            >
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${
              isBudgetExceeded ? "text-rose-700" : "text-slate-900"
            }`}
          >
            {formatCurrency(summary.remainingBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isBudgetExceeded
              ? "Acima do orçamento total planejado"
              : "Margem livre frente ao comprometido"}
          </p>
        </div>
      </div>

      {/* Comparativo Financeiro vs. Físico */}
      <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-800">Consumo do Orçamento</span>
            <span className="font-bold text-orange-700 tabular-nums">
              {summary.budgetUsagePct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                summary.budgetUsagePct > 100
                  ? "bg-rose-600"
                  : summary.budgetUsagePct > 85
                    ? "bg-amber-500"
                    : "bg-orange-600"
              }`}
              style={{ width: `${Math.min(100, summary.budgetUsagePct)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {formatCurrency(summary.totalCommitted)} comprometidos de{" "}
            {formatCurrency(summary.totalBudget)}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-800">Avanço Físico das Fases</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              {summary.physicalProgressPct}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${Math.min(100, summary.physicalProgressPct)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Média ponderada pelo orçamento planejado das {summary.phaseBreakdown.length} etapas
          </p>
        </div>
      </div>

      {/* Alerta de fases acima do orçamento */}
      {overBudgetPhases.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                Atenção: {overBudgetPhases.length}{" "}
                {overBudgetPhases.length === 1
                  ? "fase ultrapassou o orçamento previsto"
                  : "fases ultrapassaram o orçamento previsto"}
              </p>
              <p className="mt-0.5 text-xs text-rose-800">
                {overBudgetPhases
                  .map(
                    (p) =>
                      `${p.phaseName} (+${formatCurrency(Math.abs(p.variance))})`
                  )
                  .join(" • ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("phases")}
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 sm:self-auto"
          >
            Revisar fases
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Gráficos principais */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Previsto vs Realizado por Fase */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Previsto vs. Realizado por Fase
              </h2>
              <p className="text-xs text-slate-500">
                Compare o planejado com os gastos já lançados em cada etapa
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>

          {chartPhases.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center">
              <p className="text-sm text-slate-500">Cadastre fases e despesas para ver o gráfico.</p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPhases} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickFormatter={(v) => formatShortCurrency(Number(v))}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(Number(value))}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName ?? ""
                    }
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="Previsto" fill="#cbd5e1" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Realizado" fill="#c2410c" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Gastos por Categoria */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Gastos por Categoria</h2>
            <p className="text-xs text-slate-500">Distribuição entre material, mão de obra e taxas</p>
          </div>

          {summary.categoryBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-4 text-center">
              <p className="text-sm text-slate-500">Nenhum gasto lançado ainda.</p>
              <button
                type="button"
                onClick={onOpenNewExpense}
                className="mt-3 rounded-xl bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800"
              >
                Lançar primeiro gasto
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.categoryBreakdown}
                      dataKey="amount"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {summary.categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={EXPENSE_CATEGORY_COLORS[entry.category]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatCurrency(Number(value))}
                      contentStyle={{
                        borderRadius: "12px",
                        borderColor: "#e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="space-y-2">
                {summary.categoryBreakdown.map((item) => (
                  <li key={item.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: EXPENSE_CATEGORY_COLORS[item.category] }}
                      />
                      {item.label}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(item.amount)}{" "}
                      <span className="font-normal text-slate-400">
                        ({item.percentage.toFixed(0)}%)
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Próximos Vencimentos */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-orange-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">Próximos Vencimentos</h2>
              <p className="text-xs text-slate-500">
                Parcelas e contas em aberto ordenadas pela data de vencimento
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("expenses")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:text-orange-800"
          >
            Ver extrato completo
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {summary.upcomingInstallments.length === 0 ? (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 text-center text-sm text-emerald-800">
            Tudo em dia! Não há parcelas ou contas pendentes no momento.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary.upcomingInstallments.slice(0, 6).map((item) => (
              <div
                key={item.installmentId}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.expenseDescription}
                    </p>
                    {item.totalInstallments > 1 && (
                      <Badge variant="default">
                        Parcela {item.installmentNumber}/{item.totalInstallments}
                      </Badge>
                    )}
                    {item.isOverdue ? (
                      <Badge variant="danger">
                        Atrasada há {Math.abs(item.daysUntilDue)}d
                      </Badge>
                    ) : item.daysUntilDue <= 7 ? (
                      <Badge variant="warning">
                        {item.daysUntilDue === 0
                          ? "Vence hoje"
                          : `Vence em ${item.daysUntilDue}d`}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.phaseName} • Vencimento em {formatDateBR(item.dueDate)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onMarkInstallmentPaid(item.expenseId, item.installmentId)}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                  >
                    Dar baixa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
