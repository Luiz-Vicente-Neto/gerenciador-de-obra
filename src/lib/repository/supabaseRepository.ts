import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getTodayISO } from "@/lib/utils";
import { DEFAULT_RESIDENTIAL_PHASES } from "@/lib/domain/templates";
import {
  deriveExpenseStatus,
  generateInstallments,
  rebalanceInstallmentsAmount,
  roundMoney,
} from "@/lib/domain/finance";
import { compressImageFile } from "@/lib/media/compressImage";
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
  DiaryChecklistItem,
  DiaryPhoto,
  Expense,
  ExpenseInstallment,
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
  WeatherCondition,
} from "@/types/obra";

interface DbProject {
  id: string;
  owner_id: string;
  name: string;
  address: string | null;
  total_budget: number | string;
  start_date: string | null;
  target_end_date: string | null;
  created_at: string;
}

interface DbPhase {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  planned_budget: number | string;
  progress_pct: number;
  status: Phase["status"];
}

interface DbInstallment {
  id: string;
  expense_id: string;
  installment_number: number;
  total_installments: number;
  amount: number | string;
  due_date: string;
  paid_at: string | null;
  status: ExpenseInstallment["status"];
}

interface DbExpense {
  id: string;
  project_id: string;
  phase_id: string | null;
  description: string;
  category: Expense["category"];
  total_amount: number | string;
  expense_date: string;
  payment_method: Expense["paymentMethod"];
  status: Expense["status"];
  receipt_url: string | null;
  notes: string | null;
  created_at: string;
  suppliers?: { name: string } | { name: string }[] | null;
  expense_installments?: DbInstallment[] | null;
}

function mapProject(row: DbProject): Project {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    address: row.address ?? "",
    totalBudget: Number(row.total_budget ?? 0),
    startDate: row.start_date ?? getTodayISO(),
    targetEndDate: row.target_end_date ?? "",
    createdAt: row.created_at,
  };
}

function mapPhase(row: DbPhase): Phase {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    description: row.description ?? "",
    sortOrder: row.sort_order,
    plannedBudget: Number(row.planned_budget ?? 0),
    progressPct: row.progress_pct,
    status: row.status,
  };
}

function mapInstallment(row: DbInstallment): ExpenseInstallment {
  return {
    id: row.id,
    expenseId: row.expense_id,
    installmentNumber: row.installment_number,
    totalInstallments: row.total_installments,
    amount: Number(row.amount ?? 0),
    dueDate: row.due_date,
    paidAt: row.paid_at,
    status: row.status,
  };
}

interface DbSupplier {
  id: string;
  project_id: string;
  name: string;
  category: Supplier["category"];
  phone: string | null;
  pix_key: string | null;
  notes: string | null;
  created_at: string;
}

interface DbMaterialQuote {
  id: string;
  material_id: string;
  supplier_id: string | null;
  supplier_name: string;
  unit_price: number | string;
  delivery_fee: number | string;
  notes: string | null;
  is_selected: boolean;
  created_at: string;
}

interface DbMaterial {
  id: string;
  project_id: string;
  phase_id: string | null;
  name: string;
  quantity: number | string;
  unit: string;
  estimated_unit_price: number | string;
  status: MaterialItem["status"];
  notes: string | null;
  linked_expense_id: string | null;
  created_at: string;
  material_quotes?: DbMaterialQuote[] | null;
}

function mapSupplier(row: DbSupplier): Supplier {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    category: row.category,
    phone: row.phone ?? "",
    pixKey: row.pix_key ?? "",
    notes: row.notes ?? "",
    createdAt: row.created_at,
  };
}

function mapMaterialQuote(row: DbMaterialQuote): MaterialQuote {
  return {
    id: row.id,
    materialId: row.material_id,
    supplierId: row.supplier_id,
    supplierName: row.supplier_name,
    unitPrice: Number(row.unit_price ?? 0),
    deliveryFee: Number(row.delivery_fee ?? 0),
    notes: row.notes ?? "",
    isSelected: Boolean(row.is_selected),
    createdAt: row.created_at,
  };
}

