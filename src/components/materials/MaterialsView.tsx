"use client";

import { Fragment, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRightCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Trash2,
  TrendingDown,
} from "lucide-react";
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
      setMaterialError(err instanceof Error ? err.message : "Erro ao salvar insumo.");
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
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            Materiais e Cotações
          </h1>
          <p className="mt-1 text-xs text-[#52525B]">
            Mapa comparativo de insumos com frete e conversão direta para o financeiro.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewMaterialModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Novo Material
        </button>
      </div>

      {/* Faixa de 4 KPIs em grade 1px — rótulos técnicos padronizados */}
      <section className="grid overflow-hidden rounded-lg border border-[#E4E2DD] bg-white sm:grid-cols-2 xl:grid-cols-4">
        <div className="border-b border-[#E4E2DD] p-4 sm:border-r xl:border-b-0">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Total listado
          </span>
          <p className="font-data mt-1.5 text-xl font-bold text-[#18181B]">
            {formatCurrency(summary.totalEstimatedOrQuoted)}
          </p>
          <p className="font-data mt-1 text-[11px] text-[#52525B]">{summary.totalItems} insumos</p>
        </div>

        <div className="border-b border-[#E4E2DD] p-4 xl:border-r xl:border-b-0">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Pendente de compra
          </span>
          <p className="font-data mt-1.5 text-xl font-bold text-[#B45309]">
            {formatCurrency(summary.pendingPurchaseTotal)}
          </p>
          <p className="font-data mt-1 text-[11px] text-[#52525B]">
            {summary.toBuyCount} a comprar · {summary.quotedCount} cotados
          </p>
        </div>

        <div className="border-b border-[#E4E2DD] p-4 sm:border-r sm:border-b-0">
          <div className="flex items-center justify-between">
            <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
              Economia em cotações
            </span>
            <TrendingDown className="h-3.5 w-3.5 text-[#15803D]" strokeWidth={1.75} />
          </div>
          <p className="font-data mt-1.5 text-xl font-bold text-[#15803D]">
            {formatCurrency(summary.totalSavingsFromQuotes)}
          </p>
          <p className="mt-1 text-[11px] text-[#52525B]">Abaixo das maiores propostas</p>
        </div>

        <div className="p-4">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Entregues na obra
          </span>
          <p className="font-data mt-1.5 text-xl font-bold text-[#18181B]">
            {summary.deliveredCount}/{summary.totalItems}
          </p>
          <p className="font-data mt-1 text-[11px] text-[#52525B]">
            {summary.purchasedCount} aguardando entrega
          </p>
        </div>
      </section>

      {/* Bloco principal único: Filtros + Tabela técnica com sub-tabela plana de cotações */}
      <div className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
        <div className="border-b border-[#E4E2DD] p-3.5">
          <div className="grid gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar insumo, fornecedor cotado ou observação..."
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] py-1.5 pr-3 pl-8 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
                aria-label="Filtrar materiais por etapa"
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              >
                <option value="all">Todas as etapas</option>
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
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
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

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Package className="mx-auto h-6 w-6 text-[#52525B]" strokeWidth={1.75} />
            <p className="mt-2 text-sm font-semibold text-[#18181B]">Nenhum insumo encontrado.</p>
            <p className="mt-1 text-xs text-[#52525B]">
              Cadastre os materiais das próximas etapas para abrir cotações.
            </p>
          </div>
        ) : (
          <div className="max-h-[68vh] overflow-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E4E2DD] bg-[#F7F6F2] font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Insumo / Etapa</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Qtd.</th>
                  <th className="px-4 py-2.5 text-right">Custo Efetivo</th>
                  <th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {filtered.map((item) => {
                  const phaseName = item.phaseId
                    ? (phaseMap.get(item.phaseId) ?? "Sem etapa")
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
                    <Fragment key={item.id}>
                      <tr className="transition hover:bg-[#F7F6F2]/70">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#18181B]">{item.name}</span>
                            {item.linkedExpenseId && (
                              <span className="font-data text-[10px] font-medium text-[#15803D] uppercase">
                                · Lançado
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#52525B]">
                            {phaseName} ·{" "}
                            {chosenQuote
                              ? `${chosenQuote.supplierName} (${formatCurrency(chosenQuote.unitPrice)}/${item.unit})`
                              : `Est. ${formatCurrency(item.estimatedUnitPrice)}/${item.unit}`}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <select
                            value={item.status}
                            onChange={(e) =>
                              onUpdateMaterial(item.id, {
                                status: e.target.value as MaterialStatus,
                              })
                            }
                            aria-label={`Alterar status de ${item.name}`}
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold outline-none transition focus:border-[#EA580C] ${
                              item.status === "a_comprar"
                                ? "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]"
                                : item.status === "entregue"
                                  ? "border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]"
                                  : "border-[#E4E2DD] bg-[#F7F6F2] text-[#18181B]"
                            }`}
                          >
                            {Object.entries(MATERIAL_STATUS_LABELS).map(([key, label]) => (
                              <option key={key} value={key}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="font-data whitespace-nowrap px-4 py-3 text-right font-medium text-[#18181B]">
                          {item.quantity} {item.unit}
                        </td>

                        <td className="font-data whitespace-nowrap px-4 py-3 text-right">
                          <p className="font-bold text-[#18181B]">
                            {formatCurrency(effectiveTotal)}
                          </p>
                          {savings > 0 && (
                            <p className="text-[10px] font-medium text-[#15803D]">
                              -{formatCurrency(savings)} cotação
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] transition hover:bg-[#EFECE6]"
                            >
                              <Scale className="h-3 w-3 text-[#EA580C]" strokeWidth={1.75} />
                              <span className="font-data">{item.quotes.length}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
                              ) : (
                                <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                              )}
                            </button>

                            {!item.linkedExpenseId && (
                              <button
                                type="button"
                                onClick={() => onConvertToExpense(item)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] transition hover:border-[#EA580C] hover:text-[#EA580C]"
                              >
                                <ArrowRightCircle className="h-3 w-3" strokeWidth={1.75} />
                                Lançar
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditMaterialModal(item)}
                              aria-label={`Editar ${item.name}`}
                              className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#EFECE6] hover:text-[#18181B]"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Excluir "${item.name}" da lista?`)) {
                                  onDeleteMaterial(item.id);
                                }
                              }}
                              aria-label={`Excluir ${item.name}`}
                              className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#F7F6F2]">
                          <td colSpan={5} className="px-6 py-3.5">
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                              <p className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                                Mapa comparativo de cotações (menor custo total primeiro)
                              </p>
                              <button
                                type="button"
                                onClick={() => openAddQuoteModal(item)}
                                className="inline-flex items-center gap-1 rounded-md bg-[#18181B] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#27272A]"
                              >
                                <Plus className="h-3 w-3" strokeWidth={1.75} />
                                Nova cotação
                              </button>
                            </div>

                            {sortedQuotes.length === 0 ? (
                              <p className="border-y border-[#E4E2DD] py-3 text-center text-xs text-[#52525B]">
                                Sem cotações registradas. Adicione propostas para comparar preço +
                                frete.
                              </p>
                            ) : (
                              <table className="w-full border-collapse border-y border-[#E4E2DD] text-left text-xs">
                                <thead>
                                  <tr className="font-data border-b border-[#E4E2DD] text-[10px] font-semibold text-[#52525B] uppercase">
                                    <th className="py-2">Fornecedor</th>
                                    <th className="py-2 text-right">Unitário</th>
                                    <th className="py-2 text-right">Frete</th>
                                    <th className="py-2 text-right">Total</th>
                                    <th className="py-2 text-right">Ação</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E4E2DD]">
                                  {sortedQuotes.map((quote) => {
                                    const total = getQuoteTotalCost(quote, item.quantity);
                                    const isBest = bestQuote?.id === quote.id;
                                    return (
                                      <tr
                                        key={quote.id}
                                        className={quote.isSelected ? "bg-[#FFF7ED]" : ""}
                                      >
                                        <td className="py-2.5 pr-3">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-[#18181B]">
                                              {quote.supplierName}
                                            </span>
                                            {isBest && (
                                              <span className="font-data text-[10px] font-semibold text-[#15803D] uppercase">
                                                · Menor preço
                                              </span>
                                            )}
                                            {quote.isSelected && (
                                              <span className="font-data text-[10px] font-semibold text-[#EA580C] uppercase">
                                                · Selecionada
                                              </span>
                                            )}
                                          </div>
                                          {quote.notes && (
                                            <p className="text-[11px] text-[#52525B]">
                                              {quote.notes}
                                            </p>
                                          )}
                                        </td>
                                        <td className="font-data whitespace-nowrap py-2.5 text-right text-[#52525B]">
                                          {formatCurrency(quote.unitPrice)}/{item.unit}
                                        </td>
                                        <td className="font-data whitespace-nowrap py-2.5 text-right text-[#52525B]">
                                          {formatCurrency(quote.deliveryFee)}
                                        </td>
                                        <td className="font-data whitespace-nowrap py-2.5 text-right font-bold text-[#18181B]">
                                          {formatCurrency(total)}
                                        </td>
                                        <td className="whitespace-nowrap py-2.5 pl-3 text-right">
                                          <div className="inline-flex items-center gap-1.5">
                                            {!quote.isSelected && (
                                              <button
                                                type="button"
                                                onClick={() => onSelectQuote(item.id, quote.id)}
                                                className="rounded border border-[#E4E2DD] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#18181B] transition hover:border-[#EA580C] hover:text-[#EA580C]"
                                              >
                                                Selecionar
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => onDeleteQuote(item.id, quote.id)}
                                              aria-label={`Remover cotação de ${quote.supplierName}`}
                                              className="rounded p-1 text-[#52525B] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                                            >
                                              <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Criar / Editar Material */}
      <Modal
        open={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        title={editingMaterial ? "Editar Material" : "Novo Material"}
        description="Defina quantidade, unidade e custo unitário estimado."
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#52525B]">Descrição do insumo *</label>
            <input
              type="text"
              required
              value={matName}
              onChange={(e) => setMatName(e.target.value)}
              placeholder="Ex.: Porcelanato acetinado 80x80 ou Cabo flexível 2,5mm"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#52525B]">Etapa da obra</label>
              <select
                value={matPhaseId}
                onChange={(e) => setMatPhaseId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              >
                <option value="">Geral da obra</option>
                {phases.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {String(phase.sortOrder).padStart(2, "0")}. {phase.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">Status</label>
              <select
                value={matStatus}
                onChange={(e) => setMatStatus(e.target.value as MaterialStatus)}
                className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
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
              <label className="block text-xs font-medium text-[#52525B]">Quantidade *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={matQuantity}
                onChange={(e) => setMatQuantity(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">Unidade</label>
              <select
                value={matUnit}
                onChange={(e) => setMatUnit(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              >
                {COMMON_MATERIAL_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">Est. unit. (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={matEstimatedPrice}
                onChange={(e) => setMatEstimatedPrice(e.target.value)}
                placeholder="0,00"
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Especificação / Notas</label>
            <textarea
              rows={2}
              value={matNotes}
              onChange={(e) => setMatNotes(e.target.value)}
              placeholder="Marca, cor, percentual de perda..."
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          {materialError && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
              {materialError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
            <button
              type="button"
              onClick={() => setMaterialModalOpen(false)}
              className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingMaterial}
              className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              {savingMaterial && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              {editingMaterial ? "Salvar alterações" : "Adicionar material"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Nova Cotação */}
      <Modal
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title="Registrar Cotação"
        description={
          quoteTarget
            ? `${quoteTarget.name} (${quoteTarget.quantity} ${quoteTarget.unit})`
            : undefined
        }
      >
        <form onSubmit={handleSaveQuote} className="space-y-4">
          {suppliers.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#52525B]">
                Fornecedor cadastrado (opcional)
              </label>
              <select
                value={quoteSupplierId}
                onChange={(e) => {
                  const id = e.target.value;
                  setQuoteSupplierId(id);
                  const found = suppliers.find((s) => s.id === id);
                  if (found) setQuoteSupplierName(found.name);
                }}
                className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              >
                <option value="">Digitar manualmente abaixo</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#52525B]">
              Depósito / Fornecedor *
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
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#52525B]">
                Preço unitário (R$/{quoteTarget?.unit ?? "un"}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={quoteUnitPrice}
                onChange={(e) => setQuoteUnitPrice(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">Frete (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={quoteDeliveryFee}
                onChange={(e) => setQuoteDeliveryFee(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          {quoteTarget && quotePreviewTotal > 0 && (
            <div className="rounded-md border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2 text-xs text-[#18181B]">
              Total com frete:{" "}
              <strong className="font-data text-[#EA580C]">
                {formatCurrency(quotePreviewTotal)}
              </strong>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#52525B]">
              Condições / Prazo de entrega
            </label>
            <input
              type="text"
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder="Ex.: 5% desconto no PIX, entrega em 3 dias"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#18181B]">
            <input
              type="checkbox"
              checked={quoteSelected}
              onChange={(e) => setQuoteSelected(e.target.checked)}
              className="h-4 w-4 rounded accent-[#EA580C]"
            />
            Definir como proposta selecionada
          </label>

          {quoteError && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
              {quoteError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
            <button
              type="button"
              onClick={() => setQuoteTarget(null)}
              className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingQuote}
              className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              {savingQuote && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              Salvar cotação
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
