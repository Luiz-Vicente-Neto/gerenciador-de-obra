import { getTodayISO } from "@/lib/utils";
import { DEFAULT_RESIDENTIAL_PHASES } from "@/lib/domain/templates";
import {
  deriveExpenseStatus,
  generateInstallments,
  rebalanceInstallmentsAmount,
  roundMoney,
} from "@/lib/domain/finance";
import { compressImageFile } from "@/lib/media/compressImage";
import { createDemoSeedState, type DemoStoreState } from "@/lib/repository/demoSeed";
import type { ObraRepository } from "@/lib/repository/types";
import type {
  CreateDailyLogInput,
  CreateExpenseInput,
  CreateMaterialInput,
  CreateMaterialQuoteInput,
  CreatePhaseInput,
  CreateProjectInput,
  CreateSupplierInput,
  DailyLog,
  DiaryPhoto,
  Expense,
  InviteMemberInput,
  MaterialItem,
  MaterialQuote,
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

const STORAGE_KEY = "obratrack_demo_state_v1";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo selecionado."));
    reader.readAsDataURL(file);
  });
}

function readState(): DemoStoreState {
  if (typeof window === "undefined") {
    return createDemoSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createDemoSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    const seeded = createDemoSeedState();
    const hydrated: DemoStoreState = {
      projects: parsed.projects ?? seeded.projects,
      phases: parsed.phases ?? seeded.phases,
      expenses: parsed.expenses ?? seeded.expenses,
      suppliers: parsed.suppliers ?? seeded.suppliers,
      materials: parsed.materials ?? seeded.materials,
      dailyLogs: parsed.dailyLogs ?? seeded.dailyLogs,
      members: parsed.members ?? seeded.members,
    };
    if (!parsed.suppliers || !parsed.materials || !parsed.dailyLogs || !parsed.members) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
    }
    return hydrated;
  } catch {
    const seeded = createDemoSeedState();
    return seeded;
  }
}

function writeState(state: DemoStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Caso o localStorage atinja limite por anexos muito grandes, mantém estado em memória.
  }
}

export function resetDemoStore(): void {
  if (typeof window === "undefined") return;
  const seeded = createDemoSeedState();
  writeState(seeded);
}

export class LocalObraRepository implements ObraRepository {
  readonly mode = "demo" as const;

  async listProjects(): Promise<Project[]> {
    return readState().projects;
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const state = readState();
    const project: Project = {
      id: createId("obra"),
      ownerId: "demo-user",
      name: input.name.trim(),
      address: input.address.trim(),
      totalBudget: roundMoney(input.totalBudget),
      startDate: input.startDate,
      targetEndDate: input.targetEndDate,
      createdAt: new Date().toISOString(),
    };

    state.projects.push(project);

    if (input.useDefaultPhases) {
      const defaultPhases: Phase[] = DEFAULT_RESIDENTIAL_PHASES.map((tpl, index) => ({
        id: createId("phase"),
        projectId: project.id,
        name: tpl.name,
        description: tpl.description,
        sortOrder: index + 1,
        plannedBudget: roundMoney(project.totalBudget * tpl.budgetShare),
        progressPct: 0,
        status: "nao_iniciada",
      }));
      state.phases.push(...defaultPhases);
    }

    writeState(state);
    return project;
  }

  async updateProject(projectId: string, input: UpdateProjectInput): Promise<Project> {
    const state = readState();
    const index = state.projects.findIndex((p) => p.id === projectId);
    if (index === -1) throw new Error("Obra não encontrada.");

    const updated: Project = {
      ...state.projects[index],
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.address !== undefined ? { address: input.address.trim() } : {}),
      ...(input.totalBudget !== undefined ? { totalBudget: roundMoney(input.totalBudget) } : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.targetEndDate !== undefined ? { targetEndDate: input.targetEndDate } : {}),
    };

