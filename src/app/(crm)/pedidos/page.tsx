"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { PAGAMENTO, STATUS_PEDIDO, type StatusPedido } from "@/lib/etapas";
import { data, diasAte, moeda } from "@/lib/formato";
import type { Lead, PedidoComLead } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";
import { LeadPainel } from "@/components/LeadPainel";

export default function Pedidos() {
  const [pedidos, setPedidos] = useState<PedidoComLead[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<StatusPedido | "todos">("todos");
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
    `rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
      ativo ? "border-tinta bg-tinta text-white" : "border-linha bg-papel text-suave hover:text-tinta"
    }`;

  return (
    <>
      <Cabecalho titulo="Pedidos" />

      <div className="mb-5 flex flex-wrap gap-2">
        <button className={chip(filtro === "todos")} onClick={() => setFiltro("todos")}>
          Todos <span className="opacity-60">{pedidos.length}</span>
        </button>
        {STATUS_PEDIDO.map((s) => (
          <button key={s.id} className={chip(filtro === s.id)} onClick={() => setFiltro(s.id)}>
            {s.nome} <span className="opacity-60">{contagem[s.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      <div className="cartao overflow-x-auto">
        <table className="tabela">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th className="text-right">Valor</th>
              <th>Prazo</th>
              <th>Status</th>
              <th>Pagamento</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((p) => {
              const dias = p.prazo ? diasAte(p.prazo) : null;
              const atrasado = dias != null && dias < 0 && p.status !== "concluido";
              return (
                <tr key={p.id}>
                  <td className="font-medium">{p.descricao}</td>
                  <td>
                    {p.leads ? (
                      <button className="hover:underline" onClick={() => abrirLead(p.leads!.id)}>
                        {p.leads.nome}
                      </button>
                    ) : (
                      ""
                    )}
                  </td>
                  <td className="text-right whitespace-nowrap">{moeda(p.valor)}</td>
                  <td className={`whitespace-nowrap ${atrasado ? "font-semibold text-alerta" : ""}`}>
                    {p.prazo ? data(p.prazo) : ""}
                    {atrasado && " · atrasado"}
                  </td>
                  <td>
                    <select className="campo w-auto py-1.5 text-sm" value={p.status} onChange={(e) => mudarStatus(p.id, e.target.value as StatusPedido)}>
                      {STATUS_PEDIDO.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span
                      className={`selo ${
                        p.pagamento_status === "confirmado" ? "bg-[#e3efe5] text-ok" : p.pagamento_status === "pendente" ? "bg-[#f6e9da]" : ""
                      }`}
                    >
                      {PAGAMENTO[p.pagamento_status]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!carregando && visiveis.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-suave">Nenhum pedido. Os pedidos são criados dentro do lead.</p>
        )}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>

      {visiveis.length > 0 && <p className="mt-3 text-right text-sm text-suave">Total {moeda(total)}</p>}

      <LeadPainel aberto={lead !== null} lead={lead} onFechar={fechar} onSalvo={(l) => setLead(l)} onExcluido={() => carregar()} />
    </>
  );
}
