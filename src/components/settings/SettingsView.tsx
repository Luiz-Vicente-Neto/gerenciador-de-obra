"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Building2,
  Check,
  Loader2,
  MailPlus,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { isValidInviteEmail } from "@/lib/domain/diary";
import { MEMBER_ROLE_LABELS } from "@/lib/domain/templates";
import type {
  InviteMemberInput,
  MemberRole,
  Project,
  ProjectMember,
  UpdateProjectInput,
} from "@/types/obra";

interface SettingsViewProps {
  project: Project;
  projects: Project[];
  members: ProjectMember[];
  mode: "supabase" | "demo";
  onSelectProject: (projectId: string) => void;
  onUpdateProject: (projectId: string, input: UpdateProjectInput) => Promise<void>;
  onInviteMember: (input: InviteMemberInput) => Promise<void>;
  onUpdateMemberRole: (
    memberId: string,
    role: Exclude<MemberRole, "owner">,
    status: "ativo" | "pendente"
  ) => Promise<void>;
  onRemoveMember: (memberId: string, status: "ativo" | "pendente") => Promise<void>;
  onOpenNewProject: () => void;
  onResetDemo?: () => void;
}

export function SettingsView({
  project,
  projects,
  members,
  mode,
  onSelectProject,
  onUpdateProject,
  onInviteMember,
  onUpdateMemberRole,
  onRemoveMember,
  onOpenNewProject,
  onResetDemo,
}: SettingsViewProps) {
  const [name, setName] = useState(project.name);
  const [address, setAddress] = useState(project.address);
  const [totalBudget, setTotalBudget] = useState(String(project.totalBudget));
  const [startDate, setStartDate] = useState(project.startDate);
  const [targetEndDate, setTargetEndDate] = useState(project.targetEndDate);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  useEffect(() => {
    setName(project.name);
    setAddress(project.address);
    setTotalBudget(String(project.totalBudget));
    setStartDate(project.startDate);
    setTargetEndDate(project.targetEndDate);
  }, [project]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const budgetVal = Number(totalBudget.replace(",", "."));
    if (!name.trim() || Number.isNaN(budgetVal) || budgetVal < 0) return;

    setSaving(true);
    setSavedFeedback(false);
    try {
      await onUpdateProject(project.id, {
        name: name.trim(),
        address: address.trim(),
        totalBudget: budgetVal,
        startDate,
        targetEndDate,
      });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  async function handleInviteSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isValidInviteEmail(inviteEmail)) {
      setInviteError("Digite um endereço de e-mail válido.");
      return;
    }

    setInviting(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      await onInviteMember({ email: inviteEmail.trim(), role: inviteRole });
      setInviteSuccess(
        mode === "supabase"
          ? `Convite registrado para ${inviteEmail.trim()}. O acesso será liberado no login com este e-mail.`
          : `Convite adicionado para ${inviteEmail.trim()} no Modo Demonstração.`
      );
      setInviteEmail("");
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Erro ao enviar convite.");
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E2DD] pb-4">
        <p className="font-data text-[11px] font-semibold tracking-wider text-[#EA580C] uppercase">
          Parâmetros &amp; Controle de Acesso
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
          Configurações da Obra
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Formulário da obra ativa */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-lg border border-[#E4E2DD] bg-white p-5 lg:col-span-7"
        >
          <h2 className="border-b border-[#E4E2DD] pb-3 text-sm font-semibold text-[#18181B]">
            Dados da Obra Ativa
          </h2>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Identificação da obra</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Endereço / Lote</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">
              Orçamento total planejado (R$)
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
              <label className="block text-xs font-medium text-[#52525B]">Início</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#52525B]">Entrega prevista</label>
              <input
                type="date"
                value={targetEndDate}
                onChange={(e) => setTargetEndDate(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E4E2DD] pt-3">
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                Salvo
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              Salvar alterações
            </button>
          </div>
        </form>

        {/* Obras & Armazenamento — bloco único dividido por 1px */}
        <div className="divide-y divide-[#E4E2DD] rounded-lg border border-[#E4E2DD] bg-white lg:col-span-5">
          <div className="p-5">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm font-semibold text-[#18181B]">Obras Cadastradas</h2>
              <button
                type="button"
                onClick={onOpenNewProject}
                className="inline-flex items-center gap-1 rounded-md bg-[#18181B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
              >
                <Plus className="h-3 w-3" strokeWidth={1.75} />
                Nova
              </button>
            </div>

            <div className="divide-y divide-[#E4E2DD] border-t border-[#E4E2DD]">
              {projects.map((item) => {
                const active = item.id === project.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProject(item.id)}
                    className={`flex w-full items-center justify-between py-2.5 text-left text-xs transition ${
                      active
                        ? "font-semibold text-[#18181B]"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Building2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? "text-[#EA580C]" : "text-[#52525B]"
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    {active && (
                      <span className="font-data shrink-0 text-[10px] font-semibold text-[#EA580C] uppercase">
                        Ativa
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18181B]">Persistência de Dados</h2>
              {mode === "demo" ? (
                <Badge variant="warning">Modo Demo</Badge>
              ) : (
                <span className="font-data text-[11px] font-semibold text-[#15803D] uppercase">
                  Supabase Cloud
                </span>
              )}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
              {mode === "supabase"
                ? "Sincronização ativa no PostgreSQL (Supabase) com políticas RLS por obra e storage privado."
                : "Persistência local via navegador (localStorage). Preencha .env.local para operar com Supabase em produção."}
            </p>

            {mode === "demo" && onResetDemo && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Restaurar os dados originais de demonstração? As alterações locais serão substituídas."
                    )
                  ) {
                    onResetDemo();
                  }
                }}
                className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:bg-[#EFECE6]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Restaurar dados de exemplo
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Equipe e Compartilhamento */}
      <section className="rounded-lg border border-[#E4E2DD] bg-white p-5">
        <div className="flex flex-col gap-2 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">
                Equipe e Compartilhamento da Obra
              </h2>
              <p className="text-xs text-[#52525B]">
                Controle quem pode editar lançamentos ou apenas visualizar relatórios da obra.
              </p>
            </div>
          </div>

          <span className="font-data inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] uppercase">
            <Shield className="h-3 w-3" strokeWidth={1.75} />
            RLS Ativo
          </span>
        </div>

        <form onSubmit={handleInviteSubmit} className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-[#52525B]">E-mail do convidado</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="nome@exemplo.com"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#52525B]">Permissão</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "editor" | "viewer")}
              className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Visualizador</option>
            </select>
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={inviting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A] disabled:opacity-60"
            >
              {inviting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <MailPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              Convidar
            </button>
          </div>
        </form>

        {inviteError && (
          <div className="mt-3 rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
            {inviteError}
          </div>
        )}

        {inviteSuccess && (
          <div className="mt-3 rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-xs text-[#15803D]">
            {inviteSuccess}
          </div>
        )}

        <div className="mt-5 divide-y divide-[#E4E2DD] border-t border-[#E4E2DD]">
          {members.map((member) => {
            const isOwner = member.role === "owner";
            return (
              <div
                key={`${member.status}-${member.id}`}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-xs font-semibold text-[#18181B]">
                      {member.displayName}
                    </p>
                    {member.status === "pendente" && <Badge variant="warning">Convite pendente</Badge>}
                  </div>
                  <p className="font-data truncate text-[11px] text-[#52525B]">{member.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  {isOwner ? (
                    <span className="font-data text-[11px] font-semibold text-[#EA580C] uppercase">
                      {MEMBER_ROLE_LABELS.owner}
                    </span>
                  ) : (
                    <>
                      <select
                        value={member.role}
                        onChange={(e) =>
                          onUpdateMemberRole(
                            member.id,
                            e.target.value as Exclude<MemberRole, "owner">,
                            member.status
                          )
                        }
                        aria-label={`Permissão de ${member.email}`}
                        className="rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#18181B] outline-none focus:border-[#EA580C]"
                      >
                        <option value="editor">Editor</option>
                        <option value="viewer">Visualizador</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover acesso de "${member.email}"?`)) {
                            onRemoveMember(member.id, member.status);
                          }
                        }}
                        aria-label={`Remover ${member.email}`}
                        className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
