"use client";

import { useState, type FormEvent } from "react";
import {
  Camera,
  CheckCircle2,
  HardHat,
  Layers,
  Loader2,
  PlayCircle,
  ShieldCheck,
  Wallet,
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
            "Conta criada! Confira seu e-mail para confirmar o cadastro e depois faça login."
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
    <div className="min-h-dvh bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Painel editorial / apresentação */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-slate-900 px-6 py-10 text-white lg:col-span-6 lg:px-12 lg:py-14 xl:col-span-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-orange-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-600 shadow-lg shadow-orange-950/40">
            <HardHat className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">ObraTrack</span>
            <p className="text-xs text-slate-400">Gerenciador de Obra Residencial</p>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-xl">
          <Badge variant="brand" className="mb-4 border-orange-500/40 bg-orange-500/15 text-orange-200">
            PWA instalável • Celular &amp; Desktop
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Controle cada centavo e cada fase da construção da sua casa.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Registre compras direto no canteiro de obras, fotografe notas fiscais, acompanhe
            parcelas a vencer e compare o orçamento previsto com o realizado em tempo real.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Wallet,
                title: "Previsto vs. Realizado",
                desc: "Saiba na hora quanto já foi pago, o que falta pagar e onde o orçamento está estourando.",
              },
              {
                icon: Camera,
                title: "Recibos no Canteiro",
                desc: "Anexe fotos de notas fiscais e comprovantes PIX direto pela câmera do celular.",
              },
              {
                icon: Layers,
                title: "Fases da Construção",
                desc: "Template residencial com 10 etapas editáveis e acompanhamento percentual do avanço.",
              },
              {
                icon: ShieldCheck,
                title: "Nuvem com Supabase RLS",
                desc: "Dados protegidos no PostgreSQL com backup automático e pronto para compartilhar.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <item.icon className="mb-2 h-5 w-5 text-orange-400" />
                <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Exportação para Excel (CSV)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Controle de Parcelamentos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Código aberto em Next.js + Supabase
          </span>
        </div>
      </section>

      {/* Painel de acesso */}
      <section className="flex flex-col items-center justify-center px-5 py-10 lg:col-span-6 lg:px-10 xl:col-span-5">
        <div className="w-full max-w-md space-y-6">
          {/* Card Modo Demonstração */}
          <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50/70 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-orange-950">
                  Quer testar agora sem criar conta?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-orange-900/80">
                  Explore uma obra residencial completa já populada com fases, gastos, parcelas e
                  gráficos. Todas as alterações ficam salvas localmente no seu navegador.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-800 active:scale-[0.99]"
            >
              <PlayCircle className="h-4 w-4" />
              Explorar Modo Demonstração
            </button>
          </div>

          {/* Card Login Supabase */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Acesso na Nuvem (Supabase)</h2>
              <Badge variant={supabaseReady ? "success" : "warning"}>
                {supabaseReady ? "Conectado" : "Não configurado"}
              </Badge>
            </div>

            {!supabaseReady ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <p className="font-medium text-slate-800">
                  Para ativar login e sincronização em nuvem:
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-4">
                  <li>
                    Crie um projeto gratuito em <strong>supabase.com</strong>.
                  </li>
                  <li>
                    Execute o script em{" "}
                    <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
                      supabase/migrations/20261202_0001_schema_inicial.sql
                    </code>
                    .
                  </li>
                  <li>
                    Preencha{" "}
                    <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
                      .env.local
                    </code>{" "}
                    com sua URL e chave pública.
                  </li>
                </ol>
                <p className="mt-2 text-slate-500">
                  Enquanto isso, use o botão <strong>Explorar Modo Demonstração</strong> acima.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("login");
                      setErrorMessage(null);
                    }}
                    className={`rounded-lg py-2 transition ${
                      authTab === "login"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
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
                    className={`rounded-lg py-2 transition ${
                      authTab === "signup"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Criar conta
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-slate-700"
                    >
                      E-mail
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@exemplo.com"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-slate-700"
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
                      placeholder="Mínimo de 6 caracteres"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
                    />
                  </div>

                  {errorMessage && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                      {errorMessage}
                    </div>
                  )}

                  {infoMessage && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                      {infoMessage}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {authTab === "login" ? "Entrar na minha obra" : "Criar conta gratuita"}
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
