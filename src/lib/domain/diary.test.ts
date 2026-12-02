import { describe, expect, it } from "vitest";
import {
  calculateDiarySummary,
  collectGalleryPhotos,
  isValidInviteEmail,
} from "@/lib/domain/diary";
import type { DailyLog, Phase } from "@/types/obra";

describe("Regras do Diário de Obra e Compartilhamento", () => {
  const phases: Phase[] = [
    {
      id: "ph-4",
      projectId: "proj-1",
      name: "Alvenaria e Vedação",
      description: "",
      sortOrder: 4,
      plannedBudget: 38000,
      progressPct: 85,
      status: "em_andamento",
    },
  ];

  const logs: DailyLog[] = [
    {
      id: "log-1",
      projectId: "proj-1",
      phaseId: "ph-4",
      logDate: "2026-04-01",
      weather: "sol",
      workersCount: 4,
      title: "Levantamento das paredes da suíte",
      summary: "Concluída a fiada superior e conferido o prumo.",
      pendingIssues: [
        { id: "iss-1", text: "Definir altura da janela do banheiro", resolved: false },
        { id: "iss-2", text: "Conferir verga da porta balcão", resolved: true },
      ],
      photos: [
        { id: "p-1", url: "data:image/svg+xml;base64,AAA", caption: "Suíte principal" },
      ],
      createdAt: "2026-04-01T17:00:00Z",
    },
    {
      id: "log-2",
      projectId: "proj-1",
      phaseId: null,
      logDate: "2026-04-05",
      weather: "chuva",
      workersCount: 2,
      title: "Chuva forte à tarde — organização do canteiro",
      summary: "Protegidos os sacos de cimento sob lona.",
      pendingIssues: [
        { id: "iss-3", text: "Repor lona plástica da areia", resolved: false },
      ],
      photos: [
        { id: "p-2", url: "data:image/svg+xml;base64,BBB", caption: "Canteiro coberto" },
        { id: "p-3", url: "data:image/svg+xml;base64,CCC", caption: "Drenagem lateral" },
      ],
      createdAt: "2026-04-05T16:30:00Z",
    },
  ];

  it("calcula corretamente o resumo de registros, fotos e pendências", () => {
    const summary = calculateDiarySummary(logs);
    expect(summary.totalLogs).toBe(2);
    expect(summary.totalPhotos).toBe(3);
    expect(summary.openIssuesCount).toBe(2);
    expect(summary.resolvedIssuesCount).toBe(1);
  });

  it("extrai a galeria de fotos ordenada da data mais recente para a mais antiga", () => {
    const gallery = collectGalleryPhotos(logs, phases);
    expect(gallery).toHaveLength(3);
    expect(gallery[0].photoId).toBe("p-2");
    expect(gallery[0].phaseName).toBe("Geral da obra");
    expect(gallery[2].photoId).toBe("p-1");
    expect(gallery[2].phaseName).toBe("Alvenaria e Vedação");
  });

  it("valida e-mails de convite corretamente", () => {
    expect(isValidInviteEmail("arquiteta@studio.com.br")).toBe(true);
    expect(isValidInviteEmail("invalido@")).toBe(false);
    expect(isValidInviteEmail("sem-arroba.com")).toBe(false);
  });
});
