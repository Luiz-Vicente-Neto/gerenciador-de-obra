"use client";

import { ResolvedPhoto } from "@/components/ui/ResolvedPhoto";
import {
  buildHeadline,
  describePhaseMoment,
  diffDays,
  formatDueLabel,
  formatFullDatePT,
  formatLongDatePT,
  formatMoney,
  formatPerTenSentence,
  formatVisitDatePT,
  pickNextPurchase,
  splitPerTen,
} from "@/lib/domain/overview";
import { WEATHER_LABELS } from "@/lib/domain/templates";
import { formatDateBR, getTodayISO } from "@/lib/utils";
import type { DailyLog, FinancialSummary, MaterialItem, Project } from "@/types/obra";

type OverviewTarget = "expenses" | "phases" | "materials" | "diary";

interface DashboardViewProps {
  project: Project;
  summary: FinancialSummary;
  dailyLogs: DailyLog[];
  materials: MaterialItem[];
  onMarkInstallmentPaid: (expenseId: string, installmentId: string) => Promise<void>;
  onToggleIssue: (logId: string, issueId: string, resolved: boolean) => Promise<void>;
  onNavigateTab: (tab: OverviewTarget) => void;
  onOpenNewExpense: () => void;
  onResolvePhotoUrl: (urlOrPath: string) => Promise<string | null>;
}

const BILLS_HORIZON_DAYS = 7;

const linkClass =
  "font-semibold text-[#C2410C] underline decoration-[#C2410C]/40 underline-offset-2 hover:text-[#9A3412]";
const outlineButtonClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-md border border-[#1C1B19] px-3.5 text-sm font-semibold text-[#1C1B19] transition hover:bg-[#1C1B19] hover:text-[#F7F6F2] sm:min-h-10";
const sectionTitleClass = "text-[19px] font-semibold text-[#1C1B19] sm:text-[22px]";

function LinkButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className={linkClass}>
      {children}
    </button>
  );
}

