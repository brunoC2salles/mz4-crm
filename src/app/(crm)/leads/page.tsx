"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { ETAPAS, corEtapa, nomeEtapa, type Etapa } from "@/lib/etapas";
import { data, linkWhatsApp, moeda, telefoneBonito } from "@/lib/formato";
import type { Lead } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";
import { LeadPainel } from "@/components/LeadPainel";

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Etapa | "todas">("todas");
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [destino, setDestino] = useState<Etapa>("reuniao_agendada");
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState<{ lead: Lead | null } | null>(null);

  useEffect(() => {
    supabase()
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro("Não foi possível carregar os leads.");
        setLeads((data as Lead[]) ?? []);
        setCarregando(false);
      });
  }, []);

  const visiveis = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const d = t.replace(/\D/g, "");
    return leads.filter((l) => {
      if (filtro !== "todas" && l.status !== filtro) return false;
      if (!t) return true;
      return (
        l.nome.toLowerCase().includes(t) ||
        (l.email ?? "").toLowerCase().includes(t) ||
        (d.length > 2 && l.telefone.replace(/\D/g, "").includes(d))
      );
    });
  }, [leads, busca, filtro]);

  const todosMarcados = visiveis.length > 0 && visiveis.every((l) => marcados.has(l.id));

  function alternar(id: string) {
    setMarcados((m) => {
      const n = new Set(m);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function alternarTodos() {
    setMarcados(todosMarcados ? new Set() : new Set(visiveis.map((l) => l.id)));
  }

  async function moverEmMassa() {
    const ids = [...marcados];
    if (!ids.length) return;
    setErro("");
    const { error } = await supabase().from("leads").update({ status: destino }).in("id", ids);
    if (error) return setErro("Não foi possível mover os leads.");
    setLeads((ls) => ls.map((l) => (marcados.has(l.id) ? { ...l, status: destino } : l)));
    setMarcados(new Set());
  }

  async function excluirEmMassa() {
    const ids = [...marcados];
    if (!ids.length) return;
    if (!confirm(`Excluir ${ids.length} lead(s) e os pedidos deles? Não dá para desfazer.`)) return;
    setErro("");
    const { error } = await supabase().from("leads").delete().in("id", ids);
    if (error) return setErro("Não foi possível excluir os leads.");
    setLeads((ls) => ls.filter((l) => !marcados.has(l.id)));
    setMarcados(new Set());
  }

  const salvo = useCallback((l: Lead) => {
    setLeads((ls) => (ls.some((x) => x.id === l.id) ? ls.map((x) => (x.id === l.id ? l : x)) : [l, ...ls]));
    setAberto((a) => (a && a.lead ? { lead: l } : a));
  }, []);

  const fechar = useCallback(() => setAberto(null), []);

  return (
    <>
      <Cabecalho titulo="Leads">
        <button className="botao" onClick={() => setAberto({ lead: null })}>
          Novo lead
        </button>
      </Cabecalho>

      <div className="mb-4 flex flex-wrap gap-2">
        <input className="campo md:max-w-xs" placeholder="Buscar por nome, telefone ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className="campo w-auto" value={filtro} onChange={(e) => setFiltro(e.target.value as Etapa | "todas")}>
          <option value="todas">Todas as etapas</option>
          {ETAPAS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </div>

      {marcados.size > 0 && (
        <div className="cartao mb-4 flex flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-2 text-sm font-medium">{marcados.size} selecionado(s)</span>
          <select className="campo w-auto py-1.5" value={destino} onChange={(e) => setDestino(e.target.value as Etapa)}>
            {ETAPAS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
          <button className="botao py-1.5" onClick={moverEmMassa}>
            Mover
          </button>
          <button className="botao botao-perigo py-1.5" onClick={excluirEmMassa}>
            Excluir
          </button>
          <button className="ml-auto text-sm text-suave hover:text-tinta" onClick={() => setMarcados(new Set())}>
            Limpar seleção
          </button>
        </div>
      )}

      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      <div className="cartao hidden overflow-x-auto md:block">
        <table className="tabela">
          <thead>
            <tr>
              <th className="w-10">
                <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} aria-label="Selecionar todos" className="accent-[#1b130d]" />
              </th>
              <th>Nome</th>
              <th>Telefone</th>
              <th>E-mail</th>
              <th>Etapa</th>
              <th className="text-right">Orçamento</th>
              <th>Entrada</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <tr key={l.id} className="cursor-pointer" onClick={() => setAberto({ lead: l })}>
                <td onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" checked={marcados.has(l.id)} onChange={() => alternar(l.id)} aria-label={`Selecionar ${l.nome}`} className="accent-[#1b130d]" />
                </td>
                <td className="font-medium">{l.nome}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <a href={linkWhatsApp(l.telefone)} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap hover:text-ok hover:underline">
                    {telefoneBonito(l.telefone)}
                  </a>
                </td>
                <td className="text-suave">{l.email ?? ""}</td>
                <td>
                  <span className="selo">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: corEtapa(l.status) }} />
                    {nomeEtapa(l.status)}
                  </span>
                </td>
                <td className="text-right whitespace-nowrap">{l.orcamento != null ? moeda(l.orcamento) : ""}</td>
                <td className="whitespace-nowrap text-suave">{data(l.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!carregando && visiveis.length === 0 && <p className="px-4 py-10 text-center text-sm text-suave">Nenhum lead encontrado.</p>}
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
        {visiveis.map((l) => (
          <article key={l.id} className="cartao flex items-start gap-3 p-4">
            <input type="checkbox" checked={marcados.has(l.id)} onChange={() => alternar(l.id)} aria-label={`Selecionar ${l.nome}`} className="mt-1 h-4 w-4 shrink-0 accent-[#1b130d]" />
            <button className="min-w-0 flex-1 text-left" onClick={() => setAberto({ lead: l })}>
              <p className="font-medium leading-snug">{l.nome}</p>
              <p className="mt-0.5 text-sm text-suave">{telefoneBonito(l.telefone)}</p>
              {l.tipo_peca && <p className="mt-1 text-xs text-nogueira">{l.tipo_peca}</p>}
              <span className="selo mt-2">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: corEtapa(l.status) }} />
                {nomeEtapa(l.status)}
              </span>
            </button>
            <div className="flex shrink-0 flex-col items-end gap-2">
              {l.orcamento != null && <span className="text-sm font-semibold">{moeda(l.orcamento)}</span>}
              <a href={linkWhatsApp(l.telefone)} target="_blank" rel="noopener noreferrer" className="rounded-md bg-[#e3efe5] px-2 py-1 text-xs font-semibold text-ok">
                WhatsApp
              </a>
            </div>
          </article>
        ))}
        {!carregando && visiveis.length === 0 && <p className="cartao px-4 py-10 text-center text-sm text-suave">Nenhum lead encontrado.</p>}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>

      <LeadPainel
        aberto={aberto !== null}
        lead={aberto?.lead ?? null}
        onFechar={fechar}
        onSalvo={salvo}
        onExcluido={(id) => setLeads((ls) => ls.filter((l) => l.id !== id))}
      />
    </>
  );
}
