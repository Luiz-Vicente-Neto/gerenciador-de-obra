"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  HardHat,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Plus,
  ReceiptText,
  Settings,
  Users,
} from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";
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
import { Badge } from "@/components/ui/Badge";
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
  const [newProjectOpen, setNewProjectOpen] = useState(false);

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
    setExpensePrefill(null);
    setQuickExpenseOpen(true);
  }

  function handleConvertMaterialToExpense(material: MaterialItem) {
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
      <div className="flex min-h-dvh items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-orange-700" />
          Carregando ObraTrack...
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

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
    showInMobileBar: boolean;
  }> = [
    {
      id: "dashboard",
      label: "Dashboard",
      mobileLabel: "Início",
      icon: LayoutDashboard,
      showInMobileBar: true,
    },
    {
      id: "expenses",
      label: "Financeiro",
      mobileLabel: "Gastos",
      icon: ReceiptText,
      showInMobileBar: true,
    },
    {
      id: "phases",
      label: "Fases da Obra",
      mobileLabel: "Fases",
      icon: Layers,
      showInMobileBar: true,
    },
    {
      id: "materials",
      label: "Materiais",
      mobileLabel: "Materiais",
      icon: Package,
      showInMobileBar: true,
    },
    {
      id: "diary",
      label: "Diário de Obra",
      mobileLabel: "Diário",
      icon: BookOpen,
      showInMobileBar: true,
    },
    {
      id: "suppliers",
      label: "Fornecedores",
      mobileLabel: "Contatos",
      icon: Users,
      showInMobileBar: false,
    },
    {
      id: "settings",
      label: "Configurações",
      mobileLabel: "Config.",
      icon: Settings,
      showInMobileBar: false,
    },
  ];

  return (
    <div className="min-h-dvh bg-slate-50 pb-24 lg:flex lg:pb-0">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-700 text-white shadow-xs">
            <HardHat className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold tracking-tight text-slate-900">ObraTrack</p>
            <p className="truncate text-[11px] text-slate-500">
              {sessionMode === "demo" ? "Modo Demonstração" : "Sincronizado na Nuvem"}
            </p>
          </div>
        </div>

        <div className="p-4">
          <button
            type="button"
            disabled={!activeProject}
            onClick={handleOpenNewExpenseBlank}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Novo Gasto
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-orange-50 text-orange-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2">
            <p className="truncate text-xs font-medium text-slate-700">
              {userEmail ?? "Usuário conectado"}
            </p>
            <Badge
              variant={sessionMode === "supabase" ? "success" : "warning"}
              className="mt-1"
            >
              {sessionMode === "supabase" ? "Supabase" : "Demo Local"}
            </Badge>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Cabeçalho Mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-700 text-white">
            <HardHat className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {activeProject?.name ?? "ObraTrack"}
            </p>
            <p className="text-[11px] text-slate-500">
              {sessionMode === "demo" ? "Modo Demonstração" : "Nuvem Supabase"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("suppliers")}
            aria-label="Fornecedores e contatos"
            className={`rounded-lg p-2 ${
              activeTab === "suppliers"
                ? "bg-orange-50 text-orange-700"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            <Users className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            aria-label="Configurações da obra"
            className={`rounded-lg p-2 ${
              activeTab === "settings"
                ? "bg-orange-50 text-orange-700"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sair"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:ml-64 lg:px-8 lg:py-8">
        {errorBanner && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorBanner}
          </div>
        )}

        {loadingData && !activeProject ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-orange-700" />
          </div>
        ) : !activeProject || !financialSummary ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-slate-900">Nenhuma obra cadastrada</h2>
            <p className="mt-1 text-sm text-slate-500">
              Cadastre sua primeira obra para começar a acompanhar o orçamento e as fases.
            </p>
            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800"
            >
              <Plus className="h-4 w-4" />
              Cadastrar Minha Obra
            </button>
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <DashboardView
                project={activeProject}
                summary={financialSummary}
                onMarkInstallmentPaid={(expId, instId) =>
                  handleToggleInstallment(expId, instId, true)
                }
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenNewExpense={handleOpenNewExpenseBlank}
              />
            )}

            {activeTab === "expenses" && (
              <ExpensesView
                projectName={activeProject.name}
                expenses={expenses}
                phases={phases}
                onOpenNewExpense={handleOpenNewExpenseBlank}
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

      {/* Botão flutuante Mobile (+ Novo Gasto) */}
      {activeProject && (
        <button
          type="button"
          onClick={handleOpenNewExpenseBlank}
          aria-label="Novo gasto"
          className="fixed right-4 bottom-20 z-30 flex items-center gap-2 rounded-full bg-orange-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-900/30 transition hover:bg-orange-800 active:scale-95 lg:hidden"
        >
          <Plus className="h-5 w-5" />
          Gasto
        </button>
      )}

      {/* Barra de navegação inferior Mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-sm lg:hidden">
        {navItems
          .filter((item) => item.showInMobileBar)
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium ${
                  active ? "text-orange-700" : "text-slate-500"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.mobileLabel}
              </button>
            );
          })}
      </nav>

      {/* Modais globais */}
      <QuickExpenseModal
        open={quickExpenseOpen}
        onClose={() => {
          setQuickExpenseOpen(false);
          setExpensePrefill(null);
        }}
        phases={phases}
        suppliers={suppliers}
        prefill={expensePrefill}
        onSubmit={handleCreateExpense}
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
