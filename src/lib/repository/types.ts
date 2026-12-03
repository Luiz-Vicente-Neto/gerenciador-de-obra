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
  updateExpense(expenseId: string, input: UpdateExpenseInput): Promise<Expense>;
  deleteExpense(expenseId: string): Promise<void>;
  toggleInstallmentPaid(expenseId: string, installmentId: string, paid: boolean): Promise<Expense>;
  getReceiptUrl(receiptUrlOrPath: string): Promise<string | null>;

  // Fornecedores e Profissionais
  listSuppliers(projectId: string): Promise<Supplier[]>;
  createSupplier(projectId: string, input: CreateSupplierInput): Promise<Supplier>;
  updateSupplier(supplierId: string, input: UpdateSupplierInput): Promise<Supplier>;
  deleteSupplier(supplierId: string): Promise<void>;

  // Materiais e Cotações
  listMaterials(projectId: string): Promise<MaterialItem[]>;
  createMaterial(projectId: string, input: CreateMaterialInput): Promise<MaterialItem>;
  updateMaterial(materialId: string, input: UpdateMaterialInput): Promise<MaterialItem>;
  deleteMaterial(materialId: string): Promise<void>;
  addMaterialQuote(materialId: string, input: CreateMaterialQuoteInput): Promise<MaterialItem>;
  selectMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem>;
  deleteMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem>;

  // Diário de Obra e Fotos
  listDailyLogs(projectId: string): Promise<DailyLog[]>;
  createDailyLog(projectId: string, input: CreateDailyLogInput): Promise<DailyLog>;
  toggleDailyLogIssue(logId: string, issueId: string, resolved: boolean): Promise<DailyLog>;
  deleteDailyLog(logId: string): Promise<void>;
  getPhotoUrl(urlOrPath: string): Promise<string | null>;

  // Compartilhamento e Membros
  listProjectMembers(projectId: string): Promise<ProjectMember[]>;
  inviteProjectMember(projectId: string, input: InviteMemberInput): Promise<ProjectMember>;
  updateProjectMemberRole(
    memberId: string,
    role: Exclude<MemberRole, "owner">,
    status: "ativo" | "pendente"
  ): Promise<void>;
  removeProjectMember(memberId: string, status: "ativo" | "pendente"): Promise<void>;
}