interface DbDailyLog {
  id: string;
  project_id: string;
  phase_id: string | null;
  log_date: string;
  weather: string | null;
  workers_count: number | null;
  title: string | null;
  summary: string;
  pending_issues: DiaryChecklistItem[] | null;
  photo_urls: Array<string | DiaryPhoto> | null;
  created_at: string;
}

interface DbProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
}

interface DbProjectInvite {
  id: string;
  project_id: string;
  email: string;
  role: Exclude<MemberRole, "owner">;
  status: "pendente" | "aceito";
  created_at: string;
}

function mapDailyLog(row: DbDailyLog): DailyLog {
  const weatherCandidates: WeatherCondition[] = ["sol", "parcial", "nublado", "chuva"];
  const weather = weatherCandidates.includes(row.weather as WeatherCondition)
    ? (row.weather as WeatherCondition)
    : "sol";

  const rawPhotos = Array.isArray(row.photo_urls) ? row.photo_urls : [];
  const photos: DiaryPhoto[] = rawPhotos.map((entry, idx) => {
    if (typeof entry === "string") {
      return { id: `${row.id}-photo-${idx}`, url: entry, caption: `Foto ${idx + 1}` };
    }
    return {
      id: entry.id || `${row.id}-photo-${idx}`,
      url: entry.url,
      caption: entry.caption || `Foto ${idx + 1}`,
    };
  });

  const pendingIssues = Array.isArray(row.pending_issues) ? row.pending_issues : [];

  return {
    id: row.id,
    projectId: row.project_id,
    phaseId: row.phase_id,
    logDate: row.log_date,
    weather,
    workersCount: Number(row.workers_count ?? 0),
    title: row.title || "Registro do dia",
    summary: row.summary,
    pendingIssues,
    photos,
    createdAt: row.created_at,
  };
}

function mapMaterial(row: DbMaterial): MaterialItem {
  return {
    id: row.id,
    projectId: row.project_id,
    phaseId: row.phase_id,
    name: row.name,
    quantity: Number(row.quantity ?? 1),
    unit: row.unit,
    estimatedUnitPrice: Number(row.estimated_unit_price ?? 0),
    status: row.status,
    notes: row.notes ?? "",
    linkedExpenseId: row.linked_expense_id ?? null,
    quotes: (row.material_quotes ?? [])
      .map(mapMaterialQuote)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    createdAt: row.created_at,
  };
}

function mapExpense(row: DbExpense): Expense {
  const supplierRel = Array.isArray(row.suppliers) ? row.suppliers[0] : row.suppliers;
  const installments = (row.expense_installments ?? [])
    .map(mapInstallment)
    .sort((a, b) => a.installmentNumber - b.installmentNumber);

  const fileName = row.receipt_url ? row.receipt_url.split("/").pop() ?? "comprovante" : null;

  return {
    id: row.id,
    projectId: row.project_id,
    phaseId: row.phase_id,
    supplierName: supplierRel?.name ?? "",
    description: row.description,
    category: row.category,
    totalAmount: Number(row.total_amount ?? 0),
    expenseDate: row.expense_date,
    paymentMethod: row.payment_method,
    status: row.status,
    receiptUrl: row.receipt_url,
    receiptName: fileName,
    notes: row.notes ?? "",
    installments,
    createdAt: row.created_at,
  };
}

export class SupabaseObraRepository implements ObraRepository {
  readonly mode = "supabase" as const;

