"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRightCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  calculateMaterialsSummary,
  getBestQuote,
  getMaterialEffectiveTotal,
  getMaterialSavings,
  getQuoteTotalCost,
  getSelectedOrBestQuote,
} from "@/lib/domain/materials";
import {
  COMMON_MATERIAL_UNITS,
  MATERIAL_STATUS_LABELS,
} from "@/lib/domain/templates";
import { formatCurrency } from "@/lib/utils";
import type {
  CreateMaterialInput,
  CreateMaterialQuoteInput,
  MaterialItem,
  MaterialStatus,
  Phase,
  Supplier,
  UpdateMaterialInput,
} from "@/types/obra";

interface MaterialsViewProps {
  materials: MaterialItem[];
  phases: Phase[];
  suppliers: Supplier[];
  onCreateMaterial: (input: CreateMaterialInput) => Promise<void>;
  onUpdateMaterial: (materialId: string, input: UpdateMaterialInput) => Promise<void>;
  onDeleteMaterial: (materialId: string) => Promise<void>;
  onAddQuote: (materialId: string, input: CreateMaterialQuoteInput) => Promise<void>;
  onSelectQuote: (materialId: string, quoteId: string) => Promise<void>;
  onDeleteQuote: (materialId: string, quoteId: string) => Promise<void>;
  onConvertToExpense: (material: MaterialItem) => void;
}

const STATUS_BADGE_VARIANT: Record<
  MaterialStatus,
  "warning" | "info" | "brand" | "success"
> = {
  a_comprar: "warning",
  cotado: "info",
  comprado: "brand",
  entregue: "success",
};

