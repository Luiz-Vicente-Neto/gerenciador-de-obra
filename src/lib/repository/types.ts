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

export interface ObraRepository {
  readonly mode: "supabase" | "demo";
  listProjects(): Promise<Project[]>;
  createProject(input: CreateProjectInput): Promise<Project>;
  updateProject(projectId: string, input: UpdateProjectInput): Promise<Project>;
  listPhases(projectId: string): Promise<Phase[]>;
  createPhase(projectId: string, input: CreatePhaseInput): Promise<Phase>;
  updatePhase(phaseId: string, input: UpdatePhaseInput): Promise<Phase>;
  deletePhase(phaseId: string): Promise<void>;
  listExpenses(projectId: string): Promise<Expense[]>;
  createExpense(projectId: string, input: CreateExpenseInput): Promise<Expense>;
  deleteExpense(expenseId: string): Promise<void>;
  toggleInstallmentPaid(expenseId: string, installmentId: string, paid: boolean): Promise<Expense>;
  getReceiptUrl(receiptUrlOrPath: string): Promise<string | null>;
}
