"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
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
        className={`flex items-center justify-center bg-[#EFECE6] text-[#52525B] ${className ?? ""}`}
      >
        <ImageIcon className="h-5 w-5" strokeWidth={1.75} />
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

  const [lightbox, setLightbox] = useState<{
    urlOrPath: string;
    caption: string;
    meta: string;
  } | null>(null);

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
      setError("Informe título e resumo das atividades executadas.");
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
      setError(err instanceof Error ? err.message : "Erro ao salvar registro.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 border-b border-[#E4E2DD] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#18181B]">
            Diário de Obra e Fotos
          </h1>
          <p className="mt-1 text-xs text-[#52525B]">
            Registro cronológico de clima, efetivo em obra, pendências técnicas e fotos por etapa.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Novo Registro
        </button>
      </div>

      {/* Faixa de 4 indicadores — rótulos padronizados */}
      <section className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#E4E2DD] bg-white xl:grid-cols-4">
        <div className="border-r border-b border-[#E4E2DD] p-4 xl:border-b-0">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Registros
          </span>
          <p className="font-data mt-1.5 text-2xl font-bold text-[#18181B]">{summary.totalLogs}</p>
        </div>
        <div className="border-b border-[#E4E2DD] p-4 xl:border-r xl:border-b-0">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Fotos arquivadas
          </span>
          <p className="font-data mt-1.5 text-2xl font-bold text-[#18181B]">{summary.totalPhotos}</p>
        </div>
        <div className="border-r border-[#E4E2DD] p-4">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Pendências abertas
          </span>
          <p className="font-data mt-1.5 text-2xl font-bold text-[#B45309]">
            {summary.openIssuesCount}
          </p>
        </div>
        <div className="p-4">
          <span className="font-data text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
            Pendências resolvidas
          </span>
          <p className="font-data mt-1.5 text-2xl font-bold text-[#15803D]">
            {summary.resolvedIssuesCount}
          </p>
        </div>
      </section>

      {/* Bloco principal único: Controles + Linha do Tempo / Galeria */}
      <div className="overflow-hidden rounded-lg border border-[#E4E2DD] bg-white">
        <div className="space-y-3 border-b border-[#E4E2DD] p-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-md border border-[#E4E2DD] bg-[#F7F6F2] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSubView("timeline")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                  subView === "timeline"
                    ? "border border-[#E4E2DD] bg-white text-[#EA580C]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                Linha do Tempo ({filteredLogs.length})
              </button>
              <button
                type="button"
                onClick={() => setSubView("gallery")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                  subView === "gallery"
                    ? "border border-[#E4E2DD] bg-white text-[#EA580C]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                Galeria ({galleryPhotos.length})
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#18181B]">
              <input
                type="checkbox"
                checked={onlyOpenIssues}
                onChange={(e) => setOnlyOpenIssues(e.target.checked)}
                className="h-4 w-4 rounded accent-[#EA580C]"
              />
              Somente pendências em aberto
            </label>
          </div>

          <div className="grid gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-8">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar registro, anotação ou pendência..."
                className="w-full rounded-md border border-[#E4E2DD] bg-[#F7F6F2] py-1.5 pr-3 pl-8 text-xs text-[#18181B] outline-none focus:border-[#EA580C] focus:bg-white"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
                aria-label="Filtrar diário por etapa"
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
          </div>
        </div>

        {/* Linha do tempo */}
        {subView === "timeline" ? (
          filteredLogs.length === 0 ? (
            <div className="p-10 text-center">
              <BookOpen className="mx-auto h-6 w-6 text-[#52525B]" strokeWidth={1.75} />
              <p className="mt-2 text-sm font-semibold text-[#18181B]">
                Nenhum registro no diário para os filtros atuais.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E2DD]">
              {filteredLogs.map((log) => {
                const WeatherIcon = WEATHER_ICONS[log.weather];
                const phaseName = log.phaseId
                  ? (phaseMap.get(log.phaseId) ?? "Sem etapa")
                  : "Geral da obra";
                const openCount = log.pendingIssues.filter((i) => !i.resolved).length;

                return (
                  <article key={log.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#52525B]">
                          <span className="font-data inline-flex items-center gap-1 font-semibold text-[#EA580C]">
                            <Calendar className="h-3 w-3" strokeWidth={1.75} />
                            {formatDateBR(log.logDate)}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <WeatherIcon className="h-3 w-3" strokeWidth={1.75} />
                            {WEATHER_LABELS[log.weather]}
                          </span>
                          {log.workersCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="font-data inline-flex items-center gap-1">
                                <HardHat className="h-3 w-3" strokeWidth={1.75} />
                                {log.workersCount} em obra
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span className="font-medium text-[#18181B]">{phaseName}</span>
                          {openCount > 0 && (
                            <Badge variant="warning">{openCount} pendência(s)</Badge>
                          )}
                        </div>

                        <h2 className="text-base font-semibold text-[#18181B]">{log.title}</h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Excluir o registro "${log.title}"?`)) {
                            onDeleteLog(log.id);
                          }
                        }}
                        aria-label={`Excluir ${log.title}`}
                        className="rounded-md p-1.5 text-[#52525B] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#52525B]">{log.summary}</p>

                    {log.pendingIssues.length > 0 && (
                      <div className="mt-3.5 border-t border-[#E4E2DD] pt-3">
                        <p className="font-data mb-1.5 text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                          Pendências da visita
                        </p>
                        <ul className="divide-y divide-[#E4E2DD]">
                          {log.pendingIssues.map((issue) => (
                            <li key={issue.id}>
                              <button
                                type="button"
                                onClick={() => onToggleIssue(log.id, issue.id, !issue.resolved)}
                                className={`flex w-full items-start gap-2 py-1.5 text-left text-xs transition ${
                                  issue.resolved
                                    ? "text-[#A1A1AA] line-through"
                                    : "text-[#18181B] hover:text-[#EA580C]"
                                }`}
                              >
                                {issue.resolved ? (
                                  <CheckCircle2
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]"
                                    strokeWidth={1.75}
                                  />
                                ) : (
                                  <Circle
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]"
                                    strokeWidth={1.75}
                                  />
                                )}
                                <span>{issue.text}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {log.photos.length > 0 && (
                      <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-[#E4E2DD] pt-3.5 sm:grid-cols-3 md:grid-cols-4">
                        {log.photos.map((photo) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() =>
                              setLightbox({
                                urlOrPath: photo.url,
                                caption: photo.caption || log.title,
                                meta: `${formatDateBR(log.logDate)} · ${phaseName}`,
                              })
                            }
                            className="group overflow-hidden rounded-md text-left"
                          >
                            <ResolvedPhoto
                              urlOrPath={photo.url}
                              alt={photo.caption || log.title}
                              onResolve={onResolvePhotoUrl}
                              className="h-28 w-full rounded-md object-cover transition group-hover:opacity-90"
                            />
                            <p className="mt-1 truncate text-[11px] font-medium text-[#52525B] group-hover:text-[#18181B]">
                              {photo.caption}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : galleryPhotos.length === 0 ? (
          <div className="p-10 text-center">
            <Camera className="mx-auto h-6 w-6 text-[#52525B]" strokeWidth={1.75} />
            <p className="mt-2 text-sm font-semibold text-[#18181B]">
              Nenhuma foto encontrada para os filtros atuais.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {galleryPhotos.map((item) => (
              <button
                key={`${item.logId}-${item.photoId}`}
                type="button"
                onClick={() =>
                  setLightbox({
                    urlOrPath: item.url,
                    caption: item.caption,
                    meta: `${formatDateBR(item.logDate)} · ${item.phaseName}`,
                  })
                }
                className="group text-left"
              >
                <ResolvedPhoto
                  urlOrPath={item.url}
                  alt={item.caption}
                  onResolve={onResolvePhotoUrl}
                  className="h-44 w-full rounded-md object-cover transition group-hover:opacity-90"
                />
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold text-[#18181B] group-hover:text-[#EA580C]">
                    {item.caption}
                  </span>
                  <span className="font-data shrink-0 text-[#52525B]">
                    {formatDateBR(item.logDate)}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#52525B]">{item.phaseName}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Modal Novo Registro */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Novo Registro no Diário"
        description="Registre atividades, efetivo, pendências e fotos da visita."
        maxWidthClassName="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[#52525B]">Data *</label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-2.5 py-2 text-xs text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[#52525B]">Etapa da obra</label>
              <select
                value={phaseId}
                onChange={(e) => setPhaseId(e.target.value)}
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

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#52525B]">Efetivo</label>
              <input
                type="number"
                min="0"
                max="100"
                value={workersCount}
                onChange={(e) => setWorkersCount(e.target.value)}
                className="font-data mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#52525B]">Condição climática</span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(Object.keys(WEATHER_LABELS) as WeatherCondition[]).map((key) => {
                const Icon = WEATHER_ICONS[key];
                const selected = weather === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setWeather(key)}
                    className={`flex flex-col items-center gap-1 rounded-md border py-2 text-[11px] font-medium transition ${
                      selected
                        ? "border-[#EA580C] bg-[#FFF7ED] text-[#EA580C]"
                        : "border-[#E4E2DD] bg-white text-[#52525B] hover:bg-[#F7F6F2]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                    {WEATHER_LABELS[key]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Título *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Concretagem da laje ou Início do reboco interno"
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Resumo técnico *</label>
            <textarea
              rows={3}
              required
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="Atividades executadas, medições conferidas e entregas recebidas..."
              className="mt-1 w-full rounded-md border border-[#E4E2DD] px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">
              Pendências de campo (opcional)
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
                placeholder="Ex.: Conferir altura dos pontos elétricos da bancada"
                className="flex-1 rounded-md border border-[#E4E2DD] px-3 py-1.5 text-sm text-[#18181B] outline-none focus:border-[#EA580C]"
              />
              <button
                type="button"
                onClick={addIssueDraft}
                className="rounded-md border border-[#E4E2DD] bg-[#EFECE6] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#E4E2DD]"
              >
                Incluir
              </button>
            </div>

            {pendingIssuesList.length > 0 && (
              <ul className="mt-2 space-y-1">
                {pendingIssuesList.map((text, idx) => (
                  <li
                    key={`${text}-${idx}`}
                    className="flex items-center justify-between rounded border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1.5 text-xs text-[#B45309]"
                  >
                    <span>{text}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingIssuesList((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="hover:text-[#B91C1C]"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52525B]">Fotos (opcional)</label>
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#D6D3CD] bg-[#F7F6F2] px-4 py-2.5 text-xs font-medium text-[#52525B] transition hover:border-[#EA580C] hover:text-[#18181B]">
              <Camera className="h-4 w-4" strokeWidth={1.75} />
              Fotografar ou selecionar imagens
              <input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length > 0) setPhotoFiles((prev) => [...prev, ...files]);
                }}
              />
            </label>

            {photoFiles.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {photoFiles.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-1 text-[11px] text-[#15803D]"
                  >
                    <ImageIcon className="h-3 w-3" strokeWidth={1.75} />
                    <span className="font-data max-w-[150px] truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <X className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                  </span>
                ))}
              </div>
            )}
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
              Salvar registro
            </button>
          </div>
        </form>
      </Modal>

      {/* Lightbox */}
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
            className="mx-auto max-h-[72vh] w-full rounded-md border border-[#E4E2DD] object-contain"
          />
        )}
      </Modal>
    </div>
  );
}