  async listProjects(): Promise<Project[]> {
    const supabase = getSupabaseBrowserClient();
    // Aceita automaticamente convites pendentes destinados ao e-mail autenticado (se a migração 0003 estiver aplicada)
    await supabase.rpc("accept_my_project_invites").then(
      () => {},
      () => {}
    );

    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw new Error(`Erro ao carregar obras: ${error.message}`);
    return (data as DbProject[]).map(mapProject);
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw new Error("Sessão expirada. Faça login novamente.");

    const { data, error } = await supabase
      .from("projects")
      .insert({
        owner_id: user.id,
        name: input.name.trim(),
        address: input.address.trim() || null,
        total_budget: roundMoney(input.totalBudget),
        start_date: input.startDate || null,
        target_end_date: input.targetEndDate || null,
      })
      .select()
      .single();

    if (error) throw new Error(`Erro ao criar obra: ${error.message}`);
    const project = mapProject(data as DbProject);

    if (input.useDefaultPhases) {
      const phasesPayload = DEFAULT_RESIDENTIAL_PHASES.map((tpl, index) => ({
        project_id: project.id,
        name: tpl.name,
        description: tpl.description,
        sort_order: index + 1,
        planned_budget: roundMoney(project.totalBudget * tpl.budgetShare),
        progress_pct: 0,
        status: "nao_iniciada",
      }));

      const { error: phaseError } = await supabase.from("phases").insert(phasesPayload);
      if (phaseError) {
        throw new Error(`Obra criada, mas falhou ao gerar fases padrão: ${phaseError.message}`);
      }
    }

    return project;
  }

