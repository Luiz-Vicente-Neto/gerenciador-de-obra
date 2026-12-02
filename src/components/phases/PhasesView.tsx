"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Check,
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
  const inProgressCount = phases.filter((p) => p.status === "em_andamento").length;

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
      setError(err instanceof Error ? err.message : "Erro ao salvar etapa.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[11px] font-semibold tracking-wider text-[#EA580C] uppercase">
            Cronograma Físico-Financeiro
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            Etapas da Obra
          </h1>
          <p className="mt-0.5 text-xs text-[#52525B]">
            <span className="font-data font-semibold text-[#15803D]">{completedCount}</span>{" "}
            concluídas •{" "}
            <span className="font-data font-semibold text-[#B45309]">{inProgressCount}</span> em
            execução • Alocado:{" "}
            <span className="font-data font-semibold text-[#18181B]">
              {formatCurrency(totalPlannedInPhases)}
            </span>{" "}
            de{" "}
            <span className="font-data">{formatCurrency(projectTotalBudget)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Nova Etapa
        </button>
      </div>

      {/* Linha do tempo / Prancha estruturada de etapas */}
      {phases.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D6D3CD] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#18181B]">Nenhuma etapa cadastrada.</p>
          <p className="mt-1 text-xs text-[#52525B]">
            Crie etapas físicas (Fundação, Estrutura, Alvenaria, Elétrica, Acabamento).
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Adicionar primeira etapa
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
          <div className="hidden border-b border-[#E4E2DD] bg-[#F7F6F2] px-5 py-2.5 text-[11px] font-semibold text-[#52525B] uppercase lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="col-span-4">Etapa / Escopo</div>
            <div className="col-span-3">Orçado vs. Realizado</div>
            <div className="col-span-4">Avanço Físico</div>
            <div className="col-span-1 text-right">Ações</div>
          </div>

          <div className="divide-y divide-[#E4E2DD]">
            {phases.map((phase) => {
              const metrics = summaryMap.get(phase.id);
              const spent = metrics?.spentAmount ?? 0;
              const isOver = metrics?.isOverBudget ?? false;
              const financialPct =
                phase.plannedBudget > 0 ? Math.round((spent / phase.plannedBudget) * 100) : 0;

              return (
                <article
                  key={phase.id}
                  className="grid gap-4 px-5 py-4 transition hover:bg-[#F7F6F2]/50 lg:grid-cols-12 lg:items-center"
                >
                  {/* Identificação e status */}
                  <div className="lg:col-span-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`font-data mt-0.5 flex h-6 w-7 shrink-0 items-center justify-center rounded border text-[11px] font-bold ${
                          phase.status === "concluida"
                            ? "border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]"
                            : phase.status === "em_andamento"
                              ? "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]"
                              : "border-[#E4E2DD] bg-[#F7F6F2] text-[#52525B]"
                        }`}
                      >
                        {String(phase.sortOrder).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="text-sm font-semibold text-[#18181B]">{phase.name}</h2>
                          <Badge
                            variant={
                              phase.status === "concluida"
                                ? "success"
                                : phase.status === "em_andamento"
                                  ? "warning"
                                  : "default"
                            }
                          >
                            {phase.status === "concluida" && (
                              <Check className="h-3 w-3" strokeWidth={2} />
                            )}
                            {PHASE_STATUS_LABELS[phase.status]}
                          </Badge>
                          {isOver && (
                            <Badge variant="danger">
                              <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
                              Estouro
                            </Badge>
                          )}
                        </div>
                        {phase.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                            {phase.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Orçado vs Realizado */}
                  <div className="lg:col-span-3">
                    <div className="flex items-baseline justify-between text-xs">
                      <span
                        className={`font-data font-semibold ${
                          isOver ? "text-[#B91C1C]" : "text-[#18181B]"
                        }`}
                      >
                        {formatCurrency(spent)}
                      </span>
                      <span className="font-data text-[11px] text-[#52525B]">
                        / {formatCurrency(phase.plannedBudget)}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-10 gap-0.5">
                      {Array.from({ length: 10 }, (_, idx) => {
                        const active = idx < Math.round(Math.min(100, financialPct) / 10);
                        return (
                          <span
                            key={idx}
                            className={`h-2 rounded-[1px] ${
                              active
                                ? isOver
                                  ? "bg-[#B91C1C]"
                                  : "bg-[#EA580C]"
                                : "bg-[#EFECE6]"
                            }`}
                          />
                        );
                      })}
                    </div>
                    <p className="font-data mt-1 text-[11px] text-[#52525B]">
                      {financialPct}% do previsto
                    </p>
                  </div>

                  {/* Avanço Físico */}
                  <div className="lg:col-span-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#52525B]">Execução física</span>
                      <span className="font-data font-bold text-[#15803D]">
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
                      aria-label={`Progresso da etapa ${phase.name}`}
                      className="mt-1.5 w-full cursor-pointer accent-[#15803D]"
                    />
                    <div className="mt-1 flex justify-between">
                      {[0, 25, 50, 75, 100].map((mark) => (
                        <button
                          key={mark}
                          type="button"
                          onClick={() => onUpdatePhase(phase.id, { progressPct: mark })}
                          className={`font-data rounded px-1.5 py-0.5 text-[10px] transition ${
                            phase.progressPct === mark
                              ? "bg-[#DCFCE7] font-semibold text-[#15803D]"
                              : "text-[#52525B] hover:bg-[#EFECE6]"
                          }`}
                        >
                          {mark}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex items-center justify-end gap-1 lg:col-span-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(phase)}
                      aria-label={`Editar ${phase.name}`}
                      className="rounded-md border border-transparent p-1.5 text-[#52525B] transition hover:border-[#E4E2DD] hover:bg-white hover:text-[#18181B]"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Excluir a etapa "${phase.name}"? Os lançamentos vinculados permanecerão como "Geral da obra".`
                          )
                        ) {
                          onDeletePhase(phase.id);
                        }
                      }}
                      aria-label={`Excluir ${phase.name}`}
                      className="rounded-md border border-transparent p-1.5 text-[#52525B] transition hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Criar / Editar Etapa */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPhase ? "Editar Etapa da Obra" : "Nova Etapa da Obra"}
        description="Defina orçamento previsto e percentual de avanço físico."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#52525B]">Nome da etapa *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Marcenaria e Marmoraria"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Escopo / Descrição</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Serviços e insumos contemplados nesta etapa..."
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#52525B]">
                Orçamento previsto (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={plannedBudget}
                onChange={(e) => setPlannedBudget(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">
                Avanço físico (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={progressPct}
                onChange={(e) => setProgressPct(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              {editingPhase ? "Salvar alterações" : "Criar etapa"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
