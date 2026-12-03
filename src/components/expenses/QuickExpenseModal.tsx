"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Camera, FileText, Loader2, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/domain/templates";
import { formatFileSize } from "@/lib/media/compressImage";
import { formatMoney } from "@/lib/domain/overview";
import { formatCurrency, getTodayISO } from "@/lib/utils";
import type {
  CreateExpenseInput,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  Phase,
  PhaseFinancialSummary,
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
  /** Gasto por etapa, para avisar antes de salvar quando o lançamento estoura a folga. */
  phaseBreakdown?: PhaseFinancialSummary[];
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
  phaseBreakdown,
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
      setError("Diga com o que foi o gasto.");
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
      setError(err instanceof Error ? err.message : "Não deu para guardar o gasto. Tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  // Etapas em andamento viram atalhos; as demais ficam no seletor.
  const activePhases = phases.filter((phase) => phase.status === "em_andamento");
  const otherPhases = phases.filter((phase) => phase.status !== "em_andamento");
  const phaseIsShortcut = activePhases.some((phase) => phase.id === phaseId);

  // Aviso antes de salvar: este gasto cabe na folga da etapa?
  const selectedPhaseSummary = phaseBreakdown?.find((item) => item.phaseId === phaseId);
  let budgetWarning: string | null = null;
  if (
    !isEditing &&
    selectedPhaseSummary &&
    selectedPhaseSummary.plannedBudget > 0 &&
    !Number.isNaN(numericTotal) &&
    numericTotal > 0
  ) {
    const slack = selectedPhaseSummary.plannedBudget - selectedPhaseSummary.spentAmount;
    if (slack <= 0) {
      budgetWarning = `${selectedPhaseSummary.phaseName} já passou do previsto. Este gasto aumenta o estouro em ${formatMoney(numericTotal)}.`;
    } else if (numericTotal > slack) {
      budgetWarning = `${selectedPhaseSummary.phaseName} tem ${formatMoney(slack)} de folga. Este gasto passa ${formatMoney(numericTotal - slack)} do previsto.`;
    }
  }

  const labelClass = "block text-sm text-[#57534E]";
  const inputClass =
    "mt-1.5 min-h-12 w-full rounded-md border border-[#BDB8AC] bg-white px-3.5 text-base text-[#1C1B19] outline-none focus:border-[#1C1B19] focus:ring-2 focus:ring-[#C2410C]/30";
  const chipClass = (selected: boolean) =>
    `min-h-11 rounded-md border px-3.5 text-[15px] transition ${
      selected
        ? "border-[#1C1B19] bg-[#1C1B19] font-semibold text-[#F7F6F2]"
        : "border-[#BDB8AC] font-medium text-[#1C1B19] hover:border-[#1C1B19]"
    }`;

  const hasValidTotal = !Number.isNaN(numericTotal) && numericTotal > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Editar gasto" : "Novo gasto"}
      description={
        isEditing
          ? "Corrija o valor, a etapa ou troque a foto da nota."
          : "Comece pelo valor. O resto dá para completar depois."
      }
      maxWidthClassName="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6 text-[15px] text-[#1C1B19]">
        <div>
          <label htmlFor="gasto-valor" className={labelClass}>
            Quanto foi?
          </label>
          <div className="mt-1 flex items-baseline gap-2 border-b-2 border-[#1C1B19] pb-1.5 focus-within:border-[#C2410C]">
            <span className="font-display text-2xl font-medium text-[#57534E]">R$</span>
            <input
              id="gasto-valor"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              autoFocus={!isEditing}
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder="0,00"
              className="font-display w-full min-w-0 flex-1 bg-transparent text-[40px] leading-tight font-semibold text-[#1C1B19] outline-none [appearance:textfield] placeholder:text-[#BDB8AC] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="gasto-descricao" className={labelClass}>
            Com o quê?
          </label>
          <input
            id="gasto-descricao"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: 40 sacos de cimento ou medição do pedreiro"
            className={inputClass}
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={`${labelClass} mb-2`}>
            Em qual etapa?
            {activePhases.length > 0 && " As que estão em andamento vêm primeiro."}
          </legend>
          {activePhases.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activePhases.map((phase) => (
                <button
                  key={phase.id}
                  type="button"
                  aria-pressed={phaseId === phase.id}
                  onClick={() => setPhaseId(phase.id)}
                  className={chipClass(phaseId === phase.id)}
                >
                  {phase.name}
                </button>
              ))}
            </div>
          )}
          <select
            aria-label={activePhases.length > 0 ? "Outra etapa" : "Etapa da obra"}
            value={phaseIsShortcut ? "__atalho" : phaseId}
            onChange={(e) => setPhaseId(e.target.value === "__atalho" ? phaseId : e.target.value)}
            className={`${inputClass} mt-0 ${phaseIsShortcut ? "text-[#57534E]" : ""}`}
          >
            {phaseIsShortcut && <option value="__atalho">Outra etapa…</option>}
            <option value="">Geral da obra, sem etapa</option>
            {otherPhases.map((phase) => (
              <option key={phase.id} value={phase.id}>
                {phase.sortOrder}. {phase.name}
              </option>
            ))}
          </select>
          {budgetWarning && (
            <p role="status" className="text-sm font-medium text-[#B91C1C]">
              {budgetWarning}
            </p>
          )}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gasto-quem" className={labelClass}>
              Para quem?
            </label>
            <input
              id="gasto-quem"
              type="text"
              list="obratrack-suppliers-list"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Loja, depósito ou profissional"
              className={inputClass}
            />
            {suppliers.length > 0 && (
              <datalist id="obratrack-suppliers-list">
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.name} />
                ))}
              </datalist>
            )}
          </div>

          <div>
            <label htmlFor="gasto-categoria" className={labelClass}>
              Que tipo de gasto?
            </label>
            <select
              id="gasto-categoria"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className={inputClass}
            >
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isEditing ? (
          <fieldset className="flex flex-col gap-3">
            <legend className={`${labelClass} mb-2`}>Como fica o pagamento?</legend>
            <div className="grid grid-cols-3 overflow-hidden rounded-md border border-[#1C1B19]">
              {(
                [
                  { id: "pago", label: "Já paguei" },
                  { id: "pendente", label: "Vou pagar" },
                  { id: "parcelado", label: "Parcelei" },
                ] as const
              ).map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={paymentMode === option.id}
                  onClick={() => setPaymentMode(option.id)}
                  className={`min-h-[46px] text-[15px] transition ${
                    index > 0 ? "border-l border-[#1C1B19]" : ""
                  } ${
                    paymentMode === option.id
                      ? "bg-[#1C1B19] font-semibold text-[#F7F6F2]"
                      : "font-medium text-[#1C1B19] hover:bg-[#E2DED3]/60"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gasto-forma" className={labelClass}>
                  Forma de pagamento
                </label>
                <select
                  id="gasto-forma"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className={inputClass}
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gasto-data" className={labelClass}>
                  {paymentMode === "pago" ? "Paguei em" : "Data da compra"}
                </label>
                <input
                  id="gasto-data"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              {paymentMode === "pendente" && (
                <div>
                  <label htmlFor="gasto-vencimento" className={labelClass}>
                    Vence em
                  </label>
                  <input
                    id="gasto-vencimento"
                    type="date"
                    required
                    value={firstDueDate}
                    onChange={(e) => setFirstDueDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}

              {paymentMode === "parcelado" && (
                <>
                  <div>
                    <label htmlFor="gasto-parcelas" className={labelClass}>
                      Em quantas vezes?
                    </label>
                    <input
                      id="gasto-parcelas"
                      type="number"
                      inputMode="numeric"
                      min="2"
                      max="60"
                      value={installmentsCount}
                      onChange={(e) => setInstallmentsCount(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="gasto-primeira" className={labelClass}>
                      A 1ª parcela vence em
                    </label>
                    <input
                      id="gasto-primeira"
                      type="date"
                      required
                      value={firstDueDate}
                      onChange={(e) => setFirstDueDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </>
              )}
            </div>

            {paymentMode === "parcelado" && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={firstInstallmentPaid}
                    onChange={(e) => setFirstInstallmentPaid(e.target.checked)}
                    className="h-[18px] w-[18px] accent-[#C2410C]"
                  />
                  A 1ª parcela já está paga
                </label>
                {installmentPreview > 0 && (
                  <p className="font-semibold">
                    {numericInstallments} vezes de {formatCurrency(installmentPreview)}
                  </p>
                )}
              </div>
            )}
          </fieldset>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gasto-forma" className={labelClass}>
                  Forma de pagamento
                </label>
                <select
                  id="gasto-forma"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className={inputClass}
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="gasto-data" className={labelClass}>
                  Data da compra
                </label>
                <input
                  id="gasto-data"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <p className="text-sm text-[#57534E]">
              Se você mudar o valor, {editingExpense?.installments.length === 1 ? "a parcela" : `as ${editingExpense?.installments.length ?? 1} parcelas`}{" "}
              {editingExpense?.installments.length === 1 ? "é recalculada" : "são recalculadas"} na
              mesma proporção. Datas e pagamentos já feitos continuam como estão.
            </p>
          </>
        )}

        <div>
          {receiptFile ? (
            <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-[#1C1B19] px-4">
              <span className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">{receiptFile.name}</span>
                  <span className="text-[13px] text-[#57534E]">
                    {formatFileSize(receiptFile.size)} · nota anexada
                  </span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setReceiptFile(null)}
                aria-label="Remover a nota anexada"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#57534E] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : isEditing && editingExpense?.receiptUrl && !removeExistingReceipt ? (
            <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-[#BDB8AC] px-4">
              <span className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-[#57534E]" strokeWidth={1.75} />
                <span className="truncate">
                  {editingExpense.receiptName ?? "Nota anexada"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setRemoveExistingReceipt(true)}
                className="min-h-11 shrink-0 text-sm font-semibold text-[#B91C1C] underline underline-offset-2"
              >
                Remover
              </button>
            </div>
          ) : (
            <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-dashed border-[#8A857A] px-4 transition hover:border-[#1C1B19]">
              <Camera className="h-[22px] w-[22px] shrink-0" strokeWidth={1.75} />
              <span className="flex flex-col py-2">
                <span className="font-semibold">Fotografar a nota</span>
                <span className="text-[13px] text-[#57534E]">
                  Opcional. Aceita foto ou PDF, e dá para anexar depois.
                </span>
              </span>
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
          )}
        </div>

        <div>
          <label htmlFor="gasto-obs" className={labelClass}>
            Algo para lembrar? (opcional)
          </label>
          <textarea
            id="gasto-obs"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Número da nota, prazo de entrega, o que foi combinado…"
            className={`${inputClass} py-3`}
          />
        </div>

        {error && (
          <div role="alert" className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2.5 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-[#DEDAD0] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-md px-4 text-[15px] font-medium text-[#1C1B19] hover:bg-[#E2DED3]/60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-md bg-[#C2410C] px-5 text-base font-semibold text-white transition hover:bg-[#9A3412] disabled:opacity-60 sm:min-h-[46px]"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
            {isEditing
              ? "Guardar alterações"
              : hasValidTotal
                ? `Guardar gasto de ${formatCurrency(numericTotal)}`
                : "Guardar gasto"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
