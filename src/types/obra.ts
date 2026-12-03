export type ExpenseCategory =
  | "material"
  | "mao_de_obra"
  | "taxas_projeto"
  | "equipamento"
  | "outros";

export type PaymentMethod =
  | "pix"
  | "cartao"
  | "boleto"
  | "dinheiro"
  | "transferencia";

export type ExpenseStatus = "pago" | "pendente" | "parcial";
export type InstallmentStatus = "pago" | "pendente";
export type PhaseStatus = "nao_iniciada" | "em_andamento" | "concluida";
export type SupplierCategory = "material" | "mao_de_obra" | "servico";
export type MaterialStatus = "a_comprar" | "cotado" | "comprado" | "entregue";
export type WeatherCondition = "sol" | "parcial" | "nublado" | "chuva";
export type MemberRole = "owner" | "editor" | "viewer";

export interface DiaryChecklistItem {
  id: string;
  text: string;
  resolved: boolean;
}

export interface DiaryPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface DailyLog {
  id: string;
  projectId: string;
  phaseId: string | null;
  logDate: string;
  weather: WeatherCondition;
  workersCount: number;
  title: string;
  summary: string;
  pendingIssues: DiaryChecklistItem[];
  photos: DiaryPhoto[];
  createdAt: string;
}

export interface CreateDailyLogInput {
  phaseId: string | null;
  logDate: string;
  weather: WeatherCondition;
  workersCount: number;
  title: string;
  summary: string;
  pendingIssues: string[];
  photoFiles?: File[];
}

export interface DiarySummary {
  totalLogs: number;
  totalPhotos: number;
  openIssuesCount: number;
  resolvedIssuesCount: number;
}

export interface GalleryPhotoItem {
  photoId: string;
  logId: string;
  logDate: string;
  logTitle: string;
  phaseName: string;
  url: string;
  caption: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  email: string;
  displayName: string;
  role: MemberRole;
  status: "ativo" | "pendente";
  createdAt: string;
}

export interface InviteMemberInput {
  email: string;
  role: "editor" | "viewer";
}

export interface Supplier {
  id: string;
  projectId: string;
  name: string;
  category: SupplierCategory;
  phone: string;
  pixKey: string;
  notes: string;
  createdAt: string;
}

export interface CreateSupplierInput {
  name: string;
  category: SupplierCategory;
  phone?: string;
  pixKey?: string;
  notes?: string;
}

export interface UpdateSupplierInput {
  name?: string;
  category?: SupplierCategory;
  phone?: string;
  pixKey?: string;
  notes?: string;
}

export interface MaterialQuote {
  id: string;
  materialId: string;
  supplierId: string | null;
  supplierName: string;
  unitPrice: number;
  deliveryFee: number;
  notes: string;
  isSelected: boolean;
  createdAt: string;
}

export interface MaterialItem {
  id: string;
  projectId: string;
  phaseId: string | null;
  name: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice: number;
  status: MaterialStatus;
  notes: string;
  linkedExpenseId: string | null;
  quotes: MaterialQuote[];
  createdAt: string;
}

export interface CreateMaterialInput {
  phaseId: string | null;
  name: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice: number;
  status?: MaterialStatus;
  notes?: string;
}

export interface UpdateMaterialInput {
  phaseId?: string | null;
  name?: string;
  quantity?: number;
  unit?: string;
  estimatedUnitPrice?: number;
  status?: MaterialStatus;
  notes?: string;
  linkedExpenseId?: string | null;
}

export interface CreateMaterialQuoteInput {
  supplierId?: string | null;
  supplierName: string;
  unitPrice: number;
  deliveryFee?: number;
  notes?: string;
  isSelected?: boolean;
}

export interface MaterialsSummary {
  totalItems: number;
  toBuyCount: number;
  quotedCount: number;
  purchasedCount: number;
  deliveredCount: number;
  totalEstimatedOrQuoted: number;
  pendingPurchaseTotal: number;
  totalSavingsFromQuotes: number;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  address: string;
  totalBudget: number;
  startDate: string;
  targetEndDate: string;
  createdAt: string;
}

export interface Phase {
  id: string;
  projectId: string;
  name: string;
  description: string;
  sortOrder: number;
  plannedBudget: number;
  progressPct: number;
  status: PhaseStatus;
}

export interface ExpenseInstallment {
  id: string;
  expenseId: string;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: InstallmentStatus;
}

export interface Expense {
  id: string;
  projectId: string;
  phaseId: string | null;
  supplierName: string;
  description: string;
  category: ExpenseCategory;
  totalAmount: number;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  status: ExpenseStatus;
  receiptUrl: string | null;
  receiptName: string | null;
  notes: string;
  installments: ExpenseInstallment[];
  createdAt: string;
}

export interface CreateProjectInput {
  name: string;
  address: string;
  totalBudget: number;
  startDate: string;
  targetEndDate: string;
  useDefaultPhases: boolean;
}

export interface UpdateProjectInput {
  name?: string;
  address?: string;
  totalBudget?: number;
  startDate?: string;
  targetEndDate?: string;
}

export interface CreatePhaseInput {
  name: string;
  description?: string;
  plannedBudget: number;
  progressPct?: number;
  status?: PhaseStatus;
}

export interface UpdatePhaseInput {
  name?: string;
  description?: string;
  plannedBudget?: number;
  progressPct?: number;
  status?: PhaseStatus;
  sortOrder?: number;
}

export interface CreateExpenseInput {
  phaseId: string | null;
  supplierName: string;
  description: string;
  category: ExpenseCategory;
  totalAmount: number;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  paymentMode: "pago" | "pendente" | "parcelado";
  installmentsCount?: number;
  firstDueDate?: string;
  firstInstallmentPaid?: boolean;
  receiptFile?: File | null;
  notes?: string;
}

export interface UpdateExpenseInput {
  phaseId?: string | null;
  supplierName?: string;
  description?: string;
  category?: ExpenseCategory;
  totalAmount?: number;
  expenseDate?: string;
  paymentMethod?: PaymentMethod;
  receiptFile?: File | null;
  removeReceipt?: boolean;
  notes?: string;
}

export interface MonthlyCashflowPoint {
  monthKey: string; // YYYY-MM
  label: string; // ex.: dez/2026
  paidAmount: number;
  pendingAmount: number;
  totalAmount: number;
  installmentsCount: number;
  isCurrentMonth: boolean;
}

export interface PhaseFinancialSummary {
  phaseId: string;
  phaseName: string;
  plannedBudget: number;
  spentAmount: number;
  paidAmount: number;
  pendingAmount: number;
  progressPct: number;
  status: PhaseStatus;
  variance: number;
  isOverBudget: boolean;
}

export interface CategoryFinancialSummary {
  category: ExpenseCategory;
  label: string;
  amount: number;
  percentage: number;
}

export interface UpcomingInstallmentItem {
  installmentId: string;
  expenseId: string;
  expenseDescription: string;
  phaseName: string;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  isOverdue: boolean;
  daysUntilDue: number;
}

export interface FinancialSummary {
  totalBudget: number;
  totalCommitted: number;
  totalPaid: number;
  totalPending: number;
  remainingBudget: number;
  budgetUsagePct: number;
  physicalProgressPct: number;
  phaseBreakdown: PhaseFinancialSummary[];
  categoryBreakdown: CategoryFinancialSummary[];
  upcomingInstallments: UpcomingInstallmentItem[];
  monthlyCashflow: MonthlyCashflowPoint[];
}
