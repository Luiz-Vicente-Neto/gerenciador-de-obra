import type { DailyLog, DiarySummary, GalleryPhotoItem, Phase } from "@/types/obra";

/**
 * Calcula os indicadores consolidados do Diário de Obra (registros, fotos e pendências).
 */
export function calculateDiarySummary(logs: DailyLog[]): DiarySummary {
  let totalPhotos = 0;
  let openIssuesCount = 0;
  let resolvedIssuesCount = 0;

  for (const log of logs) {
    totalPhotos += log.photos.length;
    for (const issue of log.pendingIssues) {
      if (issue.resolved) {
        resolvedIssuesCount += 1;
      } else {
        openIssuesCount += 1;
      }
    }
  }

  return {
    totalLogs: logs.length,
    totalPhotos,
    openIssuesCount,
    resolvedIssuesCount,
  };
}

/**
 * Extrai todas as fotos dos registros do diário em ordem cronológica decrescente para a galeria.
 */
export function collectGalleryPhotos(logs: DailyLog[], phases: Phase[]): GalleryPhotoItem[] {
  const phaseMap = new Map(phases.map((p) => [p.id, p.name]));
  const items: GalleryPhotoItem[] = [];

  const sortedLogs = [...logs].sort((a, b) => b.logDate.localeCompare(a.logDate));

  for (const log of sortedLogs) {
    const phaseName = log.phaseId ? (phaseMap.get(log.phaseId) ?? "Sem fase") : "Geral da obra";
    for (const photo of log.photos) {
      items.push({
        photoId: photo.id,
        logId: log.id,
        logDate: log.logDate,
        logTitle: log.title,
        phaseName,
        url: photo.url,
        caption: photo.caption || log.title,
      });
    }
  }

  return items;
}

/**
 * Valida formato básico de e-mail para envio de convite colaborativo.
 */
export function isValidInviteEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}
