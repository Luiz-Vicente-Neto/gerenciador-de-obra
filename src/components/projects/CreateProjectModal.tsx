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
      description="Defina o orçamento inicial e comece com o modelo padrão de fases residenciais."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700">Nome da obra *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Minha Casa — Lote 14"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Endereço / Local</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Rua, lote ou bairro"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Orçamento total previsto (R$) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={totalBudget}
            onChange={(e) => setTotalBudget(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Início da obra</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Previsão de término</label>
            <input
              type="date"
              value={targetEndDate}
              onChange={(e) => setTargetEndDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <input
            type="checkbox"
            checked={useDefaultPhases}
            onChange={(e) => setUseDefaultPhases(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-orange-700"
          />
          <span className="text-xs leading-relaxed text-slate-700">
            <strong className="block text-slate-900">
              Criar automaticamente as 10 fases padrão de casa residencial
            </strong>
            Divide o orçamento proporcionalmente entre Projeto, Fundação, Estrutura, Alvenaria,
            Telhado, Instalações, Reboco, Esquadrias, Pintura e Área Externa (totalmente editável).
          </span>
        </label>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          {allowDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar Obra
          </button>
        </div>
      </form>
    </Modal>
  );
}