    state.projects[index] = updated;
    writeState(state);
    return updated;
  }

  async listPhases(projectId: string): Promise<Phase[]> {
    return readState()
      .phases.filter((p) => p.projectId === projectId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async createPhase(projectId: string, input: CreatePhaseInput): Promise<Phase> {
    const state = readState();
    const existing = state.phases.filter((p) => p.projectId === projectId);
    const maxOrder = existing.reduce((max, p) => Math.max(max, p.sortOrder), 0);
    const progressPct = Math.max(0, Math.min(100, Math.round(input.progressPct ?? 0)));

    const phase: Phase = {
      id: createId("phase"),
      projectId,
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      sortOrder: maxOrder + 1,
      plannedBudget: roundMoney(input.plannedBudget),
      progressPct,
      status:
        input.status ??
        (progressPct >= 100 ? "concluida" : progressPct > 0 ? "em_andamento" : "nao_iniciada"),
    };

    state.phases.push(phase);
    writeState(state);
    return phase;
  }

  async updatePhase(phaseId: string, input: UpdatePhaseInput): Promise<Phase> {
    const state = readState();
    const index = state.phases.findIndex((p) => p.id === phaseId);
    if (index === -1) throw new Error("Fase não encontrada.");

    const current = state.phases[index];
    const nextProgress =
      input.progressPct !== undefined
        ? Math.max(0, Math.min(100, Math.round(input.progressPct)))
        : current.progressPct;

    let nextStatus = input.status ?? current.status;
    if (input.progressPct !== undefined && input.status === undefined) {
      nextStatus =
        nextProgress >= 100 ? "concluida" : nextProgress > 0 ? "em_andamento" : "nao_iniciada";
    }

    const updated: Phase = {
      ...current,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.plannedBudget !== undefined ? { plannedBudget: roundMoney(input.plannedBudget) } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      progressPct: nextProgress,
      status: nextStatus,
    };

    state.phases[index] = updated;
    writeState(state);
    return updated;
  }

  async deletePhase(phaseId: string): Promise<void> {
    const state = readState();
    state.phases = state.phases.filter((p) => p.id !== phaseId);
    state.expenses = state.expenses.map((e) => (e.phaseId === phaseId ? { ...e, phaseId: null } : e));
    writeState(state);
  }

  async listExpenses(projectId: string): Promise<Expense[]> {
    return readState()
      .expenses.filter((e) => e.projectId === projectId)
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
  }

  async createExpense(projectId: string, input: CreateExpenseInput): Promise<Expense> {
    const state = readState();
    const expenseId = createId("exp");

    let receiptUrl: string | null = null;
    let receiptName: string | null = null;
    if (input.receiptFile) {
      const optimized = await compressImageFile(input.receiptFile);
      receiptUrl = await fileToDataUrl(optimized);
      receiptName = optimized.name;
    }

    const installments = generateInstallments({
      expenseId,
      totalAmount: roundMoney(input.totalAmount),
      paymentMode: input.paymentMode,
      installmentsCount: input.installmentsCount,
      expenseDate: input.expenseDate,
      firstDueDate: input.firstDueDate,
      firstInstallmentPaid: input.firstInstallmentPaid,
      idFactory: () => createId("inst"),
    });

    const expense: Expense = {
      id: expenseId,
      projectId,
      phaseId: input.phaseId || null,
      supplierName: input.supplierName.trim(),
      description: input.description.trim(),
      category: input.category,
      totalAmount: roundMoney(input.totalAmount),
      expenseDate: input.expenseDate,
      paymentMethod: input.paymentMethod,
      status: deriveExpenseStatus(installments),
      receiptUrl,
      receiptName,
      notes: input.notes?.trim() ?? "",
      installments,
      createdAt: new Date().toISOString(),
    };

    state.expenses.unshift(expense);
    writeState(state);
    return expense;
  }

  async updateExpense(expenseId: string, input: UpdateExpenseInput): Promise<Expense> {
    const state = readState();
    const index = state.expenses.findIndex((e) => e.id === expenseId);
    if (index === -1) throw new Error("Lançamento não encontrado.");

    const current = state.expenses[index];
    let receiptUrl = current.receiptUrl;
    let receiptName = current.receiptName;

    if (input.removeReceipt) {
      receiptUrl = null;
      receiptName = null;
    }
    if (input.receiptFile) {
      const optimized = await compressImageFile(input.receiptFile);
      receiptUrl = await fileToDataUrl(optimized);
      receiptName = optimized.name;
    }

    const nextTotal =
      input.totalAmount !== undefined ? roundMoney(input.totalAmount) : current.totalAmount;
    const nextInstallments =
      nextTotal !== current.totalAmount
        ? rebalanceInstallmentsAmount(current.installments, nextTotal)
        : current.installments;

    const updated: Expense = {
      ...current,
      ...(input.phaseId !== undefined ? { phaseId: input.phaseId } : {}),
      ...(input.supplierName !== undefined ? { supplierName: input.supplierName.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.expenseDate !== undefined ? { expenseDate: input.expenseDate } : {}),
      ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
      totalAmount: nextTotal,
      installments: nextInstallments,
      status: deriveExpenseStatus(nextInstallments),
      receiptUrl,
      receiptName,
    };

    state.expenses[index] = updated;
    writeState(state);
    return updated;
  }

  async deleteExpense(expenseId: string): Promise<void> {
    const state = readState();
    state.expenses = state.expenses.filter((e) => e.id !== expenseId);
    writeState(state);
  }

  async toggleInstallmentPaid(
    expenseId: string,
    installmentId: string,
    paid: boolean
  ): Promise<Expense> {
    const state = readState();
    const index = state.expenses.findIndex((e) => e.id === expenseId);
    if (index === -1) throw new Error("Despesa não encontrada.");

    const expense = state.expenses[index];
    const updatedInstallments = expense.installments.map((inst) =>
      inst.id === installmentId
        ? {
            ...inst,
            status: paid ? ("pago" as const) : ("pendente" as const),
            paidAt: paid ? getTodayISO() : null,
          }
        : inst
    );

    const updated: Expense = {
      ...expense,
      installments: updatedInstallments,
      status: deriveExpenseStatus(updatedInstallments),
    };

    state.expenses[index] = updated;
    writeState(state);
    return updated;
  }

  async getReceiptUrl(receiptUrlOrPath: string): Promise<string | null> {
    return receiptUrlOrPath || null;
  }

  // --------------------------------------------------------------------------
  // Fornecedores e Profissionais
  // --------------------------------------------------------------------------

  async listSuppliers(projectId: string): Promise<Supplier[]> {
    return readState()
      .suppliers.filter((s) => s.projectId === projectId)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  async createSupplier(projectId: string, input: CreateSupplierInput): Promise<Supplier> {
    const state = readState();
    const supplier: Supplier = {
      id: createId("sup"),
      projectId,
      name: input.name.trim(),
      category: input.category,
      phone: input.phone?.trim() ?? "",
      pixKey: input.pixKey?.trim() ?? "",
      notes: input.notes?.trim() ?? "",
      createdAt: new Date().toISOString(),
    };
    state.suppliers.push(supplier);
    writeState(state);
    return supplier;
  }

  async updateSupplier(supplierId: string, input: UpdateSupplierInput): Promise<Supplier> {
    const state = readState();
    const index = state.suppliers.findIndex((s) => s.id === supplierId);
    if (index === -1) throw new Error("Fornecedor não encontrado.");

    const updated: Supplier = {
      ...state.suppliers[index],
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.phone !== undefined ? { phone: input.phone.trim() } : {}),
      ...(input.pixKey !== undefined ? { pixKey: input.pixKey.trim() } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
    };

    state.suppliers[index] = updated;
    writeState(state);
    return updated;
  }

  async deleteSupplier(supplierId: string): Promise<void> {
    const state = readState();
    state.suppliers = state.suppliers.filter((s) => s.id !== supplierId);
    writeState(state);
  }

  // --------------------------------------------------------------------------
  // Materiais e Cotações
  // --------------------------------------------------------------------------

  async listMaterials(projectId: string): Promise<MaterialItem[]> {
    return readState()
      .materials.filter((m) => m.projectId === projectId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createMaterial(projectId: string, input: CreateMaterialInput): Promise<MaterialItem> {
    const state = readState();
    const material: MaterialItem = {
      id: createId("mat"),
      projectId,
      phaseId: input.phaseId || null,
      name: input.name.trim(),
      quantity: Number(input.quantity),
      unit: input.unit.trim() || "un",
      estimatedUnitPrice: roundMoney(input.estimatedUnitPrice),
      status: input.status ?? "a_comprar",
      notes: input.notes?.trim() ?? "",
      linkedExpenseId: null,
      quotes: [],
      createdAt: new Date().toISOString(),
    };

    state.materials.unshift(material);
    writeState(state);
    return material;
  }

  async updateMaterial(materialId: string, input: UpdateMaterialInput): Promise<MaterialItem> {
    const state = readState();
    const index = state.materials.findIndex((m) => m.id === materialId);
    if (index === -1) throw new Error("Material não encontrado.");

    const current = state.materials[index];
    const updated: MaterialItem = {
      ...current,
      ...(input.phaseId !== undefined ? { phaseId: input.phaseId } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.quantity !== undefined ? { quantity: Number(input.quantity) } : {}),
      ...(input.unit !== undefined ? { unit: input.unit.trim() || "un" } : {}),
      ...(input.estimatedUnitPrice !== undefined
        ? { estimatedUnitPrice: roundMoney(input.estimatedUnitPrice) }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
      ...(input.linkedExpenseId !== undefined ? { linkedExpenseId: input.linkedExpenseId } : {}),
    };

    state.materials[index] = updated;
    writeState(state);
    return updated;
  }

  async deleteMaterial(materialId: string): Promise<void> {
    const state = readState();
    state.materials = state.materials.filter((m) => m.id !== materialId);
    writeState(state);
  }

  async addMaterialQuote(
    materialId: string,
    input: CreateMaterialQuoteInput
  ): Promise<MaterialItem> {
    const state = readState();
    const index = state.materials.findIndex((m) => m.id === materialId);
    if (index === -1) throw new Error("Material não encontrado.");

    const material = state.materials[index];
    const shouldSelect = input.isSelected ?? material.quotes.length === 0;

    const newQuote: MaterialQuote = {
      id: createId("quote"),
      materialId,
      supplierId: input.supplierId ?? null,
      supplierName: input.supplierName.trim(),
      unitPrice: roundMoney(input.unitPrice),
      deliveryFee: roundMoney(input.deliveryFee ?? 0),
      notes: input.notes?.trim() ?? "",
      isSelected: shouldSelect,
      createdAt: new Date().toISOString(),
    };

    const nextQuotes = shouldSelect
      ? [...material.quotes.map((q) => ({ ...q, isSelected: false })), newQuote]
      : [...material.quotes, newQuote];

    const updated: MaterialItem = {
      ...material,
      status: material.status === "a_comprar" ? "cotado" : material.status,
      quotes: nextQuotes,
    };

    state.materials[index] = updated;
    writeState(state);
    return updated;
  }

  async selectMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem> {
    const state = readState();
    const index = state.materials.findIndex((m) => m.id === materialId);
    if (index === -1) throw new Error("Material não encontrado.");

    const material = state.materials[index];
    const updated: MaterialItem = {
      ...material,
      quotes: material.quotes.map((q) => ({ ...q, isSelected: q.id === quoteId })),
    };

    state.materials[index] = updated;
    writeState(state);
    return updated;
  }

  async deleteMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem> {
    const state = readState();
    const index = state.materials.findIndex((m) => m.id === materialId);
    if (index === -1) throw new Error("Material não encontrado.");

    const material = state.materials[index];
    const updated: MaterialItem = {
      ...material,
      quotes: material.quotes.filter((q) => q.id !== quoteId),
    };

    state.materials[index] = updated;
    writeState(state);
    return updated;
  }

  // --------------------------------------------------------------------------
  // Diário de Obra e Fotos
  // --------------------------------------------------------------------------

  async listDailyLogs(projectId: string): Promise<DailyLog[]> {
    return readState()
      .dailyLogs.filter((l) => l.projectId === projectId)
      .sort((a, b) => b.logDate.localeCompare(a.logDate));
  }

  async createDailyLog(projectId: string, input: CreateDailyLogInput): Promise<DailyLog> {
    const state = readState();
    const photos: DiaryPhoto[] = [];

    if (input.photoFiles && input.photoFiles.length > 0) {
      for (const file of input.photoFiles) {
        const optimized = await compressImageFile(file);
        const dataUrl = await fileToDataUrl(optimized);
        photos.push({
          id: createId("photo"),
          url: dataUrl,
          caption: optimized.name.replace(/\.[^.]+$/, ""),
        });
      }
    }

    const log: DailyLog = {
      id: createId("log"),
      projectId,
      phaseId: input.phaseId || null,
      logDate: input.logDate,
      weather: input.weather,
      workersCount: Math.max(0, Math.floor(input.workersCount || 0)),
      title: input.title.trim(),
      summary: input.summary.trim(),
      pendingIssues: input.pendingIssues
        .map((text) => text.trim())
        .filter(Boolean)
        .map((text) => ({ id: createId("iss"), text, resolved: false })),
      photos,
      createdAt: new Date().toISOString(),
    };

    state.dailyLogs.unshift(log);
    writeState(state);
    return log;
  }

  async toggleDailyLogIssue(
    logId: string,
    issueId: string,
    resolved: boolean
  ): Promise<DailyLog> {
    const state = readState();
    const index = state.dailyLogs.findIndex((l) => l.id === logId);
    if (index === -1) throw new Error("Registro do diário não encontrado.");

    const current = state.dailyLogs[index];
    const updated: DailyLog = {
      ...current,
      pendingIssues: current.pendingIssues.map((iss) =>
        iss.id === issueId ? { ...iss, resolved } : iss
      ),
    };

    state.dailyLogs[index] = updated;
    writeState(state);
    return updated;
  }

  async deleteDailyLog(logId: string): Promise<void> {
    const state = readState();
    state.dailyLogs = state.dailyLogs.filter((l) => l.id !== logId);
    writeState(state);
  }

  async getPhotoUrl(urlOrPath: string): Promise<string | null> {
    return urlOrPath || null;
  }

  // --------------------------------------------------------------------------
  // Compartilhamento e Membros
  // --------------------------------------------------------------------------

  async listProjectMembers(projectId: string): Promise<ProjectMember[]> {
    const state = readState();
    const members = state.members.filter((m) => m.projectId === projectId);
    if (members.length === 0) {
      return [
        {
          id: createId("mem"),
          projectId,
          email: "visitante@demo.obratrack",
          displayName: "Você (Proprietário)",
          role: "owner",
          status: "ativo",
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return members;
  }

  async inviteProjectMember(
    projectId: string,
    input: InviteMemberInput
  ): Promise<ProjectMember> {
    const state = readState();
    const normalizedEmail = input.email.trim().toLowerCase();
    const alreadyExists = state.members.some(
      (m) => m.projectId === projectId && m.email.toLowerCase() === normalizedEmail
    );
    if (alreadyExists) {
      throw new Error("Este e-mail já foi adicionado ou convidado para esta obra.");
    }

    const member: ProjectMember = {
      id: createId("mem"),
      projectId,
      email: normalizedEmail,
      displayName: normalizedEmail.split("@")[0] ?? normalizedEmail,
      role: input.role,
      status: "pendente",
      createdAt: new Date().toISOString(),
    };

    state.members.push(member);
    writeState(state);
    return member;
  }

  async updateProjectMemberRole(
    memberId: string,
    role: Exclude<MemberRole, "owner">
  ): Promise<void> {
    const state = readState();
    state.members = state.members.map((m) => (m.id === memberId ? { ...m, role } : m));
    writeState(state);
  }

  async removeProjectMember(memberId: string): Promise<void> {
    const state = readState();
    state.members = state.members.filter((m) => m.id !== memberId || m.role === "owner");
    writeState(state);
  }
}
