"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { addMonthsISO, getTodayISO } from "@/lib/utils";
import type { CreateProjectInput } from "@/types/obra";

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: CreateProjectInput) => Promise<void>;
  allowDismiss?: boolean;
}

export function CreateProjectModal({
  open,
  onClose,
  onSubmit,
  allowDismiss = true,
}: CreateProjectModalProps) {
  const today = getTodayISO();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [totalBudget, setTotalBudget] = useState("250000");
  const [startDate, setStartDate] = useState(today);
  const [targetEndDate, setTargetEndDate] = useState(addMonthsISO(today, 12));
  const [useDefaultPhases, setUseDefaultPhases] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const budgetNumber = Number(totalBudget.replace(",", "."));
    if (!name.trim() || Number.isNaN(budgetNumber) || budgetNumber < 0) {
      setError("Informe um nome válido e um orçamento maior ou igual a zero.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        address: address.trim(),
        totalBudget: budgetNumber,
        startDate,
        targetEndDate,
        useDefaultPhases,
      });
      setName("");
      setAddress("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar obra.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={allowDismiss ? onClose : () => {}}
      title="Cadastrar Nova Obra"
      description="Defina orçamento global, prazos e estrutura inicial de etapas."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#52525B]">Identificação da obra *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Casa Térrea 145 m² — Lote 14"
            className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#52525B]">Endereço / Lote</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Rua, lote ou condomínio"
            className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#52525B]">
            Orçamento total previsto (R$) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={totalBudget}
            onChange={(e) => setTotalBudget(e.target.value)}
            className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#52525B]">Data de início</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#52525B]">Previsão de término</label>
            <input
              type="date"
              value={targetEndDate}
              onChange={(e) => setTargetEndDate(e.target.value)}
              className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#E4E2DD] bg-[#F7F6F2] p-3">
          <input
            type="checkbox"
            checked={useDefaultPhases}
            onChange={(e) => setUseDefaultPhases(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-[#EA580C]"
          />
          <span className="text-xs leading-relaxed text-[#52525B]">
            <strong className="block text-[#18181B]">
              Gerar estrutura padrão com 10 etapas residenciais
            </strong>
            Distribui o orçamento previsto proporcionalmente do projeto aos acabamentos finais.
          </span>
        </label>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
          {allowDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#C2410C] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
            Criar Obra
          </button>
        </div>
      </form>
    </Modal>
  );
}
