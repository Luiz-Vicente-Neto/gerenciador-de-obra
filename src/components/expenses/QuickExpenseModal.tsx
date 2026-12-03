"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Camera, FileText, Loader2, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/domain/templates";
import { formatFileSize } from "@/lib/media/compressImage";
import { formatCurrency, getTodayISO } from "@/lib/utils";
import type {
  CreateExpenseInput,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  Phase,
  Supplier,
  UpdateExpenseInput,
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
  editingExpense?: Expense | null;
  onSubmit: (input: CreateExpenseInput, sourceMaterialId?: string) => Promise<void>;
  onUpdate?: (expenseId: string, input: UpdateExpenseInput) => Promise<void>;
}

export function QuickExpenseModal({
  open,
  onClose,
  phases,
  suppliers = [],
  prefill = null,
  editingExpense = null,
  onSubmit,
  onUpdate,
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
  const [removeExistingReceipt, setRemoveExistingReceipt] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(editingExpense);

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setDescription(editingExpense.description);
      setTotalAmount(String(editingExpense.totalAmount));
      setCategory(editingExpense.category);
      setPhaseId(editingExpense.phaseId ?? "");
      setSupplierName(editingExpense.supplierName);
      setExpenseDate(editingExpense.expenseDate);
      setPaymentMethod(editingExpense.paymentMethod);
      setNotes(editingExpense.notes);
      setReceiptFile(null);
      setRemoveExistingReceipt(false);
      setError(null);
      return;
    }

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
      setExpenseDate(getTodayISO());
      setNotes(prefill.notes ?? "");
      setReceiptFile(null);
      setRemoveExistingReceipt(false);
      setError(null);
    } else {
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
      setRemoveExistingReceipt(false);
      setNotes("");
      setError(null);
    }
  }, [open, prefill, editingExpense]);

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
      setError("Informe uma descrição para o lançamento.");
      return;
    }
    if (Number.isNaN(numericTotal) || numericTotal <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingExpense && onUpdate) {
        await onUpdate(editingExpense.id, {
          description: description.trim(),
          totalAmount: numericTotal,
          category,
          phaseId: phaseId || null,
          supplierName: supplierName.trim(),
          expenseDate,
          paymentMethod,
          receiptFile,
          removeReceipt: removeExistingReceipt,
          notes: notes.trim(),
        });
      } else {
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
      }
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
      title={isEditing ? "Editar Lançamento Financeiro" : "Novo Lançamento Financeiro"}
      description={
        isEditing
          ? "Atualize dados, etapa, valor ou anexe/substitua o comprovante fiscal."
          : "Registre material, mão de obra, parcelamento e comprovante fiscal."
      }
      maxWidthClassName="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="block text-xs font-medium text-[#52525B]">Descrição *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Cimento CP-II (40 sacos) ou Medição pedreiro"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-[#52525B]">Valor total (R$) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder="0,00"
              className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm font-semibold text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#52525B]">Etapa da obra</label>
            <select
              value={phaseId}
              onChange={(e) => setPhaseId(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            >
              <option value="">Geral da obra</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>
                  {String(phase.sortOrder).padStart(2, "0")}. {phase.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Categoria *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            >
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-[#52525B]">
              Fornecedor / Profissional
            </label>
            <input
              type="text"
              list="obratrack-suppliers-list"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Depósito, loja ou prestador"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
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
            <label className="block text-xs font-medium text-[#52525B]">Data *</label>
            <input
              type="date"
              required
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-2.5 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-[#52525B]">Forma de pagamento</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            >
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isEditing ? (
          <div>
            <span className="block text-xs font-medium text-[#52525B]">Condição de pagamento</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-md border border-[#E4E2DD] bg-[#F7F6F2] p-1 text-xs font-semibold">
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
                  className={`rounded py-1.5 transition ${
                    paymentMode === option.id
                      ? "border border-[#E4E2DD] bg-white text-[#EA580C]"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {paymentMode === "pendente" && (
              <div className="mt-2.5 rounded-md border border-[#FDE68A] bg-[#FEF3C7] p-3">
                <label className="block text-xs font-medium text-[#B45309]">
                  Data de vencimento *
                </label>
                <input
                  type="date"
                  required
                  value={firstDueDate}
                  onChange={(e) => setFirstDueDate(e.target.value)}
                  className="font-data mt-1 w-full rounded-md border border-[#FDE68A] bg-white px-3 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] sm:max-w-xs"
                />
              </div>
            )}

            {paymentMode === "parcelado" && (
              <div className="mt-2.5 space-y-3 rounded-md border border-[#E4E2DD] bg-[#F7F6F2] p-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#52525B]">
                      Número de parcelas
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="60"
                      value={installmentsCount}
                      onChange={(e) => setInstallmentsCount(e.target.value)}
                      className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-1.5 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52525B]">
                      Vencimento da 1ª parcela
                    </label>
                    <input
                      type="date"
                      required
                      value={firstDueDate}
                      onChange={(e) => setFirstDueDate(e.target.value)}
                      className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#18181B]">
                    <input
                      type="checkbox"
                      checked={firstInstallmentPaid}
                      onChange={(e) => setFirstInstallmentPaid(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#EA580C]"
                    />
                    1ª parcela já quitada
                  </label>

                  {installmentPreview > 0 && (
                    <p className="font-data text-xs font-semibold text-[#EA580C]">
                      {numericInstallments}x de ~{formatCurrency(installmentPreview)}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-3 py-2 text-[11px] text-[#52525B]">
            Ao alterar o valor total, as{" "}
            <strong className="font-data text-[#18181B]">
              {editingExpense?.installments.length ?? 1}
            </strong>{" "}
            parcela(s) existentes são recalculadas proporcionalmente mantendo datas e baixas.
          </p>
        )}

        <div>
          <label className="block text-xs font-medium text-[#52525B]">
            Comprovante / Nota fiscal (opcional)
          </label>
          {receiptFile ? (
            <div className="mt-1.5 flex items-center justify-between rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-xs text-[#15803D]">
              <span className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="font-data truncate font-medium">
                  {receiptFile.name} ({formatFileSize(receiptFile.size)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => setReceiptFile(null)}
                className="ml-2 rounded p-1 hover:bg-white/60"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : isEditing && editingExpense?.receiptUrl && !removeExistingReceipt ? (
            <div className="mt-1.5 flex items-center justify-between rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-3 py-2 text-xs text-[#18181B]">
              <span className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 shrink-0 text-[#52525B]" strokeWidth={1.75} />
                <span className="font-data truncate">
                  {editingExpense.receiptName ?? "Comprovante anexado"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setRemoveExistingReceipt(true)}
                className="ml-2 text-[11px] font-semibold text-[#B91C1C] hover:underline"
              >
                Remover
              </button>
            </div>
          ) : (
            <>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#D6D3CD] bg-[#F7F6F2] px-4 py-2.5 text-xs font-medium text-[#52525B] transition hover:border-[#EA580C] hover:text-[#18181B]">
                <Camera className="h-4 w-4" strokeWidth={1.75} />
                Fotografar nota ou anexar imagem/PDF
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    setReceiptFile(e.target.files?.[0] ?? null);
                    setRemoveExistingReceipt(false);
                  }}
                />
              </label>
              <p className="mt-1 text-[10px] text-[#52525B]">
                Fotos de câmera são comprimidas automaticamente no navegador antes do envio.
              </p>
            </>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#52525B]">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nº da NF, previsão de entrega ou referência da medição..."
            className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
          />
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#C2410C] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
            {isEditing ? "Salvar Alterações" : "Salvar Lançamento"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
