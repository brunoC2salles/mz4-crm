"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { ETAPAS, PAGAMENTO, STATUS_PEDIDO, type Etapa, type StatusPedido } from "@/lib/etapas";
import { data as fmtData, dataHora, lerValor, linkWhatsApp, moeda, telefoneBonito } from "@/lib/formato";
import type { Lead, Pedido } from "@/lib/tipos";
import { exportarPedidosPdf } from "@/lib/pdfPedidos";

type Props = {
  /** null = novo lead */
  lead: Lead | null;
  aberto: boolean;
  etapaInicial?: Etapa;
  onFechar: () => void;
  onSalvo: (lead: Lead) => void;
  onExcluido: (id: string) => void;
};

type Form = {
  nome: string;
  telefone: string;
  email: string;
  endereco_entrega: string;
  orcamento: string;
  observacoes: string;
  status: Etapa;
};

function formDe(lead: Lead | null, etapa: Etapa): Form {
  return {
    nome: lead?.nome ?? "",
    telefone: lead?.telefone ?? "",
    email: lead?.email ?? "",
    endereco_entrega: lead?.endereco_entrega ?? "",
    orcamento: lead?.orcamento != null ? String(lead.orcamento).replace(".", ",") : "",
    observacoes: lead?.observacoes ?? "",
    status: lead?.status ?? etapa,
  };
}

