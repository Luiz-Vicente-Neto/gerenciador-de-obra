"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, LogOut, Plus } from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ObraTrackMark } from "@/components/brand/ObraTrackLogo";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { DiaryView } from "@/components/diary/DiaryView";
import { ExpensesView } from "@/components/expenses/ExpensesView";
import {
  QuickExpenseModal,
  type ExpensePrefill,
} from "@/components/expenses/QuickExpenseModal";
import { MaterialsView } from "@/components/materials/MaterialsView";
import { PhasesView } from "@/components/phases/PhasesView";
import { CreateProjectModal } from "@/components/projects/CreateProjectModal";
import { SettingsView } from "@/components/settings/SettingsView";
import { SuppliersView } from "@/components/suppliers/SuppliersView";
import { calculateFinancialSummary } from "@/lib/domain/finance";
import {
  getMaterialEffectiveTotal,
  getSelectedOrBestQuote,
} from "@/lib/domain/materials";
import { LocalObraRepository, resetDemoStore } from "@/lib/repository/localRepository";
import { SupabaseObraRepository } from "@/lib/repository/supabaseRepository";
import type { ObraRepository } from "@/lib/repository/types";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  CreateDailyLogInput,
  CreateExpenseInput,
  CreateMaterialInput,
  CreateMaterialQuoteInput,
  CreatePhaseInput,
  CreateProjectInput,
  CreateSupplierInput,
  DailyLog,
  Expense,
  InviteMemberInput,
  MaterialItem,
  MemberRole,
  Phase,
  Project,
  ProjectMember,
  Supplier,
  UpdateExpenseInput,
  UpdateMaterialInput,
  UpdatePhaseInput,
  UpdateProjectInput,
  UpdateSupplierInput,
} from "@/types/obra";

type AppTab =
  | "dashboard"
  | "expenses"
  | "phases"
  | "materials"
  | "suppliers"
  | "diary"
  | "settings";
type SessionMode = "checking" | "unauthenticated" | "demo" | "supabase";

const DEMO_SESSION_KEY = "obratrack_session_demo_v1";

