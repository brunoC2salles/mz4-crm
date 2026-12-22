"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { ETAPAS, corEtapa, nomeEtapa, nomeStatusPedido } from "@/lib/etapas";
import { data, dataHora, diasAte, moeda } from "@/lib/formato";
import type { Lancamento, Lead, PedidoComLead } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";

type Dados = { leads: Lead[]; pedidos: PedidoComLead[]; lancamentos: Pick<Lancamento, "tipo" | "valor">[] };

function Kpi({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="cartao p-4 md:p-5">
      <p className="rotulo">{rotulo}</p>
      <p className="titulo break-words text-[1.75rem] md:text-4xl">{valor}</p>
      {detalhe && <p className="mt-1.5 text-xs text-suave">{detalhe}</p>}
    </div>
  );
}

export default function Painel() {
  const [d, setD] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const sb = supabase();
    Promise.all([
      sb.from("leads").select("*").order("created_at", { ascending: false }),
      sb.from("pedidos").select("*, leads(id, nome, telefone)"),
      sb.from("lancamentos").select("tipo, valor"),
    ]).then(([l, p, c]) => {
      if (l.error || p.error || c.error) setErro("Não foi possível carregar todos os dados.");
      setD({
        leads: (l.data as Lead[]) ?? [],
        pedidos: (p.data as PedidoComLead[]) ?? [],
        lancamentos: (c.data as Dados["lancamentos"]) ?? [],
      });
    });
  }, []);

  if (!d) {
    return (
      <>
        <Cabecalho titulo="Painel" />
        <p className="text-sm text-suave">{erro || "Carregando..."}</p>
      </>
    );
  }

  const abertos = d.pedidos.filter((p) => p.status !== "concluido");
  const emCarteira = abertos.reduce((s, p) => s + Number(p.valor), 0);
  const aReceber = d.pedidos.filter((p) => p.pagamento_status !== "confirmado" && p.status !== "concluido").reduce((s, p) => s + Number(p.valor), 0);
  const saldo = d.lancamentos.reduce((s, l) => s + (l.tipo === "entrada" ? 1 : -1) * Number(l.valor), 0);
  const novos = d.leads.filter((l) => l.status === "novo_lead").length;
  const seteDias = d.leads.filter((l) => Date.now() - new Date(l.created_at).getTime() < 7 * 86400000).length;

  const prazos = abertos
    .filter((p) => p.prazo)
    .sort((a, b) => a.prazo!.localeCompare(b.prazo!))
    .slice(0, 8);

  const maiorEtapa = Math.max(1, ...ETAPAS.map((e) => d.leads.filter((l) => l.status === e.id).length));

  return (
    <>
      <Cabecalho titulo="Painel" />
      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi rotulo="Novos leads" valor={String(novos)} detalhe={`${seteDias} entraram nos últimos 7 dias`} />
        <Kpi rotulo="Pedidos em andamento" valor={String(abertos.length)} detalhe={`${moeda(emCarteira)} em carteira`} />
        <Kpi rotulo="A receber" valor={moeda(aReceber)} detalhe="Pedidos sem pagamento confirmado" />
        <Kpi rotulo="Saldo em caixa" valor={moeda(saldo)} detalhe="Lançamentos do caixa" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="cartao p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="titulo text-2xl">Funil</h2>
            <Link href="/kanban" className="text-sm text-suave hover:text-tinta">Abrir kanban</Link>
          </div>
          <ul className="flex flex-col gap-3">
            {ETAPAS.map((e) => {
              const n = d.leads.filter((l) => l.status === e.id).length;
              return (
                <li key={e.id} className="grid grid-cols-[130px_1fr_28px] items-center gap-3 text-sm">
                  <span className="truncate">{e.nome}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-fundo">
                    <span className="block h-full rounded-full" style={{ width: `${(n / maiorEtapa) * 100}%`, background: e.cor }} />
                  </span>
                  <span className="text-right font-semibold">{n}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="cartao p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="titulo text-2xl">Próximos prazos</h2>
            <Link href="/pedidos" className="text-sm text-suave hover:text-tinta">Ver pedidos</Link>
          </div>
          {prazos.length === 0 ? (
            <p className="text-sm text-suave">Nenhum pedido em aberto com prazo.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-linha">
              {prazos.map((p) => {
                const dias = diasAte(p.prazo!);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.descricao}</p>
                      <p className="truncate text-xs text-suave">
                        {p.leads?.nome} · {nomeStatusPedido(p.status)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={dias < 0 ? "font-semibold text-alerta" : dias <= 7 ? "font-semibold text-nogueira" : ""}>{data(p.prazo)}</p>
                      <p className="text-xs text-suave">{dias < 0 ? `${-dias} dia(s) de atraso` : dias === 0 ? "hoje" : `em ${dias} dia(s)`}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="cartao p-5 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="titulo text-2xl">Clientes recentes</h2>
            <Link href="/leads" className="text-sm text-suave hover:text-tinta">Ver todos</Link>
          </div>
          {d.leads.length === 0 ? (
            <p className="text-sm text-suave">Os leads do site aparecem aqui assim que chegarem.</p>
          ) : (
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {d.leads.slice(0, 8).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 border-b border-linha py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{l.nome}</p>
                    <p className="text-xs text-suave">{dataHora(l.created_at)}</p>
                  </div>
                  <span className="selo">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: corEtapa(l.status) }} />
                    {nomeEtapa(l.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
