"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { PAGAMENTO, STATUS_PEDIDO, type StatusPedido } from "@/lib/etapas";
import { data, diasAte, moeda } from "@/lib/formato";
import { exportarPedidosPdf } from "@/lib/pdfPedidos";
import type { Lead, PedidoComLead } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";
import { LeadPainel } from "@/components/LeadPainel";

function IconePdf() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

function SeloPagamento({ status }: { status: PedidoComLead["pagamento_status"] }) {
  return (
    <span className={`selo ${status === "confirmado" ? "bg-[#e3efe5] text-ok" : status === "pendente" ? "bg-[#f6e9da]" : ""}`}>
      {PAGAMENTO[status]}
    </span>
  );
}

export default function Pedidos() {
  const [pedidos, setPedidos] = useState<PedidoComLead[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<StatusPedido | "todos">("todos");
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");
  const [lead, setLead] = useState<Lead | null>(null);

  const carregar = useCallback(() => {
    supabase()
      .from("pedidos")
      .select("*, leads(id, nome, telefone)")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro("Não foi possível carregar os pedidos.");
        setPedidos((data as PedidoComLead[]) ?? []);
        setCarregando(false);
      });
  }, []);

  useEffect(carregar, [carregar]);

  const contagem = useMemo(() => {
    const c: Record<string, number> = {};
    pedidos.forEach((p) => (c[p.status] = (c[p.status] ?? 0) + 1));
    return c;
  }, [pedidos]);

  const visiveis = filtro === "todos" ? pedidos : pedidos.filter((p) => p.status === filtro);
  const total = visiveis.reduce((s, p) => s + Number(p.valor), 0);
  const todosMarcados = visiveis.length > 0 && visiveis.every((p) => marcados.has(p.id));

  function alternar(id: string) {
    setMarcados((m) => {
      const n = new Set(m);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function alternarTodos() {
    setMarcados(todosMarcados ? new Set() : new Set(visiveis.map((p) => p.id)));
  }

  async function pdf(ids: string[]) {
    if (!ids.length || gerando) return;
    setErro("");
    setGerando(true);
    try {
      await exportarPedidosPdf(ids);
    } catch {
      setErro("Não foi possível gerar o PDF.");
    }
    setGerando(false);
  }

  async function mudarStatus(id: string, status: StatusPedido) {
    const antes = pedidos;
    setPedidos((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
    const { error } = await supabase().from("pedidos").update({ status }).eq("id", id);
    if (error) {
      setPedidos(antes);
      setErro("Não foi possível mudar o status.");
    }
  }

  async function abrirLead(id: string) {
    const { data } = await supabase().from("leads").select("*").eq("id", id).single();
    if (data) setLead(data as Lead);
  }

  const fechar = useCallback(() => {
    setLead(null);
    carregar();
  }, [carregar]);

  const chip = (ativo: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
      ativo ? "border-tinta bg-tinta text-white" : "border-linha bg-papel text-suave hover:text-tinta"
    }`;

  const seletorStatus = (p: PedidoComLead, extra = "") => (
    <select
      className={`campo w-auto py-1.5 text-sm ${extra}`}
      value={p.status}
      onChange={(e) => mudarStatus(p.id, e.target.value as StatusPedido)}
      aria-label="Status do pedido"
    >
      {STATUS_PEDIDO.map((s) => (
        <option key={s.id} value={s.id}>
          {s.nome}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <Cabecalho titulo="Pedidos">
        <button className="botao botao-claro" disabled={!visiveis.length || gerando} onClick={() => pdf(visiveis.map((p) => p.id))}>
          <IconePdf />
          {gerando ? "Gerando..." : filtro === "todos" ? "PDF de todos" : "PDF desta lista"}
        </button>
      </Cabecalho>

      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <button className={chip(filtro === "todos")} onClick={() => setFiltro("todos")}>
          Todos <span className="opacity-60">{pedidos.length}</span>
        </button>
        {STATUS_PEDIDO.map((s) => (
          <button key={s.id} className={chip(filtro === s.id)} onClick={() => setFiltro(s.id)}>
            {s.nome} <span className="opacity-60">{contagem[s.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {marcados.size > 0 && (
        <div className="cartao sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-2 text-sm font-medium">{marcados.size} selecionado(s)</span>
          <button className="botao py-1.5" disabled={gerando} onClick={() => pdf([...marcados])}>
            <IconePdf />
            {gerando ? "Gerando..." : "Exportar PDF"}
          </button>
          <button className="ml-auto text-sm text-suave hover:text-tinta" onClick={() => setMarcados(new Set())}>
            Limpar seleção
          </button>
        </div>
      )}

      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      {/* Computador: tabela */}
      <div className="cartao hidden overflow-x-auto md:block">
        <table className="tabela">
          <thead>
            <tr>
              <th className="w-10">
                <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} aria-label="Selecionar todos" className="accent-[#1b130d]" />
              </th>
              <th>Pedido</th>
              <th>Cliente</th>
              <th className="text-right">Valor</th>
              <th>Prazo</th>
              <th>Status</th>
              <th>Pagamento</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visiveis.map((p) => {
              const dias = p.prazo ? diasAte(p.prazo) : null;
              const atrasado = dias != null && dias < 0 && p.status !== "concluido";
              return (
                <tr key={p.id}>
                  <td>
                    <input type="checkbox" checked={marcados.has(p.id)} onChange={() => alternar(p.id)} aria-label={`Selecionar ${p.descricao}`} className="accent-[#1b130d]" />
                  </td>
                  <td className="font-medium">{p.descricao}</td>
                  <td>
                    {p.leads && (
                      <button className="hover:underline" onClick={() => abrirLead(p.leads!.id)}>
                        {p.leads.nome}
                      </button>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-right">{moeda(p.valor)}</td>
                  <td className={`whitespace-nowrap ${atrasado ? "font-semibold text-alerta" : ""}`}>
                    {p.prazo ? data(p.prazo) : ""}
                    {atrasado && " · atrasado"}
                  </td>
                  <td>{seletorStatus(p)}</td>
                  <td>
                    <SeloPagamento status={p.pagamento_status} />
                  </td>
                  <td className="text-right">
                    <button className="botao botao-claro px-2.5 py-1.5 text-xs" disabled={gerando} onClick={() => pdf([p.id])} title="Baixar PDF do pedido">
                      <IconePdf />
                      PDF
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!carregando && visiveis.length === 0 && <p className="px-4 py-10 text-center text-sm text-suave">Nenhum pedido. Os pedidos são criados dentro do lead.</p>}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>

      {/* Celular: cartões */}
      <div className="flex flex-col gap-3 md:hidden">
        {visiveis.length > 0 && (
          <label className="flex items-center gap-2 px-1 text-sm text-suave">
            <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} className="h-4 w-4 accent-[#1b130d]" />
            Selecionar todos
          </label>
        )}
        {visiveis.map((p) => {
          const dias = p.prazo ? diasAte(p.prazo) : null;
          const atrasado = dias != null && dias < 0 && p.status !== "concluido";
          return (
            <article key={p.id} className="cartao p-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={marcados.has(p.id)} onChange={() => alternar(p.id)} aria-label={`Selecionar ${p.descricao}`} className="mt-1 h-4 w-4 shrink-0 accent-[#1b130d]" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug">{p.descricao}</p>
                  {p.leads && (
                    <button className="mt-0.5 text-sm text-suave underline-offset-2 hover:underline" onClick={() => abrirLead(p.leads!.id)}>
                      {p.leads.nome}
                    </button>
                  )}
                </div>
                <p className="shrink-0 font-semibold">{moeda(p.valor)}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
                {seletorStatus(p, "flex-1 min-w-40")}
                <SeloPagamento status={p.pagamento_status} />
              </div>
              <div className="mt-3 flex items-center justify-between pl-7 text-sm">
                <span className={atrasado ? "font-semibold text-alerta" : "text-suave"}>
                  {p.prazo ? `Prazo ${data(p.prazo)}${atrasado ? " · atrasado" : ""}` : "Sem prazo"}
                </span>
                <button className="botao botao-claro px-2.5 py-1.5 text-xs" disabled={gerando} onClick={() => pdf([p.id])}>
                  <IconePdf />
                  PDF
                </button>
              </div>
            </article>
          );
        })}
        {!carregando && visiveis.length === 0 && <p className="cartao px-4 py-10 text-center text-sm text-suave">Nenhum pedido. Os pedidos são criados dentro do lead.</p>}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>

      {visiveis.length > 0 && <p className="mt-3 text-right text-sm text-suave">Total {moeda(total)}</p>}

      <LeadPainel aberto={lead !== null} lead={lead} onFechar={fechar} onSalvo={(l) => setLead(l)} onExcluido={() => carregar()} />
    </>
  );
}