export function ObraApp() {
  const [sessionMode, setSessionMode] = useState<SessionMode>("checking");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);
  const [expensePrefill, setExpensePrefill] = useState<ExpensePrefill | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const repository: ObraRepository | null = useMemo(() => {
    if (sessionMode === "demo") return new LocalObraRepository();
    if (sessionMode === "supabase") return new SupabaseObraRepository();
    return null;
  }, [sessionMode]);

  // Verifica sessão inicial (Supabase ou flag local de Modo Demonstração)
  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      const demoFlag =
        typeof window !== "undefined" &&
        window.localStorage.getItem(DEMO_SESSION_KEY) === "true";

      if (demoFlag) {
        if (active) {
          setUserEmail("visitante@demo.obratrack");
          setSessionMode("demo");
        }
        return;
      }

      if (!isSupabaseConfigured()) {
        if (active) setSessionMode("unauthenticated");
        return;
      }

      try {
        const supabase = getSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (!active) return;

        if (data.session?.user) {
          setUserEmail(data.session.user.email ?? null);
          setSessionMode("supabase");
        } else {
          setSessionMode("unauthenticated");
        }
      } catch {
        if (active) setSessionMode("unauthenticated");
      }
    }

    bootstrapSession();

    if (!isSupabaseConfigured()) return;

    const supabase = getSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        window.localStorage.removeItem(DEMO_SESSION_KEY);
        setUserEmail(session.user.email ?? null);
        setSessionMode("supabase");
      } else if (window.localStorage.getItem(DEMO_SESSION_KEY) !== "true") {
        setUserEmail(null);
        setSessionMode("unauthenticated");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadProjectDetails = useCallback(
    async (repo: ObraRepository, projectId: string) => {
      const [
        loadedPhases,
        loadedExpenses,
        loadedSuppliers,
        loadedMaterials,
        loadedLogs,
        loadedMembers,
      ] = await Promise.all([
        repo.listPhases(projectId),
        repo.listExpenses(projectId),
        repo.listSuppliers(projectId),
        repo.listMaterials(projectId),
        repo.listDailyLogs(projectId),
        repo.listProjectMembers(projectId),
      ]);
      setPhases(loadedPhases);
      setExpenses(loadedExpenses);
      setSuppliers(loadedSuppliers);
      setMaterials(loadedMaterials);
      setDailyLogs(loadedLogs);
      setMembers(loadedMembers);
    },
    []
  );

  const loadAll = useCallback(
    async (repo: ObraRepository, preferredProjectId?: string | null) => {
      setLoadingData(true);
      setErrorBanner(null);
      try {
        const loadedProjects = await repo.listProjects();
        setProjects(loadedProjects);

        if (loadedProjects.length === 0) {
          setActiveProjectId(null);
          setPhases([]);
          setExpenses([]);
          setSuppliers([]);
          setMaterials([]);
          setDailyLogs([]);
          setMembers([]);
          setNewProjectOpen(true);
          return;
        }

        const targetId =
          preferredProjectId && loadedProjects.some((p) => p.id === preferredProjectId)
            ? preferredProjectId
            : loadedProjects[0].id;

        setActiveProjectId(targetId);
        await loadProjectDetails(repo, targetId);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Erro ao carregar dados da obra.");
      } finally {
        setLoadingData(false);
      }
    },
    [loadProjectDetails]
  );

  useEffect(() => {
    if (!repository) return;
    loadAll(repository, activeProjectId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const financialSummary = useMemo(() => {
    if (!activeProject) return null;
    return calculateFinancialSummary(activeProject, phases, expenses);
  }, [activeProject, phases, expenses]);

  function handleEnterDemo() {
    window.localStorage.setItem(DEMO_SESSION_KEY, "true");
    setUserEmail("visitante@demo.obratrack");
    setSessionMode("demo");
  }

  async function handleLogout() {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
    if (sessionMode === "supabase" && isSupabaseConfigured()) {
      await getSupabaseBrowserClient().auth.signOut();
    }
    setProjects([]);
    setActiveProjectId(null);
    setPhases([]);
    setExpenses([]);
    setSuppliers([]);
    setMaterials([]);
    setDailyLogs([]);
    setMembers([]);
    setUserEmail(null);
    setSessionMode("unauthenticated");
  }

  async function handleSelectProject(projectId: string) {
    if (!repository) return;
    setActiveProjectId(projectId);
    setLoadingData(true);
    try {
      await loadProjectDetails(repository, projectId);
    } finally {
      setLoadingData(false);
    }
  }

  async function handleCreateProject(input: CreateProjectInput) {
    if (!repository) return;
    const created = await repository.createProject(input);
    await loadAll(repository, created.id);
    setActiveTab("dashboard");
  }

  async function handleUpdateProject(projectId: string, input: UpdateProjectInput) {
    if (!repository) return;
    const updated = await repository.updateProject(projectId, input);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  async function handleCreatePhase(input: CreatePhaseInput) {
    if (!repository || !activeProject) return;
    const created = await repository.createPhase(activeProject.id, input);
    setPhases((prev) => [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  async function handleUpdatePhase(phaseId: string, input: UpdatePhaseInput) {
    if (!repository) return;
    const updated = await repository.updatePhase(phaseId, input);
    setPhases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  async function handleDeletePhase(phaseId: string) {
    if (!repository) return;
    await repository.deletePhase(phaseId);
    setPhases((prev) => prev.filter((p) => p.id !== phaseId));
    setExpenses((prev) => prev.map((e) => (e.phaseId === phaseId ? { ...e, phaseId: null } : e)));
  }

  async function handleCreateExpense(
    input: CreateExpenseInput,
    sourceMaterialId?: string
  ) {
    if (!repository || !activeProject) return;
    const created = await repository.createExpense(activeProject.id, input);
    setExpenses((prev) => [created, ...prev]);

    if (sourceMaterialId) {
      const updatedMaterial = await repository.updateMaterial(sourceMaterialId, {
        status: "comprado",
        linkedExpenseId: created.id,
      });
      setMaterials((prev) =>
        prev.map((m) => (m.id === updatedMaterial.id ? updatedMaterial : m))
      );
    }
  }

  async function handleCreateSupplier(input: CreateSupplierInput) {
    if (!repository || !activeProject) return;
    const created = await repository.createSupplier(activeProject.id, input);
    setSuppliers((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    );
  }

  async function handleUpdateSupplier(supplierId: string, input: UpdateSupplierInput) {
    if (!repository) return;
    const updated = await repository.updateSupplier(supplierId, input);
    setSuppliers((prev) =>
      prev
        .map((s) => (s.id === updated.id ? updated : s))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    );
  }

  async function handleDeleteSupplier(supplierId: string) {
    if (!repository) return;
    await repository.deleteSupplier(supplierId);
    setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
  }

  async function handleCreateMaterial(input: CreateMaterialInput) {
    if (!repository || !activeProject) return;
    const created = await repository.createMaterial(activeProject.id, input);
    setMaterials((prev) => [created, ...prev]);
  }

  async function handleUpdateMaterial(materialId: string, input: UpdateMaterialInput) {
    if (!repository) return;
    const updated = await repository.updateMaterial(materialId, input);
    setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  async function handleDeleteMaterial(materialId: string) {
    if (!repository) return;
    await repository.deleteMaterial(materialId);
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
  }

  async function handleAddMaterialQuote(
    materialId: string,
    input: CreateMaterialQuoteInput
  ) {
    if (!repository) return;
    const updated = await repository.addMaterialQuote(materialId, input);
    setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  async function handleSelectMaterialQuote(materialId: string, quoteId: string) {
    if (!repository) return;
    const updated = await repository.selectMaterialQuote(materialId, quoteId);
    setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  async function handleDeleteMaterialQuote(materialId: string, quoteId: string) {
    if (!repository) return;
    const updated = await repository.deleteMaterialQuote(materialId, quoteId);
    setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  function handleOpenNewExpenseBlank() {
    setEditingExpense(null);
    setExpensePrefill(null);
    setQuickExpenseOpen(true);
  }

  function handleOpenEditExpense(expense: Expense) {
    setExpensePrefill(null);
    setEditingExpense(expense);
    setQuickExpenseOpen(true);
  }

  function handleConvertMaterialToExpense(material: MaterialItem) {
    setEditingExpense(null);
    const chosen = getSelectedOrBestQuote(material);
    const total = getMaterialEffectiveTotal(material);
    setExpensePrefill({
      description: `${material.name} (${material.quantity} ${material.unit})`,
      totalAmount: total,
      supplierName: chosen?.supplierName ?? "",
      phaseId: material.phaseId,
      category: "material",
      notes: chosen?.notes || material.notes,
      sourceMaterialId: material.id,
    });
    setQuickExpenseOpen(true);
  }

  async function handleCreateDailyLog(input: CreateDailyLogInput) {
    if (!repository || !activeProject) return;
    const created = await repository.createDailyLog(activeProject.id, input);
    setDailyLogs((prev) =>
      [created, ...prev].sort((a, b) => b.logDate.localeCompare(a.logDate))
    );
  }

  async function handleToggleDailyLogIssue(
    logId: string,
    issueId: string,
    resolved: boolean
  ) {
    if (!repository) return;
    const updated = await repository.toggleDailyLogIssue(logId, issueId, resolved);
    setDailyLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  }

  async function handleDeleteDailyLog(logId: string) {
    if (!repository) return;
    await repository.deleteDailyLog(logId);
    setDailyLogs((prev) => prev.filter((l) => l.id !== logId));
  }

  async function handleInviteMember(input: InviteMemberInput) {
    if (!repository || !activeProject) return;
    const created = await repository.inviteProjectMember(activeProject.id, input);
    setMembers((prev) => [...prev, created]);
  }

  async function handleUpdateMemberRole(
    memberId: string,
    role: Exclude<MemberRole, "owner">,
    status: "ativo" | "pendente"
  ) {
    if (!repository) return;
    await repository.updateProjectMemberRole(memberId, role, status);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId && m.status === status ? { ...m, role } : m))
    );
  }

  async function handleRemoveMember(memberId: string, status: "ativo" | "pendente") {
    if (!repository) return;
    await repository.removeProjectMember(memberId, status);
    setMembers((prev) => prev.filter((m) => !(m.id === memberId && m.status === status)));
  }

  async function handleUpdateExpense(expenseId: string, input: UpdateExpenseInput) {
    if (!repository) return;
    const updated = await repository.updateExpense(expenseId, input);
    setExpenses((prev) =>
      prev
        .map((e) => (e.id === updated.id ? updated : e))
        .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate))
    );
  }

  async function handleDeleteExpense(expenseId: string) {
    if (!repository) return;
    await repository.deleteExpense(expenseId);
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  }

  async function handleToggleInstallment(
    expenseId: string,
    installmentId: string,
    paid: boolean
  ) {
    if (!repository) return;
    const updated = await repository.toggleInstallmentPaid(expenseId, installmentId, paid);
    setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  }

  async function handleResetDemo() {
    resetDemoStore();
    if (repository) {
      await loadAll(repository, null);
    }
  }

  if (sessionMode === "checking") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F6F2]">
        <div className="flex items-center gap-2.5 text-[15px] text-[#57534E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#EA580C]" strokeWidth={1.75} />
          Abrindo o ObraTrack…
        </div>
      </div>
    );
  }

  if (sessionMode === "unauthenticated") {
    return (
      <AuthScreen
        onEnterDemo={handleEnterDemo}
        onAuthSuccess={() => setSessionMode("supabase")}
      />
    );
  }

  const navItems: Array<{ id: AppTab; label: string; inMobileBar: boolean }> = [
    { id: "dashboard", label: "Início", inMobileBar: true },
    { id: "expenses", label: "Gastos", inMobileBar: true },
    { id: "phases", label: "Etapas", inMobileBar: false },
    { id: "materials", label: "Compras", inMobileBar: false },
    { id: "diary", label: "Diário", inMobileBar: true },
    { id: "suppliers", label: "Pessoas", inMobileBar: false },
    { id: "settings", label: "Ajustes", inMobileBar: false },
  ];
  const barItems = navItems.filter((item) => item.inMobileBar);
  const moreItems = navItems.filter((item) => !item.inMobileBar);
  const moreIsActive = moreOpen || moreItems.some((item) => item.id === activeTab);

  function goToTab(tab: AppTab) {
    setActiveTab(tab);
    setMoreOpen(false);
  }

  const barLinkClass = (active: boolean) =>
    `flex min-h-12 items-center justify-center text-[13px] ${
      active
        ? "font-semibold text-[#1C1B19] shadow-[inset_0_2px_0_#1C1B19]"
        : "font-medium text-[#57534E]"
    }`;

  return (
    <div className="min-h-dvh bg-[#F7F6F2] pb-24 text-[#1C1B19] lg:flex lg:pb-0">
      {/* Menu lateral (desktop) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:gap-9 lg:overflow-y-auto lg:border-r lg:border-[#DEDAD0] lg:px-7 lg:py-9">
        <div className="flex items-center gap-2.5">
          <ObraTrackMark className="h-[30px] w-[30px]" />
          <span className="font-display text-lg font-semibold">ObraTrack</span>
        </div>

        {activeProject && (
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-[#57534E]">Você está em</span>
            <span className="text-[15px] leading-snug font-semibold">{activeProject.name}</span>
            {activeProject.address && (
              <span className="text-[13px] text-[#57534E]">{activeProject.address}</span>
            )}
          </div>
        )}

        <nav aria-label="Seções da obra" className="-mx-3 flex flex-col gap-0.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-left text-[15px] outline-none transition focus-visible:ring-2 focus-visible:ring-[#C2410C]/50 ${
                  active
                    ? "bg-[#1C1B19] font-semibold text-[#F7F6F2]"
                    : "font-medium text-[#1C1B19] hover:bg-[#E2DED3]/70"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          disabled={!activeProject}
          onClick={handleOpenNewExpenseBlank}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#C2410C] px-3.5 text-[15px] font-semibold text-white transition hover:bg-[#9A3412] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Lançar gasto
        </button>

        <div className="mt-auto flex flex-col gap-2 border-t border-[#DEDAD0] pt-4">
          <div>
            <p className="truncate text-[13px] font-medium">{userEmail ?? "Sessão ativa"}</p>
            <p className="text-[13px] text-[#57534E]">
              {sessionMode === "supabase" ? "Dados salvos na nuvem" : "Modo demonstração"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 self-start text-[13px] font-semibold text-[#1C1B19] underline decoration-[#1C1B19]/30 underline-offset-2 hover:decoration-[#1C1B19]"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sair
          </button>
        </div>
      </aside>

      {/* Cabeçalho do celular */}
      <header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-[#DEDAD0] bg-[#F7F6F2] px-5 py-3 lg:hidden">
        <ObraTrackMark className="h-7 w-7" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">
            {activeProject?.name ?? "ObraTrack"}
          </p>
          {sessionMode === "demo" && (
            <p className="text-xs text-[#57534E]">Modo demonstração</p>
          )}
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-8 lg:ml-64 lg:px-14 lg:py-11">
        {errorBanner && (
          <div className="mb-5 rounded-md border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
            {errorBanner}
          </div>
        )}

        {loadingData && !activeProject ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#EA580C]" strokeWidth={1.75} />
          </div>
        ) : !activeProject || !financialSummary ? (
          <div className="flex max-w-xl flex-col items-start gap-3 py-10">
            <h1 className="text-[30px] leading-tight font-semibold">Qual obra vamos acompanhar?</h1>
            <p className="text-[15px] text-[#3F3C37]">
              Cadastre a obra com o orçamento total e as datas. As dez etapas de uma casa já vêm
              prontas, e você ajusta depois.
            </p>
            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              className="mt-2 inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#C2410C] px-4 text-[15px] font-semibold text-white hover:bg-[#9A3412]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Cadastrar obra
            </button>
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <DashboardView
                project={activeProject}
                summary={financialSummary}
                dailyLogs={dailyLogs}
                materials={materials}
                onMarkInstallmentPaid={(expId, instId) =>
                  handleToggleInstallment(expId, instId, true)
                }
                onToggleIssue={handleToggleDailyLogIssue}
                onNavigateTab={(tab) => goToTab(tab)}
                onOpenNewExpense={handleOpenNewExpenseBlank}
                onResolvePhotoUrl={(path) =>
                  repository ? repository.getPhotoUrl(path) : Promise.resolve(null)
                }
              />
            )}

            {activeTab === "expenses" && (
              <ExpensesView
                projectName={activeProject.name}
                expenses={expenses}
                phases={phases}
                onOpenNewExpense={handleOpenNewExpenseBlank}
                onEditExpense={handleOpenEditExpense}
                onDeleteExpense={handleDeleteExpense}
                onToggleInstallment={handleToggleInstallment}
                onResolveReceiptUrl={(path) =>
                  repository ? repository.getReceiptUrl(path) : Promise.resolve(null)
                }
              />
            )}

            {activeTab === "phases" && (
              <PhasesView
                phases={phases}
                phaseBreakdown={financialSummary.phaseBreakdown}
                projectTotalBudget={activeProject.totalBudget}
                onCreatePhase={handleCreatePhase}
                onUpdatePhase={handleUpdatePhase}
                onDeletePhase={handleDeletePhase}
              />
            )}

            {activeTab === "materials" && (
              <MaterialsView
                materials={materials}
                phases={phases}
                suppliers={suppliers}
                onCreateMaterial={handleCreateMaterial}
                onUpdateMaterial={handleUpdateMaterial}
                onDeleteMaterial={handleDeleteMaterial}
                onAddQuote={handleAddMaterialQuote}
                onSelectQuote={handleSelectMaterialQuote}
                onDeleteQuote={handleDeleteMaterialQuote}
                onConvertToExpense={handleConvertMaterialToExpense}
              />
            )}

            {activeTab === "suppliers" && (
              <SuppliersView
                suppliers={suppliers}
                expenses={expenses}
                onCreateSupplier={handleCreateSupplier}
                onUpdateSupplier={handleUpdateSupplier}
                onDeleteSupplier={handleDeleteSupplier}
              />
            )}

            {activeTab === "diary" && (
              <DiaryView
                logs={dailyLogs}
                phases={phases}
                onCreateLog={handleCreateDailyLog}
                onToggleIssue={handleToggleDailyLogIssue}
                onDeleteLog={handleDeleteDailyLog}
                onResolvePhotoUrl={(path) =>
                  repository ? repository.getPhotoUrl(path) : Promise.resolve(null)
                }
              />
            )}

            {activeTab === "settings" && (
              <SettingsView
                project={activeProject}
                projects={projects}
                members={members}
                mode={sessionMode === "supabase" ? "supabase" : "demo"}
                onSelectProject={handleSelectProject}
                onUpdateProject={handleUpdateProject}
                onInviteMember={handleInviteMember}
                onUpdateMemberRole={handleUpdateMemberRole}
                onRemoveMember={handleRemoveMember}
                onOpenNewProject={() => setNewProjectOpen(true)}
                onResetDemo={sessionMode === "demo" ? handleResetDemo : undefined}
              />
            )}
          </>
        )}
      </main>

      {/* Menu "Mais" do celular */}
      {moreOpen && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-[#1C1B19]/40"
          />
          <div className="absolute inset-x-0 bottom-[73px] flex flex-col border-t border-[#DEDAD0] bg-[#F7F6F2] px-5 pt-2 pb-3">
            {moreItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                aria-current={activeTab === item.id ? "page" : undefined}
                className={`flex min-h-12 items-center border-b border-[#DEDAD0] text-left text-[15px] ${
                  activeTab === item.id ? "font-semibold" : "font-medium"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-12 items-center gap-2 text-left text-[15px] font-medium text-[#57534E]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              Sair
            </button>
          </div>
        </div>
      )}

      {/* Barra inferior do celular: lançar gasto fica no centro, ao alcance do polegar */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-center border-t border-[#DEDAD0] bg-[#F7F6F2] px-2 pt-2 pb-3 lg:hidden"
      >
        {barItems.slice(0, 2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => goToTab(item.id)}
            aria-current={activeTab === item.id && !moreOpen ? "page" : undefined}
            className={barLinkClass(activeTab === item.id && !moreOpen)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          disabled={!activeProject}
          onClick={() => {
            setMoreOpen(false);
            handleOpenNewExpenseBlank();
          }}
          className="mx-0.5 flex min-h-12 items-center justify-center gap-1 rounded-md bg-[#C2410C] text-[13px] font-semibold text-white disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Lançar
        </button>
        {barItems.slice(2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => goToTab(item.id)}
            aria-current={activeTab === item.id && !moreOpen ? "page" : undefined}
            className={barLinkClass(activeTab === item.id && !moreOpen)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          className={barLinkClass(moreIsActive)}
        >
          Mais
        </button>
      </nav>

      {/* Modais globais */}
      <QuickExpenseModal
        open={quickExpenseOpen}
        onClose={() => {
          setQuickExpenseOpen(false);
          setExpensePrefill(null);
          setEditingExpense(null);
        }}
        phases={phases}
        suppliers={suppliers}
        prefill={expensePrefill}
        editingExpense={editingExpense}
        phaseBreakdown={financialSummary?.phaseBreakdown}
        onSubmit={handleCreateExpense}
        onUpdate={handleUpdateExpense}
      />

      <CreateProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onSubmit={handleCreateProject}
        allowDismiss={projects.length > 0}
      />
    </div>
  );
}
