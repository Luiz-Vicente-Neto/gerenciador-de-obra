"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Circle,
  Cloud,
  CloudRain,
  CloudSun,
  HardHat,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { calculateDiarySummary, collectGalleryPhotos } from "@/lib/domain/diary";
import { WEATHER_LABELS } from "@/lib/domain/templates";
import { formatDateBR, getTodayISO } from "@/lib/utils";
import type {
  CreateDailyLogInput,
  DailyLog,
  Phase,
  WeatherCondition,
} from "@/types/obra";

interface DiaryViewProps {
  logs: DailyLog[];
  phases: Phase[];
  onCreateLog: (input: CreateDailyLogInput) => Promise<void>;
  onToggleIssue: (logId: string, issueId: string, resolved: boolean) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  onResolvePhotoUrl: (urlOrPath: string) => Promise<string | null>;
}

const WEATHER_ICONS: Record<WeatherCondition, typeof Sun> = {
  sol: Sun,
  parcial: CloudSun,
  nublado: Cloud,
  chuva: CloudRain,
};

function ResolvedPhoto({
  urlOrPath,
  alt,
  className,
  onResolve,
}: {
  urlOrPath: string;
  alt: string;
  className?: string;
  onResolve: (urlOrPath: string) => Promise<string | null>;
}) {
  const isDirect = urlOrPath.startsWith("data:") || urlOrPath.startsWith("http");
  const [src, setSrc] = useState<string | null>(isDirect ? urlOrPath : null);

  useEffect(() => {
    if (isDirect) {
      setSrc(urlOrPath);
      return;
    }
    let mounted = true;
    onResolve(urlOrPath).then((resolved) => {
      if (mounted) setSrc(resolved);
    });
    return () => {
      mounted = false;
    };
  }, [urlOrPath, isDirect, onResolve]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className ?? ""}`}
      >
        <ImageIcon className="h-5 w-5" />
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}

export function DiaryView({
  logs,
  phases,
  onCreateLog,
  onToggleIssue,
  onDeleteLog,
  onResolvePhotoUrl,
}: DiaryViewProps) {
  const [subView, setSubView] = useState<"timeline" | "gallery">("timeline");
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");
  const [onlyOpenIssues, setOnlyOpenIssues] = useState(false);

  // Lightbox de foto
  const [lightbox, setLightbox] = useState<{
    urlOrPath: string;
    caption: string;
    meta: string;
  } | null>(null);

  // Modal Novo Registro
  const [modalOpen, setModalOpen] = useState(false);
  const [logDate, setLogDate] = useState(getTodayISO());
  const [weather, setWeather] = useState<WeatherCondition>("sol");
  const [workersCount, setWorkersCount] = useState("4");
  const [phaseId, setPhaseId] = useState("");
  const [title, setTitle] = useState("");
  const [summaryText, setSummaryText] = useState("");
  const [issueDraft, setIssueDraft] = useState("");
  const [pendingIssuesList, setPendingIssuesList] = useState<string[]>([]);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p.name])), [phases]);
  const summary = useMemo(() => calculateDiarySummary(logs), [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (phaseFilter !== "all") {
        if (phaseFilter === "none" && log.phaseId !== null) return false;
        if (phaseFilter !== "none" && log.phaseId !== phaseFilter) return false;
      }
      if (onlyOpenIssues && !log.pendingIssues.some((iss) => !iss.resolved)) {
        return false;
      }
      if (!q) return true;
      const phaseName = log.phaseId ? (phaseMap.get(log.phaseId) ?? "") : "";
      const issueMatch = log.pendingIssues.some((iss) => iss.text.toLowerCase().includes(q));
      return (
        log.title.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        phaseName.toLowerCase().includes(q) ||
        issueMatch
      );
    });
  }, [logs, phaseFilter, onlyOpenIssues, search, phaseMap]);

  const galleryPhotos = useMemo(
    () => collectGalleryPhotos(filteredLogs, phases),
    [filteredLogs, phases]
  );

  function resetForm() {
    setLogDate(getTodayISO());
    setWeather("sol");
    setWorkersCount("4");
    setPhaseId("");
    setTitle("");
    setSummaryText("");
    setIssueDraft("");
    setPendingIssuesList([]);
    setPhotoFiles([]);
    setError(null);
  }

  function addIssueDraft() {
    const trimmed = issueDraft.trim();
    if (!trimmed) return;
    setPendingIssuesList((prev) => [...prev, trimmed]);
    setIssueDraft("");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !summaryText.trim()) {
      setError("Informe um título e o resumo do que aconteceu na obra.");
      return;
    }

    const finalIssues = issueDraft.trim()
      ? [...pendingIssuesList, issueDraft.trim()]
      : pendingIssuesList;

    setSaving(true);
    setError(null);
    try {
      await onCreateLog({
        phaseId: phaseId || null,
        logDate,
        weather,
        workersCount: Number(workersCount) || 0,
        title: title.trim(),
        summary: summaryText.trim(),
        pendingIssues: finalIssues,
        photoFiles,
      });
      resetForm();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar registro no diário.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-orange-700 uppercase">
            Acompanhamento de Campo
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Diário de Obra e Fotos
          </h1>
          <p className="text-sm text-slate-500">
            Documente a evolução visual, clima, equipe presente e pendências de cada visita ao
            canteiro.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Novo Registro
        </button>
      </div>

      {/* KPIs do Diário */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Registros no Diário</span>
            <BookOpen className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalLogs}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Visitas documentadas</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Fotos da Evolução</span>
            <Camera className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalPhotos}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Organizadas por data e fase</p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-amber-900">
            <span>Pendências Abertas</span>
            <AlertCircle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
            {summary.openIssuesCount}
          </p>
          <p className="mt-0.5 text-xs text-amber-800/80">Itens para resolver na obra</p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-900">
            <span>Pendências Resolvidas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {summary.resolvedIssuesCount}
          </p>
          <p className="mt-0.5 text-xs text-emerald-800/80">Conferidas e concluídas</p>
        </div>
      </div>

      {/* Sub-abas (Linha do Tempo vs Galeria) + Filtros */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubView("timeline")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                subView === "timeline"
                  ? "bg-white text-orange-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Linha do Tempo ({filteredLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView("gallery")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                subView === "gallery"
                  ? "bg-white text-orange-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Galeria de Fotos ({galleryPhotos.length})
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyOpenIssues}
              onChange={(e) => setOnlyOpenIssues(e.target.checked)}
              className="h-4 w-4 rounded accent-orange-700"
            />
            Somente com pendências abertas
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título, anotação ou pendência..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-orange-600 focus:bg-white"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              aria-label="Filtrar diário por fase"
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
        </div>
      </div>

      {/* Visualização: Linha do Tempo */}
      {subView === "timeline" ? (
        filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Nenhum registro encontrado no diário.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adicione um registro com fotos e pendências para acompanhar o histórico da casa.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredLogs.map((log) => {
              const WeatherIcon = WEATHER_ICONS[log.weather];
              const phaseName = log.phaseId
                ? (phaseMap.get(log.phaseId) ?? "Sem fase")
                : "Geral da obra";
              const openCount = log.pendingIssues.filter((i) => !i.resolved).length;

              return (
                <article
                  key={log.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand">
                          <Calendar className="h-3 w-3" />
                          {formatDateBR(log.logDate)}
                        </Badge>
                        <Badge variant="default">
                          <WeatherIcon className="h-3 w-3" />
                          {WEATHER_LABELS[log.weather]}
                        </Badge>
                        {log.workersCount > 0 && (
                          <Badge variant="default">
                            <HardHat className="h-3 w-3" />
                            {log.workersCount}{" "}
                            {log.workersCount === 1 ? "pessoa em obra" : "pessoas em obra"}
                          </Badge>
                        )}
                        <span className="text-xs font-medium text-slate-500">• {phaseName}</span>
                        {openCount > 0 && (
                          <Badge variant="warning">
                            {openCount} {openCount === 1 ? "pendência" : "pendências"}
                          </Badge>
                        )}
                      </div>

                      <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                        {log.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Excluir o registro "${log.title}" do diário?`)) {
                          onDeleteLog(log.id);
                        }
                      }}
                      aria-label={`Excluir ${log.title}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{log.summary}</p>

                  {/* Checklist de Pendências */}
                  {log.pendingIssues.length > 0 && (
                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <p className="mb-2 text-xs font-semibold text-slate-700">
                        Pendências e conferências desta visita
                      </p>
                      <ul className="space-y-1.5">
                        {log.pendingIssues.map((issue) => (
                          <li key={issue.id}>
                            <button
                              type="button"
                              onClick={() => onToggleIssue(log.id, issue.id, !issue.resolved)}
                              className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-white ${
                                issue.resolved ? "text-slate-400 line-through" : "text-slate-800"
                              }`}
                            >
                              {issue.resolved ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                              )}
                              <span>{issue.text}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Miniaturas de fotos */}
                  {log.photos.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {log.photos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() =>
                            setLightbox({
                              urlOrPath: photo.url,
                              caption: photo.caption || log.title,
                              meta: `${formatDateBR(log.logDate)} • ${phaseName}`,
                            })
                          }
                          className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left"
                        >
                          <ResolvedPhoto
                            urlOrPath={photo.url}
                            alt={photo.caption || log.title}
                            onResolve={onResolvePhotoUrl}
                            className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 to-transparent px-2.5 py-2">
                            <p className="truncate text-[11px] font-medium text-white">
                              {photo.caption}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : /* Visualização: Galeria de Fotos */
      galleryPhotos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Camera className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Nenhuma foto registrada para os filtros atuais.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {galleryPhotos.map((item) => (
            <button
              key={`${item.logId}-${item.photoId}`}
              type="button"
              onClick={() =>
                setLightbox({
                  urlOrPath: item.url,
                  caption: item.caption,
                  meta: `${formatDateBR(item.logDate)} • ${item.phaseName}`,
                })
              }
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition hover:border-orange-300"
            >
              <div className="overflow-hidden bg-slate-100">
                <ResolvedPhoto
                  urlOrPath={item.url}
                  alt={item.caption}
                  onResolve={onResolvePhotoUrl}
                  className="h-48 w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-orange-700">
                    {formatDateBR(item.logDate)}
                  </span>
                  <span className="truncate">{item.phaseName}</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Modal Novo Registro do Diário */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Novo Registro no Diário de Obra"
        description="Anote o andamento do dia, pendências encontradas e adicione fotos da evolução."
        maxWidthClassName="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-700">Data *</label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-600"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700">Fase da obra</label>
              <select
                value={phaseId}
                onChange={(e) => setPhaseId(e.target.value)}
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

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700">Equipe (pessoas)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={workersCount}
                onChange={(e) => setWorkersCount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm tabular-nums outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {/* Clima */}
          <div>
            <span className="block text-xs font-medium text-slate-700">Clima no canteiro</span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(Object.keys(WEATHER_LABELS) as WeatherCondition[]).map((key) => {
                const Icon = WEATHER_ICONS[key];
                const selected = weather === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setWeather(key)}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-xs font-medium transition ${
                      selected
                        ? "border-orange-400 bg-orange-50 text-orange-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {WEATHER_LABELS[key]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Título do registro *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Concretagem da laje ou Início do reboco interno"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Resumo do que foi executado *
            </label>
            <textarea
              rows={3}
              required
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="Descreva os avanços do dia, materiais recebidos ou decisões tomadas com o mestre de obras..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>

          {/* Pendências dinâmicas */}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Pendências / Checklist da visita (opcional)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={issueDraft}
                onChange={(e) => setIssueDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addIssueDraft();
                  }
                }}
                placeholder="Ex.: Conferir altura dos pontos de tomada da cozinha"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-orange-600"
              />
              <button
                type="button"
                onClick={addIssueDraft}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Adicionar
              </button>
            </div>

            {pendingIssuesList.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {pendingIssuesList.map((text, idx) => (
                  <li
                    key={`${text}-${idx}`}
                    className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
                  >
                    <span>{text}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingIssuesList((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-amber-700 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Upload de fotos */}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Fotos da obra (opcional)
            </label>
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 transition hover:border-orange-500 hover:bg-orange-50/40 hover:text-orange-800">
              <Camera className="h-4 w-4" />
              Tirar foto ou selecionar imagens da galeria
              <input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length > 0) {
                    setPhotoFiles((prev) => [...prev, ...files]);
                  }
                }}
              />
            </label>

            {photoFiles.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {photoFiles.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-900"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="max-w-[160px] truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-emerald-700 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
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
              Salvar no Diário
            </button>
          </div>
        </form>
      </Modal>

      {/* Lightbox de Foto */}
      <Modal
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.caption ?? "Foto da Obra"}
        description={lightbox?.meta}
        maxWidthClassName="max-w-4xl"
      >
        {lightbox && (
          <ResolvedPhoto
            urlOrPath={lightbox.urlOrPath}
            alt={lightbox.caption}
            onResolve={onResolvePhotoUrl}
            className="mx-auto max-h-[72vh] w-full rounded-xl border border-slate-200 object-contain"
          />
        )}
      </Modal>
    </div>
  );
}
