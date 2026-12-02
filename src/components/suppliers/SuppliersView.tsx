"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { buildWhatsAppUrl } from "@/lib/domain/materials";
import { SUPPLIER_CATEGORY_LABELS } from "@/lib/domain/templates";
import { formatCurrency } from "@/lib/utils";
import type {
  CreateSupplierInput,
  Expense,
  Supplier,
  SupplierCategory,
  UpdateSupplierInput,
} from "@/types/obra";

interface SuppliersViewProps {
  suppliers: Supplier[];
  expenses: Expense[];
  onCreateSupplier: (input: CreateSupplierInput) => Promise<void>;
  onUpdateSupplier: (supplierId: string, input: UpdateSupplierInput) => Promise<void>;
  onDeleteSupplier: (supplierId: string) => Promise<void>;
}

const CATEGORY_BADGE_VARIANT: Record<SupplierCategory, "brand" | "info" | "default"> = {
  material: "brand",
  mao_de_obra: "info",
  servico: "default",
};

export function SuppliersView({
  suppliers,
  expenses,
  onCreateSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}: SuppliersViewProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<SupplierCategory | "all">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SupplierCategory>("material");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spentBySupplierName = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const expense of expenses) {
      const key = expense.supplierName.trim().toLowerCase();
      if (!key) continue;
      const current = map.get(key) ?? { total: 0, count: 0 };
      map.set(key, { total: current.total + expense.totalAmount, count: current.count + 1 });
    }
    return map;
  }, [expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.pixKey.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [suppliers, categoryFilter, search]);

  function openCreateModal() {
    setEditingSupplier(null);
    setName("");
    setCategory("material");
    setPhone("");
    setPixKey("");
    setNotes("");
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(supplier: Supplier) {
    setEditingSupplier(supplier);
    setName(supplier.name);
    setCategory(supplier.category);
    setPhone(supplier.phone);
    setPixKey(supplier.pixKey);
    setNotes(supplier.notes);
    setError(null);
    setModalOpen(true);
  }

  async function handleCopyPix(supplier: Supplier) {
    if (!supplier.pixKey) return;
    try {
      await navigator.clipboard.writeText(supplier.pixKey);
      setCopiedId(supplier.id);
      setTimeout(() => setCopiedId((prev) => (prev === supplier.id ? null : prev)), 2000);
    } catch {
      // Fallback silencioso
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Informe o nome do fornecedor ou profissional.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingSupplier) {
        await onUpdateSupplier(editingSupplier.id, {
          name: name.trim(),
          category,
          phone: phone.trim(),
          pixKey: pixKey.trim(),
          notes: notes.trim(),
        });
      } else {
        await onCreateSupplier({
          name: name.trim(),
          category,
          phone: phone.trim(),
          pixKey: pixKey.trim(),
          notes: notes.trim(),
        });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar contato.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[11px] font-semibold tracking-wider text-[#EA580C] uppercase">
            Diretório Operacional
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            Fornecedores e Mão de Obra
          </h1>
          <p className="mt-0.5 text-xs text-[#52525B]">
            <span className="font-data font-semibold text-[#18181B]">{suppliers.length}</span>{" "}
            parceiros cadastrados com acesso rápido a WhatsApp, PIX e histórico de pagamentos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Novo Contato
        </button>
      </div>

      {/* Filtros */}
      <div className="rounded-lg border border-[#E4E2DD] bg-white p-3.5">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar fornecedor, telefone, chave PIX ou observação..."
              className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] py-1.5 pr-3 pl-8 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "material", label: "Materiais" },
                { id: "mao_de_obra", label: "Mão de Obra" },
                { id: "servico", label: "Serviços" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setCategoryFilter(option.id)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === option.id
                    ? "border-[#EA580C] bg-[#EA580C] text-white"
                    : "border-[#E4E2DD] bg-[#F7F6F2] text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabela técnica com cabeçalho fixo */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D6D3CD] bg-white p-10 text-center">
          <Users className="mx-auto h-6 w-6 text-[#52525B]" strokeWidth={1.75} />
          <p className="mt-2 text-sm font-semibold text-[#18181B]">Nenhum contato encontrado.</p>
          <p className="mt-1 text-xs text-[#52525B]">
            Cadastre depósitos, pedreiros, eletricistas e projetistas.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
          <div className="max-h-[68vh] overflow-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E4E2DD] bg-[#F7F6F2] text-[11px] font-semibold text-[#52525B] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Parceiro / Tipo</th>
                  <th className="px-4 py-2.5">Telefone / WhatsApp</th>
                  <th className="px-4 py-2.5">Chave PIX</th>
                  <th className="px-4 py-2.5 text-right">Total Lançado</th>
                  <th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DD]">
                {filtered.map((supplier) => {
                  const stats = spentBySupplierName.get(supplier.name.trim().toLowerCase());
                  const whatsappUrl = buildWhatsAppUrl(
                    supplier.phone,
                    `Olá ${supplier.name}, tudo bem? Entrando em contato sobre a nossa obra.`
                  );

                  return (
                    <tr key={supplier.id} className="transition hover:bg-[#F7F6F2]/70">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#18181B]">{supplier.name}</span>
                          <Badge variant={CATEGORY_BADGE_VARIANT[supplier.category]}>
                            {SUPPLIER_CATEGORY_LABELS[supplier.category]}
                          </Badge>
                        </div>
                        {supplier.notes && (
                          <p className="mt-1 text-[11px] text-[#52525B]">{supplier.notes}</p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {supplier.phone ? (
                          <div className="flex items-center gap-2">
                            <span className="font-data text-[#18181B]">{supplier.phone}</span>
                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#15803D] transition hover:bg-[#15803D] hover:text-white"
                              >
                                <MessageCircle className="h-3 w-3" strokeWidth={1.75} />
                                WhatsApp
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {supplier.pixKey ? (
                          <div className="flex items-center gap-2">
                            <span className="font-data max-w-[180px] truncate text-[11px] text-[#18181B]">
                              {supplier.pixKey}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyPix(supplier)}
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E4E2DD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#52525B] transition hover:border-[#EA580C] hover:text-[#18181B]"
                            >
                              {copiedId === supplier.id ? (
                                <>
                                  <Check className="h-3 w-3 text-[#15803D]" strokeWidth={2} />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" strokeWidth={1.75} />
                                  Copiar
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>

                      <td className="font-data whitespace-nowrap px-4 py-3 text-right">
                        {stats ? (
                          <div>
                            <p className="font-bold text-[#18181B]">{formatCurrency(stats.total)}</p>
                            <p className="text-[10px] text-[#52525B]">{stats.count} lanç.</p>
                          </div>
                        ) : (
                          <span className="text-[#A1A1AA]">R$ 0,00</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(supplier)}
                            aria-label={`Editar ${supplier.name}`}
                            className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#EFECE6] hover:text-[#18181B]"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remover "${supplier.name}" da agenda da obra?`)) {
                                onDeleteSupplier(supplier.id);
                              }
                            }}
                            aria-label={`Excluir ${supplier.name}`}
                            className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSupplier ? "Editar Contato" : "Novo Fornecedor / Profissional"}
        description="Dados de contato, chave PIX e condições comerciais."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="block text-xs font-medium text-[#52525B]">Nome *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Depósito São Jorge ou João Pedreiro"
                className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[#52525B]">Tipo *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupplierCategory)}
                className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              >
                {Object.entries(SUPPLIER_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#52525B]">
                Telefone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52525B]">Chave PIX</label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder="CPF, CNPJ, e-mail ou telefone"
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Política de frete, desconto à vista, nome do vendedor..."
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E4E2DD] pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-[#E4E2DD] px-4 py-2 text-xs font-semibold text-[#52525B] hover:bg-[#F7F6F2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              {editingSupplier ? "Salvar alterações" : "Salvar contato"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
