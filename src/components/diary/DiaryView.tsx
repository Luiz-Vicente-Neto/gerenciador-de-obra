"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Camera,
  Cloud,
  CloudRain,
  CloudSun,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ResolvedPhoto } from "@/components/ui/ResolvedPhoto";
import { calculateDiarySummary, collectGalleryPhotos } from "@/lib/domain/diary";
import { formatVisitDatePT } from "@/lib/domain/overview";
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
      setError("Diga o principal do dia e o que foi feito.");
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
    <div className="flex flex-col gap-7 text-[15px] leading-normal text-[#1C1B19]">
      {/* Cabeçalho */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.025em] sm:text-[38px]">
            Diário da obra
          </h1>
          <p className="text-[#3F3C37]">
            {summary.totalLogs === 0
              ? "Nenhuma visita registrada ainda."
              : `${summary.totalLogs} ${summary.totalLogs === 1 ? "visita registrada" : "visitas registradas"} · ${
                  summary.openIssuesCount === 0
                    ? "nenhuma pendência aberta"
                    : `${summary.openIssuesCount} ${summary.openIssuesCount === 1 ? "pendência aberta" : "pendências abertas"}`
                }`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#C2410C] px-5 text-[15px] font-semibold text-white transition hover:bg-[#9A3412]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Registrar visita de hoje
        </button>
      </header>

      {/* Visitas ou fotos, e os filtros */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="grid grid-cols-2 overflow-hidden rounded-md border border-[#1C1B19]">
            <button
              type="button"
              aria-pressed={subView === "timeline"}
              onClick={() => setSubView("timeline")}
              className={`min-h-11 px-4 text-[15px] transition ${
                subView === "timeline"
                  ? "bg-[#1C1B19] font-semibold text-[#F7F6F2]"
                  : "font-medium hover:bg-[#E2DED3]/60"
              }`}
            >
              Visitas ({filteredLogs.length})
            </button>
            <button
              type="button"
              aria-pressed={subView === "gallery"}
              onClick={() => setSubView("gallery")}
              className={`min-h-11 border-l border-[#1C1B19] px-4 text-[15px] transition ${
                subView === "gallery"
                  ? "bg-[#1C1B19] font-semibold text-[#F7F6F2]"
                  : "font-medium hover:bg-[#E2DED3]/60"
              }`}
            >
              Fotos ({galleryPhotos.length})
            </button>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={onlyOpenIssues}
              onChange={(e) => setOnlyOpenIssues(e.target.checked)}
              className="h-[18px] w-[18px] accent-[#C2410C]"
            />
            Só visitas com pendência aberta
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534E]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar no diário"
              placeholder="Buscar por visita, anotação ou pendência"
              className="min-h-11 w-full rounded-md border border-[#BDB8AC] bg-white pr-3 pl-10 text-[15px] outline-none focus:border-[#1C1B19]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              aria-label="Filtrar diário por etapa"
              className="min-h-11 w-full rounded-md border border-[#BDB8AC] bg-white px-3 text-[15px] outline-none focus:border-[#1C1B19]"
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

      {/* Visitas, da mais recente para a mais antiga */}
      {subView === "timeline" ? (
        filteredLogs.length === 0 ? (
          <div className="flex max-w-xl flex-col items-start gap-3 border-t-2 border-[#1C1B19] pt-5">
            <p className="text-[17px] font-semibold">
              {logs.length === 0
                ? "O diário começa na sua próxima ida à obra."
                : "Nenhuma visita bate com essa busca."}
            </p>
            <p className="text-pretty text-[#3F3C37]">
              {logs.length === 0
                ? "Em cada visita, anote o que foi feito, tire fotos e liste o que ficou para resolver. Daqui a uns meses, é aqui que você confere o que foi combinado."
                : "Tente outra palavra ou volte para todas as etapas."}
            </p>
          </div>
        ) : (
          <div className="flex max-w-3xl flex-col gap-9">
            {filteredLogs.map((log, index) => {
              const phaseName = log.phaseId
                ? (phaseMap.get(log.phaseId) ?? "Sem etapa")
                : "Geral da obra";

              return (
                <article
                  key={log.id}
                  className={`flex flex-col gap-3 pt-5 ${
                    index === 0 ? "border-t-2 border-[#1C1B19]" : "border-t border-[#BDB8AC]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
                      <span className="font-display text-[19px] font-semibold">
                        {formatVisitDatePT(log.logDate)}
                      </span>
                      <span className="text-sm text-[#57534E]">
                        {WEATHER_LABELS[log.weather].toLowerCase()}
                        {log.workersCount > 0 &&
                          ` · ${log.workersCount} ${log.workersCount === 1 ? "pessoa" : "pessoas"}`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Excluir o registro "${log.title}"?`)) {
                          onDeleteLog(log.id);
                        }
                      }}
                      aria-label={`Excluir ${log.title}`}
                      className="-mt-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#57534E] transition hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  {log.photos.length > 0 && (
                    <div
                      className={`grid gap-1.5 ${
                        log.photos.length === 1
                          ? "grid-cols-1"
                          : log.photos.length === 2
                            ? "grid-cols-2"
                            : "grid-cols-2 sm:grid-cols-3"
                      }`}
                    >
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
                          className="group flex flex-col gap-1 text-left"
                        >
                          <ResolvedPhoto
                            urlOrPath={photo.url}
                            alt={photo.caption || log.title}
                            onResolve={onResolvePhotoUrl}
                            className={`w-full rounded object-cover transition group-hover:opacity-90 ${
                              log.photos.length === 1 ? "h-56 sm:h-72" : "h-36 sm:h-44"
                            }`}
                          />
                          {photo.caption && (
                            <span className="text-[13px] text-[#57534E]">{photo.caption}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-1">
                    <h2 className="font-sans text-[17px] leading-snug font-semibold tracking-normal">
                      {log.title}
                    </h2>
                    <span className="text-sm text-[#57534E]">{phaseName}</span>
                  </div>

                  <p className="text-pretty text-[#3F3C37]">{log.summary}</p>

                  {log.pendingIssues.length > 0 ? (
                    <div className="flex flex-col">
                      {log.pendingIssues.map((issue) => (
                        <label
                          key={issue.id}
                          className="flex min-h-11 cursor-pointer items-start gap-3 py-2"
                        >
                          <input
                            type="checkbox"
                            checked={issue.resolved}
                            onChange={() => onToggleIssue(log.id, issue.id, !issue.resolved)}
                            className="mt-0.5 h-5 w-5 shrink-0 accent-[#C2410C]"
                          />
                          <span className={issue.resolved ? "text-[#57534E] line-through" : ""}>
                            {issue.text}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <span className="text-sm text-[#57534E]">Nada pendente desta visita.</span>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : galleryPhotos.length === 0 ? (
        <div className="flex max-w-xl flex-col gap-2 border-t-2 border-[#1C1B19] pt-5">
          <p className="text-[17px] font-semibold">Nenhuma foto por aqui ainda.</p>
          <p className="text-[#3F3C37]">As fotos de cada visita aparecem aqui, separadas por etapa.</p>
        </div>
      ) : (
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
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
              className="group flex flex-col gap-1.5 text-left"
            >
              <ResolvedPhoto
                urlOrPath={item.url}
                alt={item.caption}
                onResolve={onResolvePhotoUrl}
                className="h-48 w-full rounded object-cover transition group-hover:opacity-90"
              />
              <span className="leading-snug font-semibold">{item.caption}</span>
              <span className="text-sm text-[#57534E]">
                {formatVisitDatePT(item.logDate)} · {item.phaseName}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Modal Novo Registro */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar visita"
        description="O que foi feito, quem estava lá, fotos e o que ficou para resolver."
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
              <label className="block text-xs font-medium text-[#52525B]">Pessoas na obra</label>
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
            <span className="block text-xs font-medium text-[#52525B]">Como estava o tempo?</span>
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
            <label className="block text-xs font-medium text-[#52525B]">O principal do dia *</label>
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
            <label className="block text-xs font-medium text-[#52525B]">O que foi feito? *</label>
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
              Ficou algo para resolver? (opcional)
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
              className="inline-flex items-center gap-2 rounded-md bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />}
              Guardar visita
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
