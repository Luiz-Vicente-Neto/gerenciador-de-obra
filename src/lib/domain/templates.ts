import type {
  ExpenseCategory,
  MaterialStatus,
  MemberRole,
  PaymentMethod,
  PhaseStatus,
  SupplierCategory,
  WeatherCondition,
} from "@/types/obra";

export const WEATHER_LABELS: Record<WeatherCondition, string> = {
  sol: "Ensolarado",
  parcial: "Parc. nublado",
  nublado: "Nublado",
  chuva: "Chuvoso",
};

export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Proprietário",
  editor: "Editor",
  viewer: "Visualizador",
};

export const SUPPLIER_CATEGORY_LABELS: Record<SupplierCategory, string> = {
  material: "Depósito / Materiais",
  mao_de_obra: "Mão de Obra",
  servico: "Serviços / Projetos",
};

export const MATERIAL_STATUS_LABELS: Record<MaterialStatus, string> = {
  a_comprar: "A comprar",
  cotado: "Cotado",
  comprado: "Comprado",
  entregue: "Entregue",
};

export const COMMON_MATERIAL_UNITS = [
  "un",
  "m²",
  "m³",
  "m",
  "saco",
  "kg",
  "cx",
  "lata",
  "rolo",
  "barra",
  "milheiro",
  "kit",
] as const;

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  material: "Material",
  mao_de_obra: "Mão de Obra",
  taxas_projeto: "Projeto e Taxas",
  equipamento: "Equipamentos",
  outros: "Outros",
};

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  material: "#EA580C",
  mao_de_obra: "#15803D",
  taxas_projeto: "#D97706",
  equipamento: "#52525B",
  outros: "#A1A1AA",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  cartao: "Cartão",
  boleto: "Boleto",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
};

export const PHASE_STATUS_LABELS: Record<PhaseStatus, string> = {
  nao_iniciada: "Não iniciada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};

export interface DefaultPhaseTemplate {
  name: string;
  description: string;
  budgetShare: number;
}

/**
 * Template residencial padrão baseado na distribuição média (SINAPI/CUB)
 * de uma construção unifamiliar de padrão médio.
 */
export const DEFAULT_RESIDENTIAL_PHASES: DefaultPhaseTemplate[] = [
  {
    name: "Projeto, Terreno e Documentação",
    description: "Projetos arquitetônico/estrutural, alvará, ART/RRT e limpeza do lote.",
    budgetShare: 0.06,
  },
  {
    name: "Infraestrutura e Fundação",
    description: "Escavação, brocas, sapatas, baldrames e impermeabilização inicial.",
    budgetShare: 0.1,
  },
  {
    name: "Estrutura (Pilares, Vigas e Laje)",
    description: "Ferragem, formas, concreto usinado e montagem das lajes.",
    budgetShare: 0.16,
  },
  {
    name: "Alvenaria e Vedação",
    description: "Blocos/tijolos, argamassa de assentamento, vergas e contravergas.",
    budgetShare: 0.12,
  },
  {
    name: "Cobertura e Telhado",
    description: "Madeiramento ou estrutura metálica, telhas, calhas e rufos.",
    budgetShare: 0.08,
  },
  {
    name: "Instalações Elétricas e Hidráulicas",
    description: "Conduítes, fiação, quadros, tubulações de água fria/quente e esgoto.",
    budgetShare: 0.11,
  },
  {
    name: "Reboco, Contrapiso e Revestimentos",
    description: "Chapisco, emboço, contrapiso, pisos, porcelanatos e azulejos.",
    budgetShare: 0.15,
  },
  {
    name: "Esquadrias, Portas e Vidros",
    description: "Janelas, portas internas e externas, box e fechaduras.",
    budgetShare: 0.09,
  },
  {
    name: "Pintura e Acabamentos Finais",
    description: "Massa corrida, tintas, louças, metais, luminárias e tomadas.",
    budgetShare: 0.08,
  },
  {
    name: "Área Externa, Muros e Limpeza",
    description: "Muros, calçadas, portão, paisagismo e limpeza pós-obra.",
    budgetShare: 0.05,
  },
];
