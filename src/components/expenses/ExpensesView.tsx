"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  FileText,
  Filter,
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Lançamentos &amp; Parcelas
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Extrato Financeiro
          </h1>
          <p className="text-sm text-slate-500">
            {filtered.length}{" "}
            {filtered.length === 1 ? "lançamento encontrado" : "lançamentos encontrados"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewExpense}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-800"
          >
            <Plus className="h-4 w-4" />
            Novo Gasto
          </button>
        </div>
      </div>

      {/* Resumo do filtro atual */}
      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div>
          <span className="block text-[11px] font-medium text-slate-500 uppercase">
            Total filtrado
          </span>
          <span className="mt-1 block text-base font-bold text-slate-900 tabular-nums sm:text-lg">
            {formatCurrency(filteredTotal)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-medium text-slate-500 uppercase">Pago</span>
          <span className="mt-1 block text-base font-bold text-emerald-700 tabular-nums sm:text-lg">
            {formatCurrency(filteredPaid)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-medium text-slate-500 uppercase">Pendente</span>
          <span className="mt-1 block text-base font-bold text-amber-700 tabular-nums sm:text-lg">
            {formatCurrency(filteredPending)}
          </span>
        </div>
      </div>

      {/* Barra de busca e filtros */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por item, fornecedor ou observação..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none transition focus:border-orange-600 focus:bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              aria-label="Filtrar por fase"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-600 focus:bg-white"
            >
              <option value="all">Todas as fases</option>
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-600 focus:bg-white"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-600 focus:bg-white"
            >
              <option value="all">Todos status</option>
              <option value="pago">Pago</option>
              <option value="parcial">Parcial</option>
              <option value="pendente">Pendente</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista de despesas */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Nenhum lançamento encontrado com os filtros atuais.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Limpe os filtros ou clique em <strong>Novo Gasto</strong> para registrar uma despesa.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((expense) => {
            const phaseName = expense.phaseId
              ? (phaseMap.get(expense.phaseId) ?? "Sem fase")
              : "Geral da obra";
            const paidCount = expense.installments.filter((i) => i.status === "pago").length;
            const totalInstallments = Math.max(1, expense.installments.length);
            const isExpanded = expandedId === expense.id;

            return (
              <article
                key={expense.id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:border-slate-300"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-400">
                        {formatDateBR(expense.expenseDate)}
                      </span>
                      <Badge
                        variant={
                          expense.status === "pago"
                            ? "success"
                            : expense.status === "parcial"
                              ? "info"
                              : "warning"
                        }
                      >
                        {expense.status === "pago"
                          ? "Pago"
                          : expense.status === "parcial"
                            ? `Parcial (${paidCount}/${totalInstallments})`
                            : "Pendente"}
                      </Badge>
                      <Badge variant="default">
                        {EXPENSE_CATEGORY_LABELS[expense.category]}
                      </Badge>
                      <span className="text-xs text-slate-500">• {phaseName}</span>
                    </div>

                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900 sm:text-base">
                      {expense.description}
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {expense.supplierName ? `${expense.supplierName} • ` : ""}
                      {PAYMENT_METHOD_LABELS[expense.paymentMethod]}
                      {expense.notes ? ` • ${expense.notes}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-base font-bold text-slate-900 tabular-nums">
                        {formatCurrency(expense.totalAmount)}
                      </p>
                      {expense.status !== "pago" && (
                        <p className="text-[11px] font-medium text-amber-700 tabular-nums">
                          Falta {formatCurrency(getExpensePendingAmount(expense))}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {expense.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => handleViewReceipt(expense)}
                          title="Ver comprovante"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : expense.id)}
                        title="Gerenciar parcelas"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                      >
                        Parcelas
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Excluir o gasto "${expense.description}"?`)) {
                            onDeleteExpense(expense.id);
                          }
                        }}
                        aria-label={`Excluir ${expense.description}`}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Detalhe interativo das parcelas */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Clique em uma parcela para marcar como paga ou pendente:
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {expense.installments.map((inst) => {
                        const isPaid = inst.status === "pago";
                        return (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() =>
                              onToggleInstallment(expense.id, inst.id, !isPaid)
                            }
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                              isPaid
                                ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                                : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {isPaid ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-300" />
                              )}
                              <span>
                                <strong className="block">
                                  Parcela {inst.installmentNumber}/{inst.totalInstallments}
                                </strong>
                                <span className="text-[11px] opacity-75">
                                  Venc. {formatDateBR(inst.dueDate)}
                                </span>
                              </span>
                            </span>
                            <span className="font-bold tabular-nums">
                              {formatCurrency(inst.amount)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de Visualização de Comprovante */}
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
                className="h-[65vh] w-full rounded-xl border border-slate-200"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={receiptPreview.url}
                alt={`Comprovante de ${receiptPreview.title}`}
                className="mx-auto max-h-[65vh] rounded-xl border border-slate-200 object-contain"
              />
            )}
            <div className="flex justify-end">
              <a
                href={receiptPreview.url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Abrir / Baixar original
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