export function LeadPainel({ lead, aberto, etapaInicial = "novo_lead", onFechar, onSalvo, onExcluido }: Props) {
  const [form, setForm] = useState<Form>(formDe(lead, etapaInicial));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [novo, setNovo] = useState({ descricao: "", valor: "", prazo: "" });
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!aberto) return;
    setForm(formDe(lead, etapaInicial));
    setErro("");
    setAviso("");
    setNovo({ descricao: "", valor: "", prazo: "" });
    setPedidos([]);
    if (lead) {
      supabase()
        .from("pedidos")
        .select("*")
        .eq("lead_id", lead.id)
        .order("created_at", { ascending: true })
        .then(({ data }) => setPedidos((data as Pedido[]) ?? []));
    }
  }, [aberto, lead, etapaInicial]);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto, onFechar]);

  const muda = (campo: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (form.nome.trim().length < 2) return setErro("Informe o nome.");
    if (form.telefone.replace(/\D/g, "").length < 10) return setErro("Informe um telefone com DDD.");
    const orcamento = form.orcamento.trim() ? lerValor(form.orcamento) : null;
    if (form.orcamento.trim() && orcamento == null) return setErro("Orçamento inválido.");

    const dados = {
      nome: form.nome.trim(),
      telefone: form.telefone.trim(),
      email: form.email.trim() || null,
      endereco_entrega: form.endereco_entrega.trim() || null,
      orcamento,
      observacoes: form.observacoes.trim() || null,
      status: form.status,
    };

    setSalvando(true);
    const sb = supabase();
    const res = lead
      ? await sb.from("leads").update(dados).eq("id", lead.id).select().single()
      : await sb.from("leads").insert({ ...dados, origem: "crm" }).select().single();
    setSalvando(false);
    if (res.error || !res.data) return setErro("Não foi possível salvar. Tente de novo.");
    onSalvo(res.data as Lead);
    if (!lead) onFechar();
  }

  async function excluir() {
    if (!lead) return;
    if (!confirm(`Excluir o lead "${lead.nome}" e os pedidos dele? Não dá para desfazer.`)) return;
    const { error } = await supabase().from("leads").delete().eq("id", lead.id);
    if (error) return setErro("Não foi possível excluir.");
    onExcluido(lead.id);
    onFechar();
  }

  async function adicionarPedido() {
    if (!lead) return;
    if (novo.descricao.trim().length < 2) return setAviso("Descreva o pedido.");
    const valor = novo.valor.trim() ? lerValor(novo.valor) : 0;
    if (valor == null) return setAviso("Valor inválido.");
    const { data, error } = await supabase()
      .from("pedidos")
      .insert({ lead_id: lead.id, descricao: novo.descricao.trim(), valor, prazo: novo.prazo || null })
      .select()
      .single();
    if (error || !data) return setAviso("Não foi possível adicionar o pedido.");
    setPedidos((p) => [...p, data as Pedido]);
    setNovo({ descricao: "", valor: "", prazo: "" });
    setAviso("");
  }

  async function mudarStatusPedido(id: string, status: StatusPedido) {
    const antes = pedidos;
    setPedidos((p) => p.map((x) => (x.id === id ? { ...x, status } : x)));
    const { error } = await supabase().from("pedidos").update({ status }).eq("id", id);
    if (error) {
      setPedidos(antes);
      setAviso("Não foi possível mudar o status.");
    }
  }

  async function excluirPedido(id: string) {
    if (!confirm("Excluir este pedido?")) return;
    const { error } = await supabase().from("pedidos").delete().eq("id", id);
    if (error) return setAviso("Não foi possível excluir o pedido.");
    setPedidos((p) => p.filter((x) => x.id !== id));
  }

  async function gerarCobranca(id: string) {
    setAviso("");
    try {
      const r = await fetch("/api/cobranca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido_id: id }),
      });
      const j = (await r.json()) as { link?: string; message?: string };
      if (r.ok && j.link) {
        setPedidos((p) => p.map((x) => (x.id === id ? { ...x, asaas_link: j.link!, pagamento_status: "pendente" } : x)));
      } else {
        setAviso(j.message ?? "Não foi possível gerar o link.");
      }
    } catch {
      setAviso("Não foi possível gerar o link.");
    }
  }

  if (!aberto) return null;

  const totalPedidos = pedidos.reduce((s, p) => s + Number(p.valor), 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Fechar" className="absolute inset-0 bg-tinta/30" onClick={onFechar} />
      <section className="relative flex h-dvh w-full max-w-xl flex-col bg-papel shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-linha px-5 py-4 md:px-7">
          <div className="min-w-0">
            <h2 className="titulo truncate text-3xl">{lead ? lead.nome : "Novo lead"}</h2>
            {lead && (
              <p className="mt-1 text-xs text-suave">
                Entrou em {dataHora(lead.created_at)} · {lead.origem === "crm" ? "cadastro manual" : "site"}
              </p>
            )}
          </div>
          <button onClick={onFechar} className="botao botao-claro px-3" aria-label="Fechar painel">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 md:px-7">
          <form id="form-lead" onSubmit={salvar} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="rotulo">Nome</label>
              <input className="campo" value={form.nome} onChange={muda("nome")} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="rotulo">Telefone</label>
              <div className="flex gap-2">
                <input className="campo" value={form.telefone} onChange={muda("telefone")} inputMode="tel" />
                {form.telefone.replace(/\D/g, "").length >= 10 && (
                  <a
                    href={linkWhatsApp(form.telefone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="botao bg-ok px-3 hover:bg-[#335a3c]"
                    title={`Conversar no WhatsApp: ${telefoneBonito(form.telefone)}`}
                  >
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="rotulo">E-mail (opcional)</label>
              <input className="campo" type="email" value={form.email} onChange={muda("email")} />
            </div>
            <div className="col-span-2">
              <label className="rotulo">Endereço de entrega</label>
              <input className="campo" value={form.endereco_entrega} onChange={muda("endereco_entrega")} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="rotulo">Orçamento (R$)</label>
              <input className="campo" value={form.orcamento} onChange={muda("orcamento")} inputMode="decimal" placeholder="0,00" />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="rotulo">Etapa</label>
              <select className="campo" value={form.status} onChange={muda("status")}>
                {ETAPAS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
            </div>
            {lead?.tipo_peca && (
              <div className="col-span-2">
                <span className="rotulo">Tipo de peça que procura</span>
                <p className="rounded-[10px] bg-fundo px-3 py-2.5 text-sm">{lead.tipo_peca}</p>
              </div>
            )}
            {lead?.mensagem && (
              <div className="col-span-2">
                <span className="rotulo">Mensagem enviada pelo site</span>
                <p className="rounded-[10px] bg-fundo px-3 py-2.5 text-sm whitespace-pre-wrap">{lead.mensagem}</p>
              </div>
            )}
            <div className="col-span-2">
              <label className="rotulo">Observações</label>
              <textarea className="campo min-h-24" value={form.observacoes} onChange={muda("observacoes")} />
            </div>
            {erro && <p className="col-span-2 text-sm text-alerta">{erro}</p>}
          </form>

          {lead && (
            <div className="mt-8">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="titulo text-2xl">Pedidos</h3>
                {pedidos.length > 0 && <span className="text-sm text-suave">Total {moeda(totalPedidos)}</span>}
              </div>

              <ul className="flex flex-col gap-3">
                {pedidos.map((p) => (
                  <li key={p.id} className="rounded-xl border border-linha bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">{p.descricao}</p>
                        <p className="mt-0.5 text-sm text-suave">
                          {moeda(p.valor)}
                          {p.prazo && ` · prazo ${fmtData(p.prazo)}`}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          onClick={() => exportarPedidosPdf([p.id]).catch(() => setAviso("Não foi possível gerar o PDF."))}
                          className="text-xs font-medium text-tinta underline-offset-2 hover:underline"
                        >
                          Baixar PDF
                        </button>
                        <button onClick={() => excluirPedido(p.id)} className="text-xs text-suave hover:text-alerta">
                          Excluir
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <select
                        className="campo w-auto py-1.5 text-sm"
                        value={p.status}
                        onChange={(e) => mudarStatusPedido(p.id, e.target.value as StatusPedido)}
                      >
                        {STATUS_PEDIDO.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome}
                          </option>
                        ))}
                      </select>
                      <span
                        className={`selo ${
                          p.pagamento_status === "confirmado"
                            ? "bg-[#e3efe5] text-ok"
                            : p.pagamento_status === "pendente"
                              ? "bg-[#f6e9da] text-nogueira"
                              : ""
                        }`}
                      >
                        {PAGAMENTO[p.pagamento_status]}
                      </span>
                      {p.asaas_link ? (
                        <a href={p.asaas_link} target="_blank" rel="noopener noreferrer" className="text-sm font-medium underline underline-offset-2">
                          Abrir link de cobrança
                        </a>
                      ) : (
                        <button onClick={() => gerarCobranca(p.id)} className="botao botao-claro py-1.5 text-sm">
                          Gerar link de cobrança
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-dashed border-linha p-4">
                <p className="rotulo">Novo pedido</p>
                <input
                  className="campo mb-2"
                  placeholder="Ex.: Mesa de jantar 2,40 m"
                  value={novo.descricao}
                  onChange={(e) => setNovo({ ...novo, descricao: e.target.value })}
                />
                <div className="flex flex-wrap gap-2">
                  <input
                    className="campo flex-1 min-w-28"
                    placeholder="Valor R$"
                    inputMode="decimal"
                    value={novo.valor}
                    onChange={(e) => setNovo({ ...novo, valor: e.target.value })}
                  />
                  <input
                    className="campo flex-1 min-w-36"
                    type="date"
                    title="Prazo de entrega"
                    value={novo.prazo}
                    onChange={(e) => setNovo({ ...novo, prazo: e.target.value })}
                  />
                  <button type="button" onClick={adicionarPedido} className="botao">
                    Adicionar
                  </button>
                </div>
              </div>
              {aviso && <p className="mt-3 text-sm text-alerta">{aviso}</p>}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-linha px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-7">
          {lead ? (
            <button onClick={excluir} className="botao botao-perigo">
              Excluir lead
            </button>
          ) : (
            <span />
          )}
          <button form="form-lead" className="botao" disabled={salvando}>
            {salvando ? "Salvando..." : lead ? "Salvar alterações" : "Criar lead"}
          </button>
        </footer>
      </section>
    </div>
  );
}
