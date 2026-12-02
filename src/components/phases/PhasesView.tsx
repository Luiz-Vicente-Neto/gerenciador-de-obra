"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { PHASE_STATUS_LABELS } from "@/lib/domain/templates";
import { formatCurrency } from "@/lib/utils";
import type {
  CreatePhaseInput,
  Phase,
  PhaseFinancialSummary,
  UpdatePhaseInput,
} from "@/types/obra";

interface PhasesViewProps {
  phases: Phase[];
  phaseBreakdown: PhaseFinancialSummary[];
  projectTotalBudget: number;
  onCreatePhase: (input: CreatePhaseInput) => Promise<void>;
  onUpdatePhase: (phaseId: string, input: UpdatePhaseInput) => Promise<void>;
  onDeletePhase: (phaseId: string) => Promise<void>;
}

export function PhasesView({
  phases,
  phaseBreakdown,
  projectTotalBudget,
  onCreatePhase,
  onUpdatePhase,
  onDeletePhase,
}: PhasesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<Phase | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [plannedBudget, setPlannedBudget] = useState("");
  const [progressPct, setProgressPct] = useState("0");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summaryMap = new Map(phaseBreakdown.map((item) => [item.phaseId, item]));
  const totalPlannedInPhases = phases.reduce((acc, p) => acc + p.plannedBudget, 0);
  const completedCount = phases.filter((p) => p.status === "concluida").length;

  function openCreateModal() {
    setEditingPhase(null);
    setName("");
    setDescription("");
    setPlannedBudget("15000");
    setProgressPct("0");
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(phase: Phase) {
    setEditingPhase(phase);
    setName(phase.name);
    setDescription(phase.description);
    setPlannedBudget(String(phase.plannedBudget));
    setProgressPct(String(phase.progressPct));
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const budgetVal = Number(plannedBudget.replace(",", "."));
    const progressVal = Number(progressPct);

    if (!name.trim() || Number.isNaN(budgetVal) || budgetVal < 0) {
      setError("Informe um nome válido e orçamento maior ou igual a zero.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingPhase) {
        await onUpdatePhase(editingPhase.id, {
          name: name.trim(),
          description: description.trim(),
          plannedBudget: budgetVal,
          progressPct: progressVal,
        });
      } else {
        await onCreatePhase({
          name: name.trim(),
          description: description.trim(),
          plannedBudget: budgetVal,
          progressPct: progressVal,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar fase.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Cronograma &amp; Orçamento por Etapa
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Fases da Obra
          </h1>
          <p className="text-sm text-slate-500">
            {completedCount} de {phases.length} etapas concluídas • Total alocado:{" "}
            <strong className="text-slate-800 tabular-nums">
              {formatCurrency(totalPlannedInPhases)}
            </strong>{" "}
            (Orçamento da obra: {formatCurrency(projectTotalBudget)})
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Nova Fase
        </button>
      </div>

      {phases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">Nenhuma fase cadastrada nesta obra.</p>
          <p className="mt-1 text-xs text-slate-500">
            Crie etapas como Fundação, Alvenaria, Elétrica e Acabamento para organizar os gastos.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800"
          >
            <Plus className="h-4 w-4" />
            Adicionar primeira fase
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {phases.map((phase) => {
            const metrics = summaryMap.get(phase.id);
            const spent = metrics?.spentAmount ?? 0;
            const isOver = metrics?.isOverBudget ?? false;
            const financialPct =
              phase.plannedBudget > 0 ? Math.round((spent / phase.plannedBudget) * 100) : 0;

            return (
              <article
                key={phase.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                          {phase.sortOrder}
                        </span>
                        <h2 className="text-base font-semibold text-slate-900">{phase.name}</h2>
                      </div>
                      {phase.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                          {phase.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(phase)}
                        aria-label={`Editar ${phase.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Excluir a fase "${phase.name}"? As despesas vinculadas continuarão salvas como "Geral da obra".`
                            )
                          ) {
                            onDeletePhase(phase.id);
                          }
                        }}
                        aria-label={`Excluir ${phase.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        phase.status === "concluida"
                          ? "success"
                          : phase.status === "em_andamento"
                            ? "brand"
                            : "default"
                      }
                    >
                      {phase.status === "concluida" && <CheckCircle2 className="h-3 w-3" />}
                      {PHASE_STATUS_LABELS[phase.status]}
                    </Badge>
                    {isOver && (
                      <Badge variant="danger">
                        <AlertTriangle className="h-3 w-3" />
                        Acima do previsto
                      </Badge>
                    )}
                  </div>

                  {/* Orçamento da Fase */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Realizado / Previsto</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isOver ? "text-rose-700" : "text-slate-800"
                        }`}
                      >
                        {formatCurrency(spent)} / {formatCurrency(phase.plannedBudget)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOver ? "bg-rose-600" : "bg-orange-600"
                        }`}
                        style={{ width: `${Math.min(100, financialPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Controle de Progresso Físico */}
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Avanço físico</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {phase.progressPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={phase.progressPct}
                    onChange={(e) =>
                      onUpdatePhase(phase.id, { progressPct: Number(e.target.value) })
                    }
                    aria-label={`Progresso da fase ${phase.name}`}
                    className="mt-2 w-full cursor-pointer accent-emerald-600"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                    {[0, 25, 50, 75, 100].map((mark) => (
                      <button
                        key={mark}
                        type="button"
                        onClick={() => onUpdatePhase(phase.id, { progressPct: mark })}
                        className="rounded px-1 py-0.5 hover:bg-slate-100 hover:text-slate-700"
                      >
                        {mark}%
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Criar / Editar Fase */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPhase ? "Editar Fase da Obra" : "Nova Fase da Obra"}
        description="Ajuste o orçamento previsto e o andamento desta etapa."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Nome da fase *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Marcenaria e Marmoraria"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Descrição / Escopo</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Principais serviços e materiais previstos nesta etapa..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Orçamento previsto (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={plannedBudget}
                onChange={(e) => setPlannedBudget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Progresso inicial (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={progressPct}
                onChange={(e) => setProgressPct(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingPhase ? "Salvar alterações" : "Criar fase"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
