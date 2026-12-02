"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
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

  // Modal Criar / Editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SupplierCategory>("material");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Total gasto por fornecedor (comparação case-insensitive com o extrato financeiro)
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
      // Fallback silencioso caso o navegador restrinja clipboard fora de HTTPS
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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Agenda da Obra
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Fornecedores e Mão de Obra
          </h1>
          <p className="text-sm text-slate-500">
            Centralize telefones, WhatsApp, chaves PIX e acompanhe quanto já foi pago a cada
            parceiro.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Novo Contato
        </button>
      </div>

      {/* Filtros e busca */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, telefone, chave PIX ou observação..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-orange-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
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
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === option.id
                    ? "bg-orange-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grade de fornecedores */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Nenhum fornecedor ou profissional encontrado.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cadastre depósitos, pedreiros, eletricistas e arquitetos para ter WhatsApp e PIX sempre
            à mão.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((supplier) => {
            const stats = spentBySupplierName.get(supplier.name.trim().toLowerCase());
            const whatsappUrl = buildWhatsAppUrl(
              supplier.phone,
              `Olá ${supplier.name}, tudo bem? Estou entrando em contato sobre a nossa obra.`
            );

            return (
              <article
                key={supplier.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Badge variant={CATEGORY_BADGE_VARIANT[supplier.category]}>
                        {SUPPLIER_CATEGORY_LABELS[supplier.category]}
                      </Badge>
                      <h2 className="mt-2 text-base font-semibold text-slate-900">
                        {supplier.name}
                      </h2>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(supplier)}
                        aria-label={`Editar ${supplier.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover "${supplier.name}" da agenda da obra?`)) {
                            onDeleteSupplier(supplier.id);
                          }
                        }}
                        aria-label={`Excluir ${supplier.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Telefone / WhatsApp e PIX */}
                  <div className="mt-4 space-y-2">
                    {supplier.phone && (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                        <span className="flex items-center gap-2 text-slate-700">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-medium">{supplier.phone}</span>
                        </span>
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp
                          </a>
                        )}
                      </div>
                    )}

                    {supplier.pixKey && (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                        <span className="flex min-w-0 items-center gap-2 text-slate-700">
                          <KeyRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate font-mono text-[11px]">{supplier.pixKey}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyPix(supplier)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-800"
                        >
                          {copiedId === supplier.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copiar PIX
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {supplier.notes && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">{supplier.notes}</p>
                  )}
                </div>

                {/* Resumo financeiro com este parceiro */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">Total lançado no financeiro</span>
                  {stats ? (
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatCurrency(stats.total)}{" "}
                      <span className="font-normal text-slate-400">
                        ({stats.count} {stats.count === 1 ? "lanç." : "lançs."})
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-400">Nenhum gasto ainda</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Criar / Editar Fornecedor */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSupplier ? "Editar Contato" : "Novo Fornecedor / Profissional"}
        description="Guarde telefone, chave PIX e combinações comerciais em um só lugar."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="block text-xs font-medium text-slate-700">Nome *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Depósito São Jorge ou João Pedreiro"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700">Tipo *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupplierCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600"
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
              <label className="block text-xs font-medium text-slate-700">
                Telefone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Chave PIX</label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder="CPF, CNPJ, e-mail ou telefone"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Desconto à vista, nome do vendedor, valor da diária, política de frete..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-orange-600"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingSupplier ? "Salvar alterações" : "Salvar contato"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
