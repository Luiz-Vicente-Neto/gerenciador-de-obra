"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  Loader2,
  Package,
  Play,
  ReceiptText,
} from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/Badge";

interface AuthScreenProps {
  onEnterDemo: () => void;
  onAuthSuccess: () => void;
}

export function AuthScreen({ onEnterDemo, onAuthSuccess }: AuthScreenProps) {
  const supabaseReady = isSupabaseConfigured();
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabaseReady) return;

    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const supabase = getSupabaseBrowserClient();
      if (authTab === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuthSuccess();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          onAuthSuccess();
        } else {
          setInfoMessage(
            "Cadastro registrado. Confirme o link enviado ao seu e-mail para acessar."
          );
          setAuthTab("login");
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao autenticar.";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#F7F6F2] text-[#18181B] lg:grid lg:grid-cols-12">
      {/* Coluna esquerda — Prancha técnica / Especificação do sistema */}
      <section className="flex flex-col justify-between border-b border-[#E4E2DD] bg-[#EFECE6] px-6 py-8 lg:col-span-6 lg:border-r lg:border-b-0 lg:px-12 lg:py-12 xl:col-span-7">
        <div className="flex items-center justify-between border-b border-[#D6D3CD] pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#18181B] text-[#F7F6F2]">
              <Compass className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <span className="block text-base font-bold tracking-[-0.02em] text-[#18181B]">
                ObraTrack
              </span>
              <span className="font-data block text-[11px] text-[#52525B]">
                SISTEMA DE GESTÃO DE OBRA • REV. 04
              </span>
            </div>
          </div>

          <span className="font-data hidden rounded border border-[#D6D3CD] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-medium text-[#52525B] sm:inline-block">
            PWA • MOBILE &amp; DESKTOP
          </span>
        </div>

        <div className="my-10 max-w-2xl">
          <p className="font-data text-xs font-semibold tracking-wider text-[#EA580C] uppercase">
            Caderno de Controle de Canteiro
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-[#18181B] sm:text-4xl">
            Orçamento, etapas físicas, insumos e diário da construção em uma única prancha.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#52525B]">
            Projetado para leitura rápida no canteiro e fechamento de contas no escritório.
            Acompanhe previsto vs. realizado por etapa, parcelas a vencer, comparativo de cotações
            e histórico fotográfico com controle de acesso por obra.
          </p>

          {/* Grid técnico 2x2 com divisórias 1px */}
          <div className="mt-8 grid border border-[#D6D3CD] bg-white sm:grid-cols-2">
            {[
              {
                code: "01",
                icon: ReceiptText,
                title: "Controle Orçamentário",
                desc: "Previsto vs. realizado, fluxo de parcelas, anexo de notas fiscais e exportação CSV.",
              },
              {
                code: "02",
                icon: Layers,
                title: "Cronograma por Etapas",
                desc: "10 fases residenciais configuráveis com avanço físico ponderado e alerta de estouro.",
              },
              {
                code: "03",
                icon: Package,
                title: "Insumos & Cotações",
                desc: "Comparativo de fornecedores com frete, cálculo de economia e conversão direta em gasto.",
              },
              {
                code: "04",
                icon: BookOpen,
                title: "Diário & Compartilhamento",
                desc: "Registros de visita, checklist de pendências, galeria por etapa e equipe via RLS.",
              },
            ].map((item, idx) => (
              <div
                key={item.code}
                className={`p-4 ${idx % 2 === 0 ? "sm:border-r sm:border-[#E4E2DD]" : ""} ${
                  idx < 2 ? "border-b border-[#E4E2DD]" : ""
                } ${idx === 2 ? "border-b border-[#E4E2DD] sm:border-b-0" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <item.icon className="h-4 w-4 text-[#EA580C]" strokeWidth={1.75} />
                  <span className="font-data text-[11px] font-medium text-[#52525B]">
                    MOD.{item.code}
                  </span>
                </div>
                <h2 className="mt-2.5 text-sm font-semibold text-[#18181B]">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6D3CD] pt-4 text-xs text-[#52525B]">
          <span className="font-data">NEXT.JS 15 • TYPESCRIPT • POSTGRESQL RLS</span>
          <span className="font-data">MODO CLARO DE ALTO CONTRASTE</span>
        </div>
      </section>

      {/* Coluna direita — Acesso */}
      <section className="flex flex-col items-center justify-center px-5 py-10 lg:col-span-6 lg:px-10 xl:col-span-5">
        <div className="w-full max-w-md space-y-5">
          {/* Acesso Rápido — Demonstração */}
          <div className="rounded-lg border border-[#E4E2DD] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-data text-[11px] font-semibold text-[#EA580C] uppercase">
                Ambiente de Demonstração
              </span>
              <Badge variant="brand">Sem cadastro</Badge>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#18181B]">
              Abrir obra residencial de exemplo (145 m²)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
              Ambiente pré-carregado com 10 etapas, lançamentos parcelados, cotações de materiais,
              agenda de fornecedores e diário de canteiro salvos localmente.
            </p>
            <button
              type="button"
              onClick={onEnterDemo}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C2410C]"
            >
              <Play className="h-4 w-4" strokeWidth={1.75} />
              Entrar no Modo Demonstração
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Acesso Supabase */}
          <div className="rounded-lg border border-[#E4E2DD] bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#E4E2DD] pb-3.5">
              <h2 className="text-sm font-semibold text-[#18181B]">Acesso em Nuvem (Supabase)</h2>
              <Badge variant={supabaseReady ? "success" : "warning"}>
                {supabaseReady ? "Conectado" : "Não configurado"}
              </Badge>
            </div>

            {!supabaseReady ? (
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#52525B]">
                <p className="font-medium text-[#18181B]">
                  Passos para ativar persistência em nuvem:
                </p>
                <ol className="list-decimal space-y-1.5 pl-4">
                  <li>Criar projeto PostgreSQL gratuito em supabase.com.</li>
                  <li>
                    Executar as 3 migrações em{" "}
                    <code className="font-data rounded border border-[#E4E2DD] bg-[#F7F6F2] px-1 py-0.5 text-[11px] text-[#18181B]">
                      supabase/migrations/
                    </code>
                    .
                  </li>
                  <li>
                    Preencher{" "}
                    <code className="font-data rounded border border-[#E4E2DD] bg-[#F7F6F2] px-1 py-0.5 text-[11px] text-[#18181B]">
                      .env.local
                    </code>{" "}
                    com URL e chave pública.
                  </li>
                </ol>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 rounded-md border border-[#E4E2DD] bg-[#F7F6F2] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("login");
                      setErrorMessage(null);
                    }}
                    className={`rounded py-2 transition ${
                      authTab === "login"
                        ? "bg-white text-[#18181B] border border-[#E4E2DD]"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("signup");
                      setErrorMessage(null);
                    }}
                    className={`rounded py-2 transition ${
                      authTab === "signup"
                        ? "bg-white text-[#18181B] border border-[#E4E2DD]"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    Criar conta
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-[#52525B]"
                    >
                      E-mail
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nome@exemplo.com"
                      className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none transition focus:border-[#EA580C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[#52525B]"
                    >
                      Senha
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="mt-1 w-full rounded-md border border-[#E4E2DD] bg-white px-3 py-2 text-sm text-[#18181B] outline-none transition focus:border-[#EA580C]"
                    />
                  </div>

                  {errorMessage && (
                    <div className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C]">
                      {errorMessage}
                    </div>
                  )}

                  {infoMessage && (
                    <div className="rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-xs text-[#15803D]">
                      {infoMessage}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#27272A] disabled:opacity-60"
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                    {authTab === "login" ? "Acessar obra" : "Criar conta"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
