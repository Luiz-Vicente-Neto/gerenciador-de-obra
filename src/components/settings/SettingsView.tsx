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

  // Estado do formulário de convite colaborativo
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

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
          ? `Convite registrado para ${inviteEmail.trim()}. Assim que a pessoa fizer login com este e-mail, a obra aparecerá automaticamente.`
          : `Convite adicionado para ${inviteEmail.trim()} no Modo Demonstração.`
      );
      setInviteEmail("");
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Erro ao enviar convite.");
    } finally {
      setInviting(false);
    }
  }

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

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
          Preferências &amp; Obras
        </p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
          Configurações da Obra
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Formulário da obra ativa */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <h2 className="text-base font-semibold text-slate-900">Dados da Obra Ativa</h2>

          <div>
            <label className="block text-xs font-medium text-slate-700">Nome da obra</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Endereço</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Orçamento total planejado (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={totalBudget}
              onChange={(e) => setTotalBudget(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Início</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Previsão término</label>
              <input
                type="date"
                value={targetEndDate}
                onChange={(e) => setTargetEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="h-4 w-4" />
                Alterações salvas
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar alterações
            </button>
          </div>
        </form>

        {/* Troca de obra & Modo de armazenamento */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Minhas Obras</h2>
              <button
                type="button"
                onClick={onOpenNewProject}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {projects.map((item) => {
                const active = item.id === project.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProject(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      active
                        ? "border-orange-300 bg-orange-50/70 font-semibold text-orange-950"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Building2 className="h-4 w-4 shrink-0 text-orange-700" />
                      <span className="truncate">{item.name}</span>
                    </span>
                    {active && <Badge variant="brand">Ativa</Badge>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Armazenamento</h2>
              <Badge variant={mode === "supabase" ? "success" : "warning"}>
                {mode === "supabase" ? "Supabase Cloud" : "Modo Demonstração"}
              </Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {mode === "supabase"
                ? "Seus dados estão sincronizados no PostgreSQL (Supabase) com Row Level Security e backup em nuvem."
                : "Os dados estão salvos no localStorage deste navegador para demonstração. Configure as variáveis do Supabase em .env.local para usar em produção."}
            </p>

            {mode === "demo" && onResetDemo && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Restaurar os dados originais de demonstração? As alterações locais atuais serão substituídas."
                    )
                  ) {
                    onResetDemo();
                  }
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar dados de demonstração
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compartilhamento Colaborativo da Obra */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Equipe e Compartilhamento da Obra
              </h2>
              <p className="text-xs text-slate-500">
                Convide cônjuge, arquiteto ou mestre de obras definindo quem pode editar ou apenas
                acompanhar.
              </p>
            </div>
          </div>

          <Badge variant="default">
            <Shield className="h-3 w-3" />
            Protegido por RLS
          </Badge>
        </div>

        {/* Formulário de convite */}
        <form onSubmit={handleInviteSubmit} className="mt-5 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700">
              E-mail do convidado
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="nome@exemplo.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700">Permissão</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "editor" | "viewer")}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
            >
              <option value="editor">Editor (lança dados)</option>
              <option value="viewer">Visualizador (leitura)</option>
            </select>
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={inviting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {inviting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MailPlus className="h-4 w-4" />
              )}
              Convidar
            </button>
          </div>
        </form>

        {inviteError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {inviteError}
          </div>
        )}

        {inviteSuccess && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            {inviteSuccess}
          </div>
        )}

        {/* Lista de membros e convites */}
        <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200/80">
          {members.map((member) => {
            const isOwner = member.role === "owner";
            return (
              <div
                key={`${member.status}-${member.id}`}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {member.displayName}
                    </p>
                    <Badge variant={member.status === "ativo" ? "success" : "warning"}>
                      {member.status === "ativo" ? "Ativo" : "Convite pendente"}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-slate-500">{member.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  {isOwner ? (
                    <Badge variant="brand">{MEMBER_ROLE_LABELS.owner}</Badge>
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
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-orange-600"
                      >
                        <option value="editor">Editor</option>
                        <option value="viewer">Visualizador</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover acesso de "${member.email}" desta obra?`)) {
                            onRemoveMember(member.id, member.status);
                          }
                        }}
                        aria-label={`Remover ${member.email}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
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
