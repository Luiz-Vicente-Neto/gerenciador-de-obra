"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Camera, FileText, Loader2, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/domain/templates";
import { formatCurrency, getTodayISO } from "@/lib/utils";
import type {
  CreateExpenseInput,
  ExpenseCategory,
  PaymentMethod,
  Phase,
  Supplier,
} from "@/types/obra";

export interface ExpensePrefill {
  description?: string;
  totalAmount?: number;
  supplierName?: string;
  phaseId?: string | null;
  category?: ExpenseCategory;
  notes?: string;
  sourceMaterialId?: string;
}

interface QuickExpenseModalProps {
  open: boolean;
  onClose: () => void;
  phases: Phase[];
  suppliers?: Supplier[];
  prefill?: ExpensePrefill | null;
  onSubmit: (input: CreateExpenseInput, sourceMaterialId?: string) => Promise<void>;
}

export function QuickExpenseModal({
  open,
  onClose,
  phases,
  suppliers = [],
  prefill = null,
  onSubmit,
}: QuickExpenseModalProps) {
  const today = getTodayISO();
  const [description, setDescription] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("material");
  const [phaseId, setPhaseId] = useState<string>("");
  const [supplierName, setSupplierName] = useState("");
  const [expenseDate, setExpenseDate] = useState(today);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [paymentMode, setPaymentMode] = useState<"pago" | "pendente" | "parcelado">("pago");
  const [installmentsCount, setInstallmentsCount] = useState("2");
  const [firstDueDate, setFirstDueDate] = useState(today);
  const [firstInstallmentPaid, setFirstInstallmentPaid] = useState(true);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (prefill) {
      setDescription(prefill.description ?? "");
      setTotalAmount(
        prefill.totalAmount !== undefined && prefill.totalAmount > 0
          ? String(prefill.totalAmount)
          : ""
      );
      setCategory(prefill.category ?? "material");
      setPhaseId(prefill.phaseId ?? "");
      setSupplierName(prefill.supplierName ?? "");
      setNotes(prefill.notes ?? "");
      setError(null);
    }
  }, [open, prefill]);

  const numericTotal = Number(totalAmount.replace(",", "."));
  const numericInstallments = Math.max(2, Math.min(60, Number(installmentsCount) || 2));
  const installmentPreview =
    !Number.isNaN(numericTotal) && numericTotal > 0 ? numericTotal / numericInstallments : 0;

  function resetForm() {
    setDescription("");
    setTotalAmount("");
    setCategory("material");
    setPhaseId("");
    setSupplierName("");
    setExpenseDate(getTodayISO());
    setPaymentMethod("pix");
    setPaymentMode("pago");
    setInstallmentsCount("2");
    setFirstDueDate(getTodayISO());
    setFirstInstallmentPaid(true);
    setReceiptFile(null);
    setNotes("");
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!description.trim()) {
      setError("Informe uma descrição para o gasto.");
      return;
    }
    if (Number.isNaN(numericTotal) || numericTotal <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        {
          description: description.trim(),
          totalAmount: numericTotal,
          category,
          phaseId: phaseId || null,
          supplierName: supplierName.trim(),
          expenseDate,
          paymentMethod,
          paymentMode,
          installmentsCount: paymentMode === "parcelado" ? numericInstallments : 1,
          firstDueDate: paymentMode === "pago" ? expenseDate : firstDueDate,
          firstInstallmentPaid,
          receiptFile,
          notes: notes.trim(),
        },
        prefill?.sourceMaterialId
      );
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar lançamento.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo Gasto da Obra"
      description="Registre rapidamente compras, mão de obra, parcelas e anexe a foto do comprovante."
      maxWidthClassName="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Linha principal: Descrição e Valor */}
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="block text-xs font-medium text-slate-700">Descrição *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Cimento CP-II (40 sacos) ou Diária eletricista"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700">Valor total (R$) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder="0,00"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold tabular-nums outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
            />
          </div>
        </div>

        {/* Fase e Categoria */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Fase da obra</label>
            <select
              value={phaseId}
              onChange={(e) => setPhaseId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            >
              <option value="">Geral da obra (sem fase específica)</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>
                  {phase.sortOrder}. {phase.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Categoria *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            >
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Fornecedor, Data e Forma de Pagamento */}
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700">
              Fornecedor / Profissional
            </label>
            <input
              type="text"
              list="obratrack-suppliers-list"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Depósito, loja ou pedreiro"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
            {suppliers.length > 0 && (
              <datalist id="obratrack-suppliers-list">
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.name} />
                ))}
              </datalist>
            )}
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700">Data *</label>
            <input
              type="date"
              required
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700">Forma de pagamento</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            >
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Condição de pagamento */}
        <div>
          <span className="block text-xs font-medium text-slate-700">Situação do pagamento</span>
          <div className="mt-1.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(
              [
                { id: "pago", label: "Pago à vista" },
                { id: "pendente", label: "A pagar" },
                { id: "parcelado", label: "Parcelado" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setPaymentMode(option.id)}
                className={`rounded-lg py-2 transition ${
                  paymentMode === option.id
                    ? "bg-white text-orange-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {paymentMode === "pendente" && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <label className="block text-xs font-medium text-amber-900">
                Data de vencimento *
              </label>
              <input
                type="date"
                required
                value={firstDueDate}
                onChange={(e) => setFirstDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-600 sm:max-w-xs"
              />
            </div>
          )}

          {paymentMode === "parcelado" && (
            <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Número de parcelas
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="60"
                    value={installmentsCount}
                    onChange={(e) => setInstallmentsCount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Vencimento da 1ª parcela
                  </label>
                  <input
                    type="date"
                    required
                    value={firstDueDate}
                    onChange={(e) => setFirstDueDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-600"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={firstInstallmentPaid}
                    onChange={(e) => setFirstInstallmentPaid(e.target.checked)}
                    className="h-4 w-4 rounded accent-orange-700"
                  />
                  1ª parcela já foi paga
                </label>

                {installmentPreview > 0 && (
                  <p className="text-xs font-semibold text-orange-800 tabular-nums">
                    {numericInstallments}x de ~{formatCurrency(installmentPreview)}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Anexo de Comprovante / Nota Fiscal */}
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Nota fiscal ou recibo (opcional)
          </label>
          {receiptFile ? (
            <div className="mt-1.5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <span className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="truncate font-medium">{receiptFile.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setReceiptFile(null)}
                className="ml-2 rounded-lg p-1 text-emerald-800 hover:bg-emerald-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 transition hover:border-orange-500 hover:bg-orange-50/40 hover:text-orange-800">
              <Camera className="h-4 w-4" />
              Tirar foto da nota ou anexar imagem/PDF
              <input
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setReceiptFile(file);
                }}
              />
            </label>
          )}
        </div>

        {/* Observações */}
        <div>
          <label className="block text-xs font-medium text-slate-700">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nº da nota, prazo de entrega, observação da medição..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-orange-600"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar Gasto
          </button>
        </div>
      </form>
    </Modal>
  );
}
