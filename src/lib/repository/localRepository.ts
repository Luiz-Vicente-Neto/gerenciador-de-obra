import { getTodayISO } from "@/lib/utils";
import { DEFAULT_RESIDENTIAL_PHASES } from "@/lib/domain/templates";
import { deriveExpenseStatus, generateInstallments, roundMoney } from "@/lib/domain/finance";
import { createDemoSeedState, type DemoStoreState } from "@/lib/repository/demoSeed";
import type { ObraRepository } from "@/lib/repository/types";
import type {
  CreateExpenseInput,
  CreatePhaseInput,
  CreateProjectInput,
  Expense,
  Phase,
  Project,
  UpdatePhaseInput,
  UpdateProjectInput,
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
    return JSON.parse(raw) as DemoStoreState;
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
      receiptUrl = await fileToDataUrl(input.receiptFile);
      receiptName = input.receiptFile.name;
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
}
