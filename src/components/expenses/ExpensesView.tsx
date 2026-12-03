"use client";

import { Fragment, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  FileText,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { buildExpensesCsv } from "@/lib/domain/csv";
import { getExpensePaidAmount, getExpensePendingAmount } from "@/lib/domain/finance";
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/domain/templates";
import { formatCurrency, formatDateBR } from "@/lib/utils";
import type { Expense, ExpenseCategory, ExpenseStatus, Phase } from "@/types/obra";

interface ExpensesViewProps {
  projectName: string;
  expenses: Expense[];
  phases: Phase[];
  onOpenNewExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onToggleInstallment: (
    expenseId: string,
    installmentId: string,
    paid: boolean
  ) => Promise<void>;
  onResolveReceiptUrl: (receiptUrlOrPath: string) => Promise<string | null>;
}

export function ExpensesView({
  projectName,
  expenses,
  phases,
  onOpenNewExpense,
  onEditExpense,
  onDeleteExpense,
  onToggleInstallment,
  onResolveReceiptUrl,
}: ExpensesViewProps) {
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{
    title: string;
    url: string;
    isPdf: boolean;
  } | null>(null);

  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p.name])), [phases]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses.filter((expense) => {
      if (phaseFilter !== "all") {
        if (phaseFilter === "none" && expense.phaseId !== null) return false;
        if (phaseFilter !== "none" && expense.phaseId !== phaseFilter) return false;
      }
      if (categoryFilter !== "all" && expense.category !== categoryFilter) return false;
      if (statusFilter !== "all" && expense.status !== statusFilter) return false;

      if (!query) return true;
      const phaseName = expense.phaseId ? (phaseMap.get(expense.phaseId) ?? "") : "";
      return (
        expense.description.toLowerCase().includes(query) ||
        expense.supplierName.toLowerCase().includes(query) ||
        expense.notes.toLowerCase().includes(query) ||
        phaseName.toLowerCase().includes(query)
      );
    });
  }, [expenses, phaseFilter, categoryFilter, statusFilter, search, phaseMap]);

  const filteredTotal = filtered.reduce((acc, item) => acc + item.totalAmount, 0);
  const filteredPaid = filtered.reduce((acc, item) => acc + getExpensePaidAmount(item), 0);
  const filteredPending = filtered.reduce((acc, item) => acc + getExpensePendingAmount(item), 0);

  function handleExportCsv() {
    const csv = buildExpensesCsv(filtered, phases);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    link.href = url;
    link.download = `extrato-${safeName || "obra"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleViewReceipt(expense: Expense) {
    if (!expense.receiptUrl) return;
    const resolved = await onResolveReceiptUrl(expense.receiptUrl);
    if (!resolved) return;
    const isPdf =
      resolved.startsWith("data:application/pdf") ||
      (expense.receiptName?.toLowerCase().endsWith(".pdf") ?? false);
    setReceiptPreview({
      title: expense.description,
      url: resolved,
      isPdf,
    });
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            Extrato Financeiro
          </h1>
          <p className="mt-1 text-xs text-[#52525B]">
            <span className="font-data font-semibold text-[#18181B]">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "lançamento listado" : "lançamentos listados"} · Fluxo de
            pagamentos e parcelas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:bg-[#EFECE6] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewExpense}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A] lg:hidden"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Novo Lançamento
          </button>
        </div>
      </div>

      {/* Faixa de totalizadores 1px — responsiva sem colisão no mobile */}
      <div className="grid grid-cols-1 divide-y divide-[#E4E2DD] overflow-hidden rounded-lg border border-[#E4E2DD] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="flex items-baseline justify-between px-4 py-3.5 sm:block">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Total filtrado
          </span>
          <span className="font-data text-base font-bold text-[#18181B] sm:mt-1.5 sm:block sm:text-xl">
            {formatCurrency(filteredTotal)}
          </span>
        </div>
        <div className="flex items-baseline justify-between px-4 py-3.5 sm:block">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Pago
          </span>
          <span className="font-data text-base font-bold text-[#15803D] sm:mt-1.5 sm:block sm:text-xl">
            {formatCurrency(filteredPaid)}
          </span>
        </div>
        <div className="flex items-baseline justify-between px-4 py-3.5 sm:block">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Pendente
          </span>
          <span className="font-data text-base font-bold text-[#B45309] sm:mt-1.5 sm:block sm:text-xl">
            {formatCurrency(filteredPending)}
          </span>
        </div>
      </div>

      {/* Bloco principal único: Filtros + Tabela técnica com cabeçalho fixo */}
      <div className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
        <div className="border-b border-[#E4E2DD] p-3.5">
          <div className="grid gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar descrição, fornecedor ou observação..."
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] py-1.5 pr-3 pl-8 text-xs text-[#18181B] outline-none transition focus:border-[#EA580C] focus:bg-white"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
                aria-label="Filtrar por etapa"
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              >
                <option value="all">Todas as etapas</option>
                <option value="none">Geral da obra</option>
                {phases.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | "all")}
                aria-label="Filtrar por categoria"
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              >
                <option value="all">Categorias</option>
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ExpenseStatus | "all")}
                aria-label="Filtrar por status"
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              >
                <option value="all">Todos status</option>
                <option value="pago">Pago</option>
                <option value="parcial">Parcial</option>
                <option value="pendente">Pendente</option>
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Filter className="mx-auto h-6 w-6 text-[#52525B]" strokeWidth={1.75} />
            <p className="mt-2 text-sm font-semibold text-[#18181B]">
              Nenhum lançamento encontrado para os filtros aplicados.
            </p>
            <p className="mt-1 text-xs text-[#52525B]">
              Ajuste os filtros acima ou clique em Novo Lançamento.
            </p>
          </div>
        ) : (
          <div className="max-h-[68vh] overflow-auto">
            <table className="w-full min-w-[800px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E4E2DD] bg-[#F7F6F2] font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Lançamento / Fornecedor</th>
                  <th className="px-4 py-2.5">Etapa / Categoria</th>
                  <th className="px-4 py-2.5">Situação</th>
                  <th className="px-4 py-2.5 text-right">Data</th>
                  <th className="px-4 py-2.5 text-right">Valor</th>
                  <th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {filtered.map((expense) => {
                  const phaseName = expense.phaseId
                    ? (phaseMap.get(expense.phaseId) ?? "Sem etapa")
                    : "Geral da obra";
                  const paidCount = expense.installments.filter((i) => i.status === "pago").length;
                  const totalInstallments = Math.max(1, expense.installments.length);
                  const isExpanded = expandedId === expense.id;

                  return (
                    <Fragment key={expense.id}>
                      <tr className="transition hover:bg-[#F7F6F2]/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#18181B]">{expense.description}</p>
                          <p className="mt-0.5 text-[11px] text-[#52525B]">
                            {expense.supplierName ? `${expense.supplierName} · ` : ""}
                            {PAYMENT_METHOD_LABELS[expense.paymentMethod]}
                            {expense.notes ? ` · ${expense.notes}` : ""}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-medium text-[#18181B]">{phaseName}</p>
                          <span className="mt-0.5 inline-block text-[11px] text-[#52525B]">
                            {EXPENSE_CATEGORY_LABELS[expense.category]}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {expense.status === "pago" ? (
                            <span className="text-xs font-medium text-[#15803D]">Pago</span>
                          ) : expense.status === "parcial" ? (
                            <Badge variant="warning">
                              Parcial {paidCount}/{totalInstallments}
                            </Badge>
                          ) : (
                            <Badge variant="danger">Pendente</Badge>
                          )}
                        </td>

                        <td className="font-data whitespace-nowrap px-4 py-3 text-right text-[#52525B]">
                          {formatDateBR(expense.expenseDate)}
                        </td>

                        <td className="font-data whitespace-nowrap px-4 py-3 text-right">
                          <p className="font-bold text-[#18181B]">
                            {formatCurrency(expense.totalAmount)}
                          </p>
                          {expense.status !== "pago" && (
                            <p className="text-[11px] font-medium text-[#B45309]">
                              A pagar {formatCurrency(getExpensePendingAmount(expense))}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {expense.receiptUrl && (
                              <button
                                type="button"
                                onClick={() => handleViewReceipt(expense)}
                                title="Ver comprovante"
                                className="rounded-md border border-[#E4E2DD] bg-white p-1.5 text-[#52525B] transition hover:border-[#EA580C] hover:text-[#EA580C]"
                              >
                                <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : expense.id)}
                              className="font-data inline-flex items-center gap-1 rounded-md border border-[#E4E2DD] bg-white px-2 py-1 text-[11px] font-medium text-[#18181B] transition hover:bg-[#EFECE6]"
                            >
                              {paidCount}/{totalInstallments}
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
                              ) : (
                                <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onEditExpense(expense)}
                              aria-label={`Editar ${expense.description}`}
                              className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#EFECE6] hover:text-[#18181B]"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Excluir o lançamento "${expense.description}"?`)) {
                                  onDeleteExpense(expense.id);
                                }
                              }}
                              aria-label={`Excluir ${expense.description}`}
                              className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#F7F6F2]">
                          <td colSpan={6} className="px-6 py-3">
                            <p className="font-data mb-2 text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                              Detalhamento de parcelas (clique na linha para alternar baixa)
                            </p>
                            <div className="divide-y divide-[#E4E2DD] border-y border-[#E4E2DD]">
                              {expense.installments.map((inst) => {
                                const isPaid = inst.status === "pago";
                                return (
                                  <button
                                    key={inst.id}
                                    type="button"
                                    onClick={() =>
                                      onToggleInstallment(expense.id, inst.id, !isPaid)
                                    }
                                    className="flex w-full items-center justify-between py-2 text-left text-xs transition hover:bg-white/70"
                                  >
                                    <span className="flex items-center gap-2.5">
                                      {isPaid ? (
                                        <CheckCircle2
                                          className="h-3.5 w-3.5 text-[#15803D]"
                                          strokeWidth={1.75}
                                        />
                                      ) : (
                                        <Circle
                                          className="h-3.5 w-3.5 text-[#B45309]"
                                          strokeWidth={1.75}
                                        />
                                      )}
                                      <span className="font-data font-medium text-[#18181B]">
                                        Parcela {inst.installmentNumber}/{inst.totalInstallments}
                                      </span>
                                      <span
                                        className={`text-[11px] ${
                                          isPaid ? "text-[#15803D]" : "text-[#B45309]"
                                        }`}
                                      >
                                        {isPaid ? "Quitada" : "Em aberto"}
                                      </span>
                                    </span>

                                    <span className="font-data flex items-center gap-6">
                                      <span className="text-[#52525B]">
                                        {formatDateBR(inst.dueDate)}
                                      </span>
                                      <span className="w-24 text-right font-bold text-[#18181B]">
                                        {formatCurrency(inst.amount)}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Comprovante */}
      <Modal
        open={Boolean(receiptPreview)}
        onClose={() => setReceiptPreview(null)}
        title="Comprovante / Nota Fiscal"
        description={receiptPreview?.title}
        maxWidthClassName="max-w-3xl"
      >
        {receiptPreview && (
          <div className="space-y-3">
            {receiptPreview.isPdf ? (
              <iframe
                src={receiptPreview.url}
                title={receiptPreview.title}
                className="h-[65vh] w-full rounded-md border border-[#E4E2DD]"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={receiptPreview.url}
                alt={`Comprovante de ${receiptPreview.title}`}
                className="mx-auto max-h-[65vh] rounded-md border border-[#E4E2DD] object-contain"
              />
            )}
            <div className="flex justify-end">
              <a
                href={receiptPreview.url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#27272A]"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                Baixar original
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