  async updateProject(projectId: string, input: UpdateProjectInput): Promise<Project> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.address !== undefined) payload.address = input.address.trim() || null;
    if (input.totalBudget !== undefined) payload.total_budget = roundMoney(input.totalBudget);
    if (input.startDate !== undefined) payload.start_date = input.startDate || null;
    if (input.targetEndDate !== undefined) payload.target_end_date = input.targetEndDate || null;

    const { data, error } = await supabase
      .from("projects")
      .update(payload)
      .eq("id", projectId)
      .select()
      .single();

    if (error) throw new Error(`Erro ao atualizar obra: ${error.message}`);
    return mapProject(data as DbProject);
  }

  async listPhases(projectId: string): Promise<Phase[]> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("phases")
      .select("*")
      .eq("project_id", projectId)
      .order("sort_order", { ascending: true });

    if (error) throw new Error(`Erro ao carregar fases: ${error.message}`);
    return (data as DbPhase[]).map(mapPhase);
  }

  async createPhase(projectId: string, input: CreatePhaseInput): Promise<Phase> {
    const supabase = getSupabaseBrowserClient();
    const { data: existing } = await supabase
      .from("phases")
      .select("sort_order")
      .eq("project_id", projectId)
      .order("sort_order", { ascending: false })
      .limit(1);

    const nextOrder = existing && existing.length > 0 ? Number(existing[0].sort_order) + 1 : 1;
    const progressPct = Math.max(0, Math.min(100, Math.round(input.progressPct ?? 0)));
    const status =
      input.status ??
      (progressPct >= 100 ? "concluida" : progressPct > 0 ? "em_andamento" : "nao_iniciada");

    const { data, error } = await supabase
      .from("phases")
      .insert({
        project_id: projectId,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        sort_order: nextOrder,
        planned_budget: roundMoney(input.plannedBudget),
        progress_pct: progressPct,
        status,
      })
      .select()
      .single();

    if (error) throw new Error(`Erro ao criar fase: ${error.message}`);
    return mapPhase(data as DbPhase);
  }

  async updatePhase(phaseId: string, input: UpdatePhaseInput): Promise<Phase> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.description !== undefined) payload.description = input.description.trim() || null;
    if (input.plannedBudget !== undefined) payload.planned_budget = roundMoney(input.plannedBudget);
    if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;

    if (input.progressPct !== undefined) {
      const clamped = Math.max(0, Math.min(100, Math.round(input.progressPct)));
      payload.progress_pct = clamped;
      if (input.status === undefined) {
        payload.status =
          clamped >= 100 ? "concluida" : clamped > 0 ? "em_andamento" : "nao_iniciada";
      }
    }

    if (input.status !== undefined) payload.status = input.status;

    const { data, error } = await supabase
      .from("phases")
      .update(payload)
      .eq("id", phaseId)
      .select()
      .single();

    if (error) throw new Error(`Erro ao atualizar fase: ${error.message}`);
    return mapPhase(data as DbPhase);
  }

  async deletePhase(phaseId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("phases").delete().eq("id", phaseId);
    if (error) throw new Error(`Erro ao excluir fase: ${error.message}`);
  }

  async listExpenses(projectId: string): Promise<Expense[]> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("expenses")
      .select("*, suppliers(name), expense_installments(*)")
      .eq("project_id", projectId)
      .order("expense_date", { ascending: false });

    if (error) throw new Error(`Erro ao carregar despesas: ${error.message}`);
    return (data as DbExpense[]).map(mapExpense);
  }

  async createExpense(projectId: string, input: CreateExpenseInput): Promise<Expense> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let supplierId: string | null = null;
    const trimmedSupplier = input.supplierName.trim();
    if (trimmedSupplier.length >= 2) {
      const { data: existingSupplier } = await supabase
        .from("suppliers")
        .select("id")
        .eq("project_id", projectId)
        .ilike("name", trimmedSupplier)
        .limit(1)
        .maybeSingle();

      if (existingSupplier) {
        supplierId = existingSupplier.id;
      } else {
        const { data: createdSupplier } = await supabase
          .from("suppliers")
          .insert({
            project_id: projectId,
            name: trimmedSupplier,
            category: input.category === "mao_de_obra" ? "mao_de_obra" : "material",
          })
          .select("id")
          .single();
        supplierId = createdSupplier?.id ?? null;
      }
    }

    let receiptPath: string | null = null;
    if (input.receiptFile) {
      const optimized = await compressImageFile(input.receiptFile);
      const sanitizedName = optimized.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${projectId}/${Date.now()}-${sanitizedName}`;
      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(storagePath, optimized, { upsert: false });

      if (uploadError) {
        throw new Error(`Erro ao enviar comprovante: ${uploadError.message}`);
      }
      receiptPath = storagePath;
    }

    const previewInstallments = generateInstallments({
      expenseId: "temp",
      totalAmount: roundMoney(input.totalAmount),
      paymentMode: input.paymentMode,
      installmentsCount: input.installmentsCount,
      expenseDate: input.expenseDate,
      firstDueDate: input.firstDueDate,
      firstInstallmentPaid: input.firstInstallmentPaid,
    });

    const initialStatus = deriveExpenseStatus(previewInstallments);

    const { data: insertedExpense, error: expError } = await supabase
      .from("expenses")
      .insert({
        project_id: projectId,
        phase_id: input.phaseId || null,
        supplier_id: supplierId,
        description: input.description.trim(),
        category: input.category,
        total_amount: roundMoney(input.totalAmount),
        expense_date: input.expenseDate,
        payment_method: input.paymentMethod,
        status: initialStatus,
        receipt_url: receiptPath,
        notes: input.notes?.trim() || null,
        created_by: user?.id ?? null,
      })
      .select()
      .single();

    if (expError) throw new Error(`Erro ao salvar despesa: ${expError.message}`);

    const installmentsPayload = previewInstallments.map((inst) => ({
      expense_id: insertedExpense.id,
      installment_number: inst.installmentNumber,
      total_installments: inst.totalInstallments,
      amount: inst.amount,
      due_date: inst.dueDate,
      paid_at: inst.paidAt,
      status: inst.status,
    }));

    const { error: instError } = await supabase
      .from("expense_installments")
      .insert(installmentsPayload);

    if (instError) throw new Error(`Erro ao criar parcelas: ${instError.message}`);

    const { data: fullExpense, error: fetchError } = await supabase
      .from("expenses")
      .select("*, suppliers(name), expense_installments(*)")
      .eq("id", insertedExpense.id)
      .single();

    if (fetchError) throw new Error(`Erro ao recarregar despesa: ${fetchError.message}`);
    return mapExpense(fullExpense as DbExpense);
  }

  async updateExpense(expenseId: string, input: UpdateExpenseInput): Promise<Expense> {
    const supabase = getSupabaseBrowserClient();
    const { data: currentRaw, error: currentError } = await supabase
      .from("expenses")
      .select("*, suppliers(name), expense_installments(*)")
      .eq("id", expenseId)
      .single();

    if (currentError) throw new Error(`Lançamento não encontrado: ${currentError.message}`);
    const current = mapExpense(currentRaw as DbExpense);

    const payload: Record<string, unknown> = {};
    if (input.phaseId !== undefined) payload.phase_id = input.phaseId;
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.category !== undefined) payload.category = input.category;
    if (input.expenseDate !== undefined) payload.expense_date = input.expenseDate;
    if (input.paymentMethod !== undefined) payload.payment_method = input.paymentMethod;
    if (input.notes !== undefined) payload.notes = input.notes.trim() || null;

    if (input.supplierName !== undefined) {
      const trimmedSupplier = input.supplierName.trim();
      if (trimmedSupplier.length >= 2) {
        const { data: existingSupplier } = await supabase
          .from("suppliers")
          .select("id")
          .eq("project_id", current.projectId)
          .ilike("name", trimmedSupplier)
          .limit(1)
          .maybeSingle();

        if (existingSupplier) {
          payload.supplier_id = existingSupplier.id;
        } else {
          const { data: createdSupplier } = await supabase
            .from("suppliers")
            .insert({
              project_id: current.projectId,
              name: trimmedSupplier,
              category:
                (input.category ?? current.category) === "mao_de_obra"
                  ? "mao_de_obra"
                  : "material",
            })
            .select("id")
            .single();
          payload.supplier_id = createdSupplier?.id ?? null;
        }
      } else {
        payload.supplier_id = null;
      }
    }

    if (input.removeReceipt) {
      payload.receipt_url = null;
    }

    if (input.receiptFile) {
      const optimized = await compressImageFile(input.receiptFile);
      const sanitizedName = optimized.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${current.projectId}/${Date.now()}-${sanitizedName}`;
      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(storagePath, optimized, { upsert: false });

      if (uploadError) {
        throw new Error(`Erro ao enviar comprovante: ${uploadError.message}`);
      }
      payload.receipt_url = storagePath;
    }

    if (input.totalAmount !== undefined) {
      const nextTotal = roundMoney(input.totalAmount);
      payload.total_amount = nextTotal;
      if (nextTotal !== current.totalAmount && current.installments.length > 0) {
        const rebalanced = rebalanceInstallmentsAmount(current.installments, nextTotal);
        for (const inst of rebalanced) {
          await supabase
            .from("expense_installments")
            .update({ amount: inst.amount })
            .eq("id", inst.id);
        }
      }
    }

    const { error: updateError } = await supabase
      .from("expenses")
      .update(payload)
      .eq("id", expenseId);

    if (updateError) throw new Error(`Erro ao atualizar lançamento: ${updateError.message}`);

    const { data: refreshed, error: refreshError } = await supabase
      .from("expenses")
      .select("*, suppliers(name), expense_installments(*)")
      .eq("id", expenseId)
      .single();

    if (refreshError) throw new Error(`Erro ao recarregar lançamento: ${refreshError.message}`);
    return mapExpense(refreshed as DbExpense);
  }

  async deleteExpense(expenseId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
    if (error) throw new Error(`Erro ao excluir despesa: ${error.message}`);
  }

  async toggleInstallmentPaid(
    expenseId: string,
    installmentId: string,
    paid: boolean
  ): Promise<Expense> {
    const supabase = getSupabaseBrowserClient();
    const { error: instError } = await supabase
      .from("expense_installments")
      .update({
        status: paid ? "pago" : "pendente",
        paid_at: paid ? getTodayISO() : null,
      })
      .eq("id", installmentId);

    if (instError) throw new Error(`Erro ao atualizar parcela: ${instError.message}`);

    const { data: allInst, error: listError } = await supabase
      .from("expense_installments")
      .select("*")
      .eq("expense_id", expenseId);

    if (listError) throw new Error(`Erro ao consultar parcelas: ${listError.message}`);

    const mappedInstallments = (allInst as DbInstallment[]).map(mapInstallment);
    const nextStatus = deriveExpenseStatus(mappedInstallments);

    await supabase.from("expenses").update({ status: nextStatus }).eq("id", expenseId);

    const { data: fullExpense, error: fetchError } = await supabase
      .from("expenses")
      .select("*, suppliers(name), expense_installments(*)")
      .eq("id", expenseId)
      .single();

    if (fetchError) throw new Error(`Erro ao recarregar despesa: ${fetchError.message}`);
    return mapExpense(fullExpense as DbExpense);
  }

  async getReceiptUrl(receiptUrlOrPath: string): Promise<string | null> {
    if (!receiptUrlOrPath) return null;
    if (receiptUrlOrPath.startsWith("http") || receiptUrlOrPath.startsWith("data:")) {
      return receiptUrlOrPath;
    }
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.storage
      .from("receipts")
      .createSignedUrl(receiptUrlOrPath, 3600);

    if (error) return null;
    return data.signedUrl;
  }

  // --------------------------------------------------------------------------
  // Fornecedores e Profissionais
  // --------------------------------------------------------------------------

  async listSuppliers(projectId: string): Promise<Supplier[]> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("project_id", projectId)
      .order("name", { ascending: true });

    if (error) throw new Error(`Erro ao carregar fornecedores: ${error.message}`);
    return (data as DbSupplier[]).map(mapSupplier);
  }

  async createSupplier(projectId: string, input: CreateSupplierInput): Promise<Supplier> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("suppliers")
      .insert({
        project_id: projectId,
        name: input.name.trim(),
        category: input.category,
        phone: input.phone?.trim() || null,
        pix_key: input.pixKey?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(`Erro ao cadastrar fornecedor: ${error.message}`);
    return mapSupplier(data as DbSupplier);
  }

  async updateSupplier(supplierId: string, input: UpdateSupplierInput): Promise<Supplier> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.category !== undefined) payload.category = input.category;
    if (input.phone !== undefined) payload.phone = input.phone.trim() || null;
    if (input.pixKey !== undefined) payload.pix_key = input.pixKey.trim() || null;
    if (input.notes !== undefined) payload.notes = input.notes.trim() || null;

    const { data, error } = await supabase
      .from("suppliers")
      .update(payload)
      .eq("id", supplierId)
      .select()
      .single();

    if (error) throw new Error(`Erro ao atualizar fornecedor: ${error.message}`);
    return mapSupplier(data as DbSupplier);
  }

  async deleteSupplier(supplierId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("suppliers").delete().eq("id", supplierId);
    if (error) throw new Error(`Erro ao excluir fornecedor: ${error.message}`);
  }

  // --------------------------------------------------------------------------
  // Materiais e Cotações
  // --------------------------------------------------------------------------

  private async fetchMaterialById(materialId: string): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("materials")
      .select("*, material_quotes(*)")
      .eq("id", materialId)
      .single();

    if (error) throw new Error(`Erro ao carregar material: ${error.message}`);
    return mapMaterial(data as DbMaterial);
  }

  async listMaterials(projectId: string): Promise<MaterialItem[]> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("materials")
      .select("*, material_quotes(*)")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Erro ao carregar materiais: ${error.message}`);
    return (data as DbMaterial[]).map(mapMaterial);
  }

  async createMaterial(projectId: string, input: CreateMaterialInput): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("materials")
      .insert({
        project_id: projectId,
        phase_id: input.phaseId || null,
        name: input.name.trim(),
        quantity: Number(input.quantity),
        unit: input.unit.trim() || "un",
        estimated_unit_price: roundMoney(input.estimatedUnitPrice),
        status: input.status ?? "a_comprar",
        notes: input.notes?.trim() || null,
      })
      .select("*, material_quotes(*)")
      .single();

    if (error) throw new Error(`Erro ao adicionar material: ${error.message}`);
    return mapMaterial(data as DbMaterial);
  }

  async updateMaterial(materialId: string, input: UpdateMaterialInput): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    const payload: Record<string, unknown> = {};
    if (input.phaseId !== undefined) payload.phase_id = input.phaseId;
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.quantity !== undefined) payload.quantity = Number(input.quantity);
    if (input.unit !== undefined) payload.unit = input.unit.trim() || "un";
    if (input.estimatedUnitPrice !== undefined) {
      payload.estimated_unit_price = roundMoney(input.estimatedUnitPrice);
    }
    if (input.status !== undefined) payload.status = input.status;
    if (input.notes !== undefined) payload.notes = input.notes.trim() || null;
    if (input.linkedExpenseId !== undefined) payload.linked_expense_id = input.linkedExpenseId;

    const { data, error } = await supabase
      .from("materials")
      .update(payload)
      .eq("id", materialId)
      .select("*, material_quotes(*)")
      .single();

    if (error) throw new Error(`Erro ao atualizar material: ${error.message}`);
    return mapMaterial(data as DbMaterial);
  }

  async deleteMaterial(materialId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("materials").delete().eq("id", materialId);
    if (error) throw new Error(`Erro ao excluir material: ${error.message}`);
  }

  async addMaterialQuote(
    materialId: string,
    input: CreateMaterialQuoteInput
  ): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    const current = await this.fetchMaterialById(materialId);
    const shouldSelect = input.isSelected ?? current.quotes.length === 0;

    if (shouldSelect) {
      await supabase
        .from("material_quotes")
        .update({ is_selected: false })
        .eq("material_id", materialId);
    }

    const { error } = await supabase.from("material_quotes").insert({
      material_id: materialId,
      supplier_id: input.supplierId || null,
      supplier_name: input.supplierName.trim(),
      unit_price: roundMoney(input.unitPrice),
      delivery_fee: roundMoney(input.deliveryFee ?? 0),
      notes: input.notes?.trim() || null,
      is_selected: shouldSelect,
    });

    if (error) throw new Error(`Erro ao salvar cotação: ${error.message}`);

    if (current.status === "a_comprar") {
      await supabase.from("materials").update({ status: "cotado" }).eq("id", materialId);
    }

    return this.fetchMaterialById(materialId);
  }

  async selectMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    await supabase
      .from("material_quotes")
      .update({ is_selected: false })
      .eq("material_id", materialId);

    const { error } = await supabase
      .from("material_quotes")
      .update({ is_selected: true })
      .eq("id", quoteId);

    if (error) throw new Error(`Erro ao selecionar cotação: ${error.message}`);
    return this.fetchMaterialById(materialId);
  }

  async deleteMaterialQuote(materialId: string, quoteId: string): Promise<MaterialItem> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("material_quotes").delete().eq("id", quoteId);
    if (error) throw new Error(`Erro ao excluir cotação: ${error.message}`);
    return this.fetchMaterialById(materialId);
  }

  // --------------------------------------------------------------------------
  // Diário de Obra e Fotos
  // --------------------------------------------------------------------------

  async listDailyLogs(projectId: string): Promise<DailyLog[]> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("daily_logs")
      .select("*")
      .eq("project_id", projectId)
      .order("log_date", { ascending: false });

    if (error) throw new Error(`Erro ao carregar diário de obra: ${error.message}`);
    return (data as DbDailyLog[]).map(mapDailyLog);
  }

  async createDailyLog(projectId: string, input: CreateDailyLogInput): Promise<DailyLog> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const uploadedPhotos: DiaryPhoto[] = [];
    if (input.photoFiles && input.photoFiles.length > 0) {
      for (const file of input.photoFiles) {
        const optimized = await compressImageFile(file);
        const safeName = optimized.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${projectId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("obra-photos")
          .upload(path, optimized, { upsert: false });

        if (uploadError) {
          throw new Error(`Erro ao enviar foto da obra: ${uploadError.message}`);
        }
        uploadedPhotos.push({
          id: path,
          url: path,
          caption: optimized.name.replace(/\.[^.]+$/, ""),
        });
      }
    }

    const pendingIssues: DiaryChecklistItem[] = input.pendingIssues
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text, index) => ({
        id: `iss-${Date.now()}-${index}`,
        text,
        resolved: false,
      }));

    const { data, error } = await supabase
      .from("daily_logs")
      .insert({
        project_id: projectId,
        phase_id: input.phaseId || null,
        log_date: input.logDate,
        weather: input.weather,
        workers_count: Math.max(0, Math.floor(input.workersCount || 0)),
        title: input.title.trim(),
        summary: input.summary.trim(),
        pending_issues: pendingIssues,
        photo_urls: uploadedPhotos,
        created_by: user?.id ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(`Erro ao salvar registro do diário: ${error.message}`);
    return mapDailyLog(data as DbDailyLog);
  }

  async toggleDailyLogIssue(
    logId: string,
    issueId: string,
    resolved: boolean
  ): Promise<DailyLog> {
    const supabase = getSupabaseBrowserClient();
    const { data: current, error: fetchError } = await supabase
      .from("daily_logs")
      .select("*")
      .eq("id", logId)
      .single();

    if (fetchError) throw new Error(`Registro não encontrado: ${fetchError.message}`);
    const mapped = mapDailyLog(current as DbDailyLog);

    const nextIssues = mapped.pendingIssues.map((iss) =>
      iss.id === issueId ? { ...iss, resolved } : iss
    );

    const { data, error } = await supabase
      .from("daily_logs")
      .update({ pending_issues: nextIssues })
      .eq("id", logId)
      .select()
      .single();

    if (error) throw new Error(`Erro ao atualizar pendência: ${error.message}`);
    return mapDailyLog(data as DbDailyLog);
  }

  async deleteDailyLog(logId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("daily_logs").delete().eq("id", logId);
    if (error) throw new Error(`Erro ao excluir registro do diário: ${error.message}`);
  }

  async getPhotoUrl(urlOrPath: string): Promise<string | null> {
    if (!urlOrPath) return null;
    if (urlOrPath.startsWith("http") || urlOrPath.startsWith("data:")) {
      return urlOrPath;
    }
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.storage
      .from("obra-photos")
      .createSignedUrl(urlOrPath, 3600);

    if (error) return null;
    return data.signedUrl;
  }

  // --------------------------------------------------------------------------
  // Compartilhamento e Membros
  // --------------------------------------------------------------------------

  async listProjectMembers(projectId: string): Promise<ProjectMember[]> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: activeRows }, { data: inviteRows }] = await Promise.all([
      supabase
        .from("project_members")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: true }),
      supabase
        .from("project_invites")
        .select("*")
        .eq("project_id", projectId)
        .eq("status", "pendente")
        .order("created_at", { ascending: true }),
    ]);

    const activeMembers: ProjectMember[] = ((activeRows as DbProjectMember[] | null) ?? []).map(
      (row) => {
        const isCurrentUser = user?.id === row.user_id;
        return {
          id: row.id,
          projectId: row.project_id,
          email: isCurrentUser ? (user?.email ?? "Você") : `Membro #${row.user_id.slice(0, 6)}`,
          displayName: isCurrentUser ? "Você" : `Colaborador (${row.user_id.slice(0, 6)})`,
          role: row.role,
          status: "ativo",
          createdAt: row.created_at,
        };
      }
    );

    const pendingInvites: ProjectMember[] = ((inviteRows as DbProjectInvite[] | null) ?? []).map(
      (row) => ({
        id: row.id,
        projectId: row.project_id,
        email: row.email,
        displayName: row.email.split("@")[0] ?? row.email,
        role: row.role,
        status: "pendente",
        createdAt: row.created_at,
      })
    );

    return [...activeMembers, ...pendingInvites];
  }

  async inviteProjectMember(
    projectId: string,
    input: InviteMemberInput
  ): Promise<ProjectMember> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const email = input.email.trim().toLowerCase();
    const { data, error } = await supabase
      .from("project_invites")
      .insert({
        project_id: projectId,
        email,
        role: input.role,
        status: "pendente",
        invited_by: user?.id ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(`Erro ao enviar convite: ${error.message}`);
    const row = data as DbProjectInvite;
    return {
      id: row.id,
      projectId: row.project_id,
      email: row.email,
      displayName: row.email.split("@")[0] ?? row.email,
      role: row.role,
      status: "pendente",
      createdAt: row.created_at,
    };
  }

  async updateProjectMemberRole(
    memberId: string,
    role: Exclude<MemberRole, "owner">,
    status: "ativo" | "pendente"
  ): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const table = status === "pendente" ? "project_invites" : "project_members";
    const { error } = await supabase.from(table).update({ role }).eq("id", memberId);
    if (error) throw new Error(`Erro ao alterar permissão: ${error.message}`);
  }

  async removeProjectMember(
    memberId: string,
    status: "ativo" | "pendente"
  ): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const table = status === "pendente" ? "project_invites" : "project_members";
    const { error } = await supabase.from(table).delete().eq("id", memberId);
    if (error) throw new Error(`Erro ao remover acesso: ${error.message}`);
  }
}