export function DashboardView({
  project,
  summary,
  dailyLogs,
  materials,
  onMarkInstallmentPaid,
  onToggleIssue,
  onNavigateTab,
  onOpenNewExpense,
  onResolvePhotoUrl,
}: DashboardViewProps) {
  const today = getTodayISO();
  const hasExpenses = summary.totalCommitted > 0;

  const headline = buildHeadline({
    physicalProgressPct: summary.physicalProgressPct,
    budgetUsagePct: summary.budgetUsagePct,
    remainingBudget: summary.remainingBudget,
    hasExpenses,
  });

  const dayOfWork = project.startDate ? diffDays(project.startDate, today) : null;

  // Régua da obra: cada etapa ocupa a largura do seu peso no orçamento.
  const phases = summary.phaseBreakdown;
  const hasPhaseBudgets = phases.some((p) => p.plannedBudget > 0);
  const activePhases = phases
    .map((phase, index) => ({ phase, number: index + 1 }))
    .filter(({ phase }) => phase.status === "em_andamento");
  const overBudgetPhases = phases.filter((p) => p.isOverBudget);
  const doneCount = phases.filter((p) => p.status === "concluida").length;

  // Contas vencidas ou que vencem nos próximos dias.
  const bills = summary.upcomingInstallments.filter(
    (item) => item.daysUntilDue <= BILLS_HORIZON_DAYS
  );
  const billsTotal = bills.reduce((acc, item) => acc + item.amount, 0);
  const nextLaterBill = summary.upcomingInstallments.find(
    (item) => item.daysUntilDue > BILLS_HORIZON_DAYS
  );

  // Última visita registrada no diário.
  const sortedLogs = [...dailyLogs].sort((a, b) => b.logDate.localeCompare(a.logDate));
  const lastVisit = sortedLogs[0] ?? null;
  const otherOpenIssues = sortedLogs
    .slice(1)
    .reduce((acc, log) => acc + log.pendingIssues.filter((i) => !i.resolved).length, 0);

  // Orçamento em três fatias.
  const freeBudget = Math.max(0, summary.remainingBudget);
  const budgetBase = Math.max(1, summary.totalPaid + summary.totalPending + freeBudget);
  const perTenSentence = formatPerTenSentence(
    splitPerTen(summary.categoryBreakdown.map((c) => ({ label: c.label, amount: c.amount })))
  );

  const nextPurchase = pickNextPurchase(materials);
  const unquotedCount = materials.filter(
    (m) => m.status === "a_comprar" && m.quotes.length === 0
  ).length;

  const maxMonthTotal = Math.max(1, ...summary.monthlyCashflow.map((m) => m.totalAmount));

  return (
    <div className="flex flex-col gap-11 text-[15px] leading-normal text-[#1C1B19] sm:gap-14">
      {/* Abertura: a obra em uma frase */}
      <header className="flex max-w-[880px] flex-col gap-3">
        <p className="text-sm text-[#57534E] sm:text-[15px]">
          {formatLongDatePT(today)}
          {dayOfWork !== null && dayOfWork >= 0 && ` · dia ${dayOfWork} da obra`}
        </p>
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.025em] text-balance sm:text-[38px] xl:text-[46px]">
          {headline.progress} {headline.money}
        </h1>
        <p className="max-w-[720px] text-[15px] text-pretty text-[#3F3C37] sm:text-[17px]">
          {summary.physicalProgressPct}% construído e{" "}
          {Math.round(summary.budgetUsagePct)}% do orçamento já comprometido:{" "}
          {formatMoney(summary.totalCommitted)} de {formatMoney(summary.totalBudget)}.
          {project.targetEndDate &&
            ` Entrega prevista para ${formatFullDatePT(project.targetEndDate)}.`}
        </p>
      </header>

      {/* Régua da obra */}
      <section aria-labelledby="inicio-regua" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="inicio-regua" className={sectionTitleClass}>
            A obra, etapa por etapa
          </h2>
          {hasPhaseBudgets && (
            <p className="text-[13px] text-[#57534E]">
              A largura de cada etapa é o peso dela no orçamento
            </p>
          )}
        </div>

        {phases.length === 0 ? (
          <p className="text-[#3F3C37]">
            Nenhuma etapa cadastrada ainda.{" "}
            <LinkButton onClick={() => onNavigateTab("phases")}>Cadastrar etapas</LinkButton>
          </p>
        ) : (
          <>
            <div
              role="img"
              aria-label={`${phases.length} etapas: ${doneCount} concluídas, ${activePhases.length} em andamento`}
              className="flex gap-[3px] sm:gap-1"
            >
              {phases.map((phase, index) => {
                const weight = hasPhaseBudgets ? Math.max(phase.plannedBudget, 1) : 1;
                const progress =
                  phase.status === "concluida" ? 100 : Math.min(100, Math.max(0, phase.progressPct));
                const isActive = phase.status === "em_andamento";
                return (
                  <div
                    key={phase.phaseId}
                    title={`${index + 1}. ${phase.phaseName} — ${progress}%`}
                    className="flex min-w-0 flex-col gap-1.5"
                    style={{ flex: `${weight} 1 0` }}
                  >
                    <div className="h-[18px] overflow-hidden rounded-[3px] bg-[#E2DED3] sm:h-[22px]">
                      <div
                        className={`h-full ${progress >= 100 ? "bg-[#1C1B19]" : "bg-[#EA580C]"}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span
                      className={`hidden text-xs sm:block ${
                        isActive ? "font-semibold text-[#1C1B19]" : "text-[#57534E]"
                      }`}
                    >
                      {index + 1}
                    </span>
                  </div>
                );
              })}
            </div>

            {activePhases.length > 0 && (
              <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
                {activePhases.slice(0, 3).map(({ phase, number }) => {
                  const remaining = phase.plannedBudget - phase.spentAmount;
                  return (
                    <div
                      key={phase.phaseId}
                      className="flex flex-col gap-1 border-t-2 border-[#1C1B19] pt-3.5"
                    >
                      <span className="text-[13px] text-[#57534E]">
                        Etapa {number} · {describePhaseMoment(phase.progressPct)}
                      </span>
                      <span className="text-[17px] leading-snug font-semibold">
                        {phase.phaseName}, {phase.progressPct}%
                      </span>
                      <span className="text-[#3F3C37]">
                        {formatMoney(phase.spentAmount)} de {formatMoney(phase.plannedBudget)}.{" "}
                        {phase.plannedBudget <= 0 ? null : remaining < 0 ? (
                          <span className="font-semibold text-[#B91C1C]">
                            Já passou {formatMoney(Math.abs(remaining))} do previsto.
                          </span>
                        ) : (
                          <>
                            Sobram {formatMoney(remaining)} para os {100 - phase.progressPct}% que
                            faltam.
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-pretty text-[#3F3C37]">
              {overBudgetPhases.length > 0 && (
                <>
                  {overBudgetPhases
                    .map(
                      (p) =>
                        `${p.phaseName} está ${formatMoney(p.spentAmount - p.plannedBudget)} acima do previsto.`
                    )
                    .join(" ")}{" "}
                </>
              )}
              {activePhases.length === 0 &&
                overBudgetPhases.length === 0 &&
                "Nenhuma etapa em andamento no momento. "}
              <LinkButton onClick={() => onNavigateTab("phases")}>
                {overBudgetPhases.length > 0 ? "Rever o orçamento das etapas" : "Ver todas as etapas"}
              </LinkButton>
            </p>
          </>
        )}
      </section>

      <div className="grid gap-x-16 gap-y-11 lg:grid-cols-2 lg:gap-y-14">
        {/* Contas da semana */}
        <section aria-labelledby="inicio-contas" className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 id="inicio-contas" className={sectionTitleClass}>
              Contas dos próximos 7 dias
            </h2>
            <p className="text-[#57534E]">
              {bills.length === 0
                ? "Nada vence nem está atrasado."
                : `${bills.length} ${bills.length === 1 ? "conta" : "contas"}, ${formatMoney(billsTotal)} no total`}
            </p>
          </div>

          {bills.length > 0 && (
            <ul className="flex flex-col border-b border-[#DEDAD0]">
              {bills.map((item) => (
                <li
                  key={item.installmentId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#DEDAD0] py-3.5"
                >
                  <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
                    <span className="leading-snug font-semibold">{item.expenseDescription}</span>
                    <span className="text-sm text-[#57534E]">
                      {item.phaseName}
                      {item.totalInstallments > 1 &&
                        ` · parcela ${item.installmentNumber} de ${item.totalInstallments}`}
                    </span>
                    <span
                      className={`text-sm ${
                        item.isOverdue ? "font-semibold text-[#B91C1C]" : "text-[#3F3C37]"
                      }`}
                    >
                      {formatDueLabel(item.dueDate, today)}
                    </span>
                  </div>
                  <span className="text-[17px] font-semibold whitespace-nowrap">
                    {formatMoney(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onMarkInstallmentPaid(item.expenseId, item.installmentId)}
                    className={outlineButtonClass}
                  >
                    Já paguei
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="text-pretty text-[#3F3C37]">
            {nextLaterBill
              ? `Depois disso: ${nextLaterBill.expenseDescription}, ${formatMoney(nextLaterBill.amount)} em ${formatDateBR(nextLaterBill.dueDate).slice(0, 5)}. `
              : bills.length === 0
                ? "Nenhuma parcela em aberto. "
                : null}
            <LinkButton onClick={() => onNavigateTab("expenses")}>Ver todos os gastos</LinkButton>
          </p>
        </section>

        {/* Última visita */}
        <section aria-labelledby="inicio-visita" className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 id="inicio-visita" className={sectionTitleClass}>
              Última visita
            </h2>
            <p className="text-[#57534E]">
              {lastVisit
                ? `${formatVisitDatePT(lastVisit.logDate)} · ${WEATHER_LABELS[lastVisit.weather].toLowerCase()}${
                    lastVisit.workersCount > 0
                      ? ` · ${lastVisit.workersCount} ${lastVisit.workersCount === 1 ? "pessoa" : "pessoas"} na obra`
                      : ""
                  }`
                : "Nenhuma visita registrada ainda."}
            </p>
          </div>

          {lastVisit ? (
            <>
              {lastVisit.photos.length > 0 && (
                <div
                  className={`grid gap-2 ${lastVisit.photos.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
                >
                  {lastVisit.photos.slice(0, 2).map((photo) => (
                    <ResolvedPhoto
                      key={photo.id}
                      urlOrPath={photo.url}
                      alt={photo.caption || lastVisit.title}
                      onResolve={onResolvePhotoUrl}
                      className="aspect-[4/3] w-full rounded object-cover"
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <h3 className="text-[17px] leading-snug font-semibold">{lastVisit.title}</h3>
                <p className="text-pretty text-[#3F3C37]">{lastVisit.summary}</p>
              </div>

              {lastVisit.pendingIssues.length > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-[#57534E]">Ficou para resolver</span>
                  {lastVisit.pendingIssues.map((issue) => (
                    <label
                      key={issue.id}
                      className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 sm:min-h-8"
                    >
                      <input
                        type="checkbox"
                        checked={issue.resolved}
                        onChange={() => onToggleIssue(lastVisit.id, issue.id, !issue.resolved)}
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#C2410C]"
                      />
                      <span className={issue.resolved ? "text-[#57534E] line-through" : ""}>
                        {issue.text}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <p className="text-[#3F3C37]">
                {otherOpenIssues > 0 &&
                  `Mais ${otherOpenIssues} ${
                    otherOpenIssues === 1 ? "pendência aberta" : "pendências abertas"
                  } de visitas anteriores. `}
                <LinkButton onClick={() => onNavigateTab("diary")}>Abrir o diário</LinkButton>
              </p>
            </>
          ) : (
            <>
              <p className="text-pretty text-[#3F3C37]">
                O diário guarda as fotos, o clima, quem estava na obra e o que ficou para resolver
                em cada visita.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab("diary")}
                className={`${outlineButtonClass} self-start`}
              >
                Registrar a primeira visita
              </button>
            </>
          )}
        </section>

        {/* Orçamento hoje */}
        <section aria-labelledby="inicio-dinheiro" className="flex flex-col gap-4">
          <h2 id="inicio-dinheiro" className={sectionTitleClass}>
            O orçamento de {formatMoney(summary.totalBudget)}, hoje
          </h2>

          <div
            role="img"
            aria-label={`Pago ${formatMoney(summary.totalPaid)}, a pagar ${formatMoney(summary.totalPending)}, livre ${formatMoney(freeBudget)}`}
            className="flex h-[18px] gap-[3px] sm:h-[22px]"
          >
            {summary.totalPaid > 0 && (
              <div
                className="rounded-[3px] bg-[#1C1B19]"
                style={{ flex: `${summary.totalPaid / budgetBase} 1 0` }}
              />
            )}
            {summary.totalPending > 0 && (
              <div
                className="rounded-[3px] bg-[#EA580C]"
                style={{ flex: `${summary.totalPending / budgetBase} 1 0` }}
              />
            )}
            {freeBudget > 0 && (
              <div
                className="rounded-[3px] bg-[#E2DED3]"
                style={{ flex: `${freeBudget / budgetBase} 1 0` }}
              />
            )}
          </div>

          <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-3">
            <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:gap-0">
              <dt className="text-[13px] text-[#57534E]">Pago</dt>
              <dd className="font-display text-[17px] font-semibold sm:text-2xl">
                {formatMoney(summary.totalPaid)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:gap-0">
              <dt className="text-[13px] text-[#57534E]">A pagar</dt>
              <dd className="font-display text-[17px] font-semibold text-[#C2410C] sm:text-2xl">
                {formatMoney(summary.totalPending)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:gap-0">
              <dt className="text-[13px] text-[#57534E]">
                {summary.remainingBudget < 0 ? "Acima do orçamento" : "Ainda livre"}
              </dt>
              <dd
                className={`font-display text-[17px] font-semibold sm:text-2xl ${
                  summary.remainingBudget < 0 ? "text-[#B91C1C]" : ""
                }`}
              >
                {formatMoney(Math.abs(summary.remainingBudget))}
              </dd>
            </div>
          </dl>

          {hasExpenses ? (
            <p className="text-pretty text-[#3F3C37]">
              {perTenSentence && `De cada R$ 10 gastos até agora, ${perTenSentence}. `}
              <LinkButton onClick={() => onNavigateTab("expenses")}>Ver todos os gastos</LinkButton>
            </p>
          ) : (
            <p className="text-[#3F3C37]">
              Nenhum gasto lançado ainda.{" "}
              <LinkButton onClick={onOpenNewExpense}>Lançar o primeiro gasto</LinkButton>
            </p>
          )}
        </section>

        {/* Próxima compra */}
        <section aria-labelledby="inicio-compra" className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 id="inicio-compra" className={sectionTitleClass}>
              Próxima compra grande
            </h2>
            <p className="text-[#57534E]">
              {nextPurchase
                ? `${nextPurchase.material.name}, ${nextPurchase.material.quantity} ${nextPurchase.material.unit}`
                : "Nenhuma compra cotada no momento."}
            </p>
          </div>

          {nextPurchase && (
            <ul className="flex flex-col border-b border-[#DEDAD0]">
              {nextPurchase.quotes.slice(0, 3).map(({ quote, total }, index) => (
                <li
                  key={quote.id}
                  className={`flex items-baseline justify-between gap-4 border-t border-[#DEDAD0] py-3 ${
                    index === 0 ? "" : "text-[#57534E]"
                  }`}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className={index === 0 ? "font-semibold" : ""}>{quote.supplierName}</span>
                    <span className="text-sm text-[#57534E]">
                      {formatMoney(quote.unitPrice)} por {nextPurchase.material.unit}
                      {quote.deliveryFee > 0
                        ? ` + ${formatMoney(quote.deliveryFee)} de frete`
                        : " · sem frete"}
                    </span>
                  </div>
                  <span className={`whitespace-nowrap ${index === 0 ? "font-semibold" : ""}`}>
                    {formatMoney(total)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p className="text-pretty text-[#3F3C37]">
            {nextPurchase && nextPurchase.belowEstimate > 0 && nextPurchase.quotes[0] && (
              <>
                Fechando com {nextPurchase.quotes[0].quote.supplierName} você fica{" "}
                {formatMoney(nextPurchase.belowEstimate)} abaixo do que tinha estimado.{" "}
              </>
            )}
            {nextPurchase && nextPurchase.belowEstimate < 0 && (
              <>
                A melhor cotação está {formatMoney(Math.abs(nextPurchase.belowEstimate))} acima do
                que você tinha estimado.{" "}
              </>
            )}
            {unquotedCount > 0 &&
              `${unquotedCount} ${
                unquotedCount === 1 ? "item ainda está" : "itens ainda estão"
              } sem cotação. `}
            <LinkButton onClick={() => onNavigateTab("materials")}>Ver lista de compras</LinkButton>
          </p>
        </section>
      </div>

      {/* Mês a mês */}
      {summary.monthlyCashflow.length > 0 && (
        <section aria-labelledby="inicio-meses" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="inicio-meses" className={sectionTitleClass}>
              Mês a mês
            </h2>
            <p className="flex items-center gap-4 text-[13px] text-[#57534E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1C1B19]" />
                Pago
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#EA580C]" />A vencer
              </span>
            </p>
          </div>

          <ul className="flex flex-col border-b border-[#DEDAD0]">
            {summary.monthlyCashflow.map((month) => (
              <li
                key={month.monthKey}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-4 border-t border-[#DEDAD0] py-2.5"
              >
                <span className={month.isCurrentMonth ? "font-semibold" : "text-[#3F3C37]"}>
                  {month.label}
                  {month.isCurrentMonth && (
                    <span className="block text-xs font-normal text-[#57534E]">este mês</span>
                  )}
                </span>
                <div className="flex h-3 gap-[2px]">
                  {month.paidAmount > 0 && (
                    <div
                      className="rounded-[2px] bg-[#1C1B19]"
                      style={{ width: `${(month.paidAmount / maxMonthTotal) * 100}%` }}
                    />
                  )}
                  {month.pendingAmount > 0 && (
                    <div
                      className="rounded-[2px] bg-[#EA580C]"
                      style={{ width: `${(month.pendingAmount / maxMonthTotal) * 100}%` }}
                    />
                  )}
                </div>
                <span className="text-right font-semibold whitespace-nowrap">
                  {formatMoney(month.totalAmount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