export function MaterialsView({
  materials,
  phases,
  suppliers,
  onCreateMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onAddQuote,
  onSelectQuote,
  onDeleteQuote,
  onConvertToExpense,
}: MaterialsViewProps) {
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<MaterialStatus | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(materials[0]?.id ?? null);

  // Modal de Criar / Editar Material
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);
  const [matName, setMatName] = useState("");
  const [matPhaseId, setMatPhaseId] = useState("");
  const [matQuantity, setMatQuantity] = useState("1");
  const [matUnit, setMatUnit] = useState("un");
  const [matEstimatedPrice, setMatEstimatedPrice] = useState("");
  const [matStatus, setMatStatus] = useState<MaterialStatus>("a_comprar");
  const [matNotes, setMatNotes] = useState("");
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [materialError, setMaterialError] = useState<string | null>(null);

  // Modal de Nova Cotação
  const [quoteTarget, setQuoteTarget] = useState<MaterialItem | null>(null);
  const [quoteSupplierId, setQuoteSupplierId] = useState("");
  const [quoteSupplierName, setQuoteSupplierName] = useState("");
  const [quoteUnitPrice, setQuoteUnitPrice] = useState("");
  const [quoteDeliveryFee, setQuoteDeliveryFee] = useState("0");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteSelected, setQuoteSelected] = useState(true);
  const [savingQuote, setSavingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p.name])), [phases]);
  const summary = useMemo(() => calculateMaterialsSummary(materials), [materials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((item) => {
      if (phaseFilter !== "all") {
        if (phaseFilter === "none" && item.phaseId !== null) return false;
        if (phaseFilter !== "none" && item.phaseId !== phaseFilter) return false;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      const phaseName = item.phaseId ? (phaseMap.get(item.phaseId) ?? "") : "";
      const quoteMatch = item.quotes.some((qt) => qt.supplierName.toLowerCase().includes(q));
      return (
        item.name.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        phaseName.toLowerCase().includes(q) ||
        quoteMatch
      );
    });
  }, [materials, phaseFilter, statusFilter, search, phaseMap]);

  function openNewMaterialModal() {
    setEditingMaterial(null);
    setMatName("");
    setMatPhaseId("");
    setMatQuantity("1");
    setMatUnit("un");
    setMatEstimatedPrice("");
    setMatStatus("a_comprar");
    setMatNotes("");
    setMaterialError(null);
    setMaterialModalOpen(true);
  }

  function openEditMaterialModal(item: MaterialItem) {
    setEditingMaterial(item);
    setMatName(item.name);
    setMatPhaseId(item.phaseId ?? "");
    setMatQuantity(String(item.quantity));
    setMatUnit(item.unit);
    setMatEstimatedPrice(String(item.estimatedUnitPrice));
    setMatStatus(item.status);
    setMatNotes(item.notes);
    setMaterialError(null);
    setMaterialModalOpen(true);
  }

  async function handleSaveMaterial(event: FormEvent) {
    event.preventDefault();
    const qty = Number(matQuantity.replace(",", "."));
    const estPrice = Number((matEstimatedPrice || "0").replace(",", "."));

    if (!matName.trim() || Number.isNaN(qty) || qty <= 0 || Number.isNaN(estPrice) || estPrice < 0) {
      setMaterialError("Informe nome, quantidade maior que zero e preço estimado válido.");
      return;
    }

    setSavingMaterial(true);
    setMaterialError(null);
    try {
      if (editingMaterial) {
        await onUpdateMaterial(editingMaterial.id, {
          name: matName.trim(),
          phaseId: matPhaseId || null,
          quantity: qty,
          unit: matUnit.trim() || "un",
          estimatedUnitPrice: estPrice,
          status: matStatus,
          notes: matNotes.trim(),
        });
      } else {
        await onCreateMaterial({
          name: matName.trim(),
          phaseId: matPhaseId || null,
          quantity: qty,
          unit: matUnit.trim() || "un",
          estimatedUnitPrice: estPrice,
          status: matStatus,
          notes: matNotes.trim(),
        });
      }
      setMaterialModalOpen(false);
    } catch (err) {
      setMaterialError(err instanceof Error ? err.message : "Erro ao salvar material.");
    } finally {
      setSavingMaterial(false);
    }
  }

  function openAddQuoteModal(item: MaterialItem) {
    setQuoteTarget(item);
    setQuoteSupplierId("");
    setQuoteSupplierName("");
    setQuoteUnitPrice(item.estimatedUnitPrice > 0 ? String(item.estimatedUnitPrice) : "");
    setQuoteDeliveryFee("0");
    setQuoteNotes("");
    setQuoteSelected(item.quotes.length === 0);
    setQuoteError(null);
  }

  async function handleSaveQuote(event: FormEvent) {
    event.preventDefault();
    if (!quoteTarget) return;

    const unitPrice = Number(quoteUnitPrice.replace(",", "."));
    const deliveryFee = Number((quoteDeliveryFee || "0").replace(",", "."));
    if (
      !quoteSupplierName.trim() ||
      Number.isNaN(unitPrice) ||
      unitPrice < 0 ||
      Number.isNaN(deliveryFee) ||
      deliveryFee < 0
    ) {
      setQuoteError("Informe o fornecedor e valores válidos para preço unitário e frete.");
      return;
    }

    setSavingQuote(true);
    setQuoteError(null);
    try {
      await onAddQuote(quoteTarget.id, {
        supplierId: quoteSupplierId || null,
        supplierName: quoteSupplierName.trim(),
        unitPrice,
        deliveryFee,
        notes: quoteNotes.trim(),
        isSelected: quoteSelected,
      });
      setExpandedId(quoteTarget.id);
      setQuoteTarget(null);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : "Erro ao salvar cotação.");
    } finally {
      setSavingQuote(false);
    }
  }

  const quotePreviewTotal = useMemo(() => {
    if (!quoteTarget) return 0;
    const unit = Number(quoteUnitPrice.replace(",", "."));
    const fee = Number((quoteDeliveryFee || "0").replace(",", "."));
    if (Number.isNaN(unit) || Number.isNaN(fee)) return 0;
    return unit * quoteTarget.quantity + fee;
  }, [quoteTarget, quoteUnitPrice, quoteDeliveryFee]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Suprimentos &amp; Compras
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Materiais e Cotações
          </h1>
          <p className="text-sm text-slate-500">
            Compare preços de depósitos com frete e converta compras direto para o financeiro.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewMaterialModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Novo Material
        </button>
      </div>

      {/* KPIs de Materiais */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total na Lista</span>
            <Package className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalEstimatedOrQuoted)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalItems} {summary.totalItems === 1 ? "item planejado" : "itens planejados"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>A Comprar / Em Cotação</span>
            <Tag className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-amber-700 tabular-nums">
            {formatCurrency(summary.pendingPurchaseTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.toBuyCount} a comprar • {summary.quotedCount} cotados
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
            <span>Economia com Cotações</span>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-700 tabular-nums">
            {formatCurrency(summary.totalSavingsFromQuotes)}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80">
            Diferença frente às maiores propostas
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Entregues no Canteiro</span>
            <Truck className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {summary.deliveredCount}/{summary.totalItems}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.purchasedCount} comprados aguardando entrega
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar material, fornecedor cotado ou observação..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-orange-600 focus:bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              aria-label="Filtrar materiais por fase"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-600 focus:bg-white"
            >
              <option value="all">Todas as fases</option>
              <option value="none">Geral da obra</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>
                  {phase.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as MaterialStatus | "all")}
              aria-label="Filtrar materiais por status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-600 focus:bg-white"
            >
              <option value="all">Todos os status</option>
              {Object.entries(MATERIAL_STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Lista de Materiais */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Package className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">Nenhum material encontrado.</p>
          <p className="mt-1 text-xs text-slate-500">
            Cadastre os materiais das próximas etapas para cotar preços e controlar entregas.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const phaseName = item.phaseId
              ? (phaseMap.get(item.phaseId) ?? "Sem fase")
              : "Geral da obra";
            const effectiveTotal = getMaterialEffectiveTotal(item);
            const chosenQuote = getSelectedOrBestQuote(item);
            const bestQuote = getBestQuote(item);
            const savings = getMaterialSavings(item);
            const isExpanded = expandedId === item.id;

            const sortedQuotes = [...item.quotes].sort(
              (a, b) =>
                getQuoteTotalCost(a, item.quantity) - getQuoteTotalCost(b, item.quantity)
            );

            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:border-slate-300"
              >
                <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_BADGE_VARIANT[item.status]}>
                        {MATERIAL_STATUS_LABELS[item.status]}
                      </Badge>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                        {item.quantity} {item.unit}
                      </span>
                      <span className="text-xs text-slate-500">• {phaseName}</span>
                      {savings > 0 && (
                        <Badge variant="success">
                          Economia de {formatCurrency(savings)}
                        </Badge>
                      )}
                      {item.linkedExpenseId && (
                        <Badge variant="default">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          No financeiro
                        </Badge>
                      )}
                    </div>

                    <h2 className="mt-1.5 text-base font-semibold text-slate-900">{item.name}</h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {chosenQuote
                        ? `Cotação selecionada: ${chosenQuote.supplierName} (${formatCurrency(
                            chosenQuote.unitPrice
                          )}/${item.unit}${
                            chosenQuote.deliveryFee > 0
                              ? ` + ${formatCurrency(chosenQuote.deliveryFee)} frete`
                              : " • frete grátis"
                          })`
                        : `Estimativa inicial: ${formatCurrency(item.estimatedUnitPrice)}/${item.unit}`}
                      {item.notes ? ` • ${item.notes}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                    <div className="text-left lg:text-right">
                      <p className="text-base font-bold text-slate-900 tabular-nums">
                        {formatCurrency(effectiveTotal)}
                      </p>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          onUpdateMaterial(item.id, {
                            status: e.target.value as MaterialStatus,
                          })
                        }
                        aria-label={`Alterar status de ${item.name}`}
                        className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none focus:border-orange-600"
                      >
                        {Object.entries(MATERIAL_STATUS_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Scale className="h-3.5 w-3.5 text-orange-700" />
                        Cotações ({item.quotes.length})
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {!item.linkedExpenseId && (
                        <button
                          type="button"
                          onClick={() => onConvertToExpense(item)}
                          title="Lançar esta compra no financeiro"
                          className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800 transition hover:bg-orange-700 hover:text-white"
                        >
                          <ArrowRightCircle className="h-3.5 w-3.5" />
                          Lançar gasto
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditMaterialModal(item)}
                        aria-label={`Editar ${item.name}`}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Excluir "${item.name}" da lista de materiais?`)) {
                            onDeleteMaterial(item.id);
                          }
                        }}
                        aria-label={`Excluir ${item.name}`}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Painel comparativo de cotações */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/80 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Comparativo de Cotações (ordenado pelo menor custo total com frete)
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddQuoteModal(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar cotação
                      </button>
                    </div>

                    {sortedQuotes.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
                        Nenhuma cotação registrada ainda. Adicione preços de 2 ou mais fornecedores
                        para calcular automaticamente o melhor negócio.
                      </p>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {sortedQuotes.map((quote) => {
                          const total = getQuoteTotalCost(quote, item.quantity);
                          const isBest = bestQuote?.id === quote.id;
                          return (
                            <div
                              key={quote.id}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                                quote.isSelected
                                  ? "border-orange-300 bg-orange-50/60"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold text-slate-900">
                                    {quote.supplierName}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteQuote(item.id, quote.id)}
                                    aria-label={`Remover cotação de ${quote.supplierName}`}
                                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {isBest && <Badge variant="success">Menor preço</Badge>}
                                  {quote.isSelected && <Badge variant="brand">Escolhida</Badge>}
                                </div>

                                <p className="mt-3 text-lg font-bold text-slate-900 tabular-nums">
                                  {formatCurrency(total)}
                                </p>
                                <p className="text-[11px] text-slate-500 tabular-nums">
                                  {formatCurrency(quote.unitPrice)}/{item.unit} × {item.quantity}
                                  {quote.deliveryFee > 0
                                    ? ` + ${formatCurrency(quote.deliveryFee)} frete`
                                    : " • Frete grátis"}
                                </p>
                                {quote.notes && (
                                  <p className="mt-1.5 text-xs text-slate-600">{quote.notes}</p>
                                )}
                              </div>

                              {!quote.isSelected && (
                                <button
                                  type="button"
                                  onClick={() => onSelectQuote(item.id, quote.id)}
                                  className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800"
                                >
                                  Selecionar esta proposta
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Criar / Editar Material */}
      <Modal
        open={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        title={editingMaterial ? "Editar Material" : "Adicionar Material à Lista"}
        description="Planeje quantidades e estimativas antes de sair para cotar nos depósitos."
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Material *</label>
            <input
              type="text"
              required
              value={matName}
              onChange={(e) => setMatName(e.target.value)}
              placeholder="Ex.: Porcelanato acetinado 80x80 ou Cabo flexível 2,5mm"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Fase da obra</label>
              <select
                value={matPhaseId}
                onChange={(e) => setMatPhaseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              >
                <option value="">Geral da obra</option>
                {phases.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.sortOrder}. {phase.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Status</label>
              <select
                value={matStatus}
                onChange={(e) => setMatStatus(e.target.value as MaterialStatus)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              >
                {Object.entries(MATERIAL_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Quantidade *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={matQuantity}
                onChange={(e) => setMatQuantity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Unidade</label>
              <select
                value={matUnit}
                onChange={(e) => setMatUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              >
                {COMMON_MATERIAL_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Preço est. unit. (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={matEstimatedPrice}
                onChange={(e) => setMatEstimatedPrice(e.target.value)}
                placeholder="0,00"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Observações</label>
            <textarea
              rows={2}
              value={matNotes}
              onChange={(e) => setMatNotes(e.target.value)}
              placeholder="Marca preferida, cor, margem de perda..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-orange-600"
            />
          </div>

          {materialError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {materialError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMaterialModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingMaterial}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              {savingMaterial && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingMaterial ? "Salvar alterações" : "Adicionar material"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Adicionar Cotação */}
      <Modal
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title="Nova Cotação de Fornecedor"
        description={
          quoteTarget
            ? `${quoteTarget.name} (${quoteTarget.quantity} ${quoteTarget.unit})`
            : undefined
        }
      >
        <form onSubmit={handleSaveQuote} className="space-y-4">
          {suppliers.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Escolher fornecedor cadastrado (opcional)
              </label>
              <select
                value={quoteSupplierId}
                onChange={(e) => {
                  const id = e.target.value;
                  setQuoteSupplierId(id);
                  const found = suppliers.find((s) => s.id === id);
                  if (found) setQuoteSupplierName(found.name);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              >
                <option value="">Outro / Digitar manualmente abaixo</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Nome do depósito / loja *
            </label>
            <input
              type="text"
              required
              value={quoteSupplierName}
              onChange={(e) => {
                setQuoteSupplierName(e.target.value);
                setQuoteSupplierId("");
              }}
              placeholder="Ex.: Depósito Constrular"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Preço unitário (R$/{quoteTarget?.unit ?? "un"}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={quoteUnitPrice}
                onChange={(e) => setQuoteUnitPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Frete / Entrega (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={quoteDeliveryFee}
                onChange={(e) => setQuoteDeliveryFee(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {quoteTarget && quotePreviewTotal > 0 && (
            <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-2.5 text-xs text-orange-900">
              Custo total desta cotação:{" "}
              <strong className="text-sm tabular-nums">
                {formatCurrency(quotePreviewTotal)}
              </strong>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Condições / Prazo de entrega
            </label>
            <input
              type="text"
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder="Ex.: 5% desconto no PIX, entrega em 3 dias"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={quoteSelected}
              onChange={(e) => setQuoteSelected(e.target.checked)}
              className="h-4 w-4 rounded accent-orange-700"
            />
            Marcar como cotação selecionada para compra
          </label>

          {quoteError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {quoteError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuoteTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingQuote}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              {savingQuote && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar cotação
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
