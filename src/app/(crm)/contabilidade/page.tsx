"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { data, hojeISO, lerValor, moeda } from "@/lib/formato";
import type { Lancamento } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";

function Numero({ rotulo, valor, tom }: { rotulo: string; valor: number; tom?: "ok" | "alerta" }) {
  return (
    <div className="cartao p-5">
      <p className="rotulo">{rotulo}</p>
      <p className={`titulo text-3xl md:text-4xl ${tom === "ok" ? "text-ok" : tom === "alerta" ? "text-alerta" : ""}`}>{moeda(valor)}</p>
    </div>
  );
}

export default function Contabilidade() {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [mes, setMes] = useState(hojeISO().slice(0, 7));
  const [erro, setErro] = useState("");
  const [form, setForm] = useState({ data: hojeISO(), tipo: "entrada" as "entrada" | "saida", descricao: "", categoria: "", valor: "" });

  useEffect(() => {
    supabase()
      .from("lancamentos")
      .select("*")
      .order("data", { ascending: false })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro("Não foi possível carregar o caixa.");
        setLancamentos((data as Lancamento[]) ?? []);
        setCarregando(false);
      });
  }, []);

  const saldo = useMemo(
    () => lancamentos.reduce((s, l) => s + (l.tipo === "entrada" ? 1 : -1) * Number(l.valor), 0),
    [lancamentos],
  );
  const doMes = useMemo(() => lancamentos.filter((l) => l.data.startsWith(mes)), [lancamentos, mes]);
  const entradas = doMes.filter((l) => l.tipo === "entrada").reduce((s, l) => s + Number(l.valor), 0);
  const saidas = doMes.filter((l) => l.tipo === "saida").reduce((s, l) => s + Number(l.valor), 0);

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    const valor = lerValor(form.valor);
    if (form.descricao.trim().length < 2) return setErro("Descreva o lançamento.");
    if (valor == null || valor <= 0) return setErro("Valor inválido.");
    const { data: novo, error } = await supabase()
      .from("lancamentos")
      .insert({
        data: form.data,
        tipo: form.tipo,
        descricao: form.descricao.trim(),
        categoria: form.categoria.trim() || null,
        valor,
      })
      .select()
      .single();
    if (error || !novo) return setErro("Não foi possível salvar o lançamento.");
    setLancamentos((ls) => [novo as Lancamento, ...ls].sort((a, b) => b.data.localeCompare(a.data)));
    setForm((f) => ({ ...f, descricao: "", categoria: "", valor: "" }));
  }

  async function excluir(l: Lancamento) {
    if (!confirm(`Excluir "${l.descricao}"?`)) return;
    const { error } = await supabase().from("lancamentos").delete().eq("id", l.id);
    if (error) return setErro("Não foi possível excluir.");
    setLancamentos((ls) => ls.filter((x) => x.id !== l.id));
  }

  return (
    <>
      <Cabecalho titulo="Caixa">
        <input type="month" className="campo w-auto" value={mes} onChange={(e) => setMes(e.target.value || hojeISO().slice(0, 7))} />
      </Cabecalho>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Numero rotulo="Saldo em caixa" valor={saldo} tom={saldo < 0 ? "alerta" : undefined} />
        <Numero rotulo="Entradas no mês" valor={entradas} tom="ok" />
        <Numero rotulo="Saídas no mês" valor={saidas} tom="alerta" />
        <Numero rotulo="Resultado do mês" valor={entradas - saidas} tom={entradas - saidas < 0 ? "alerta" : "ok"} />
      </div>

      <p className="mb-6 rounded-xl border border-dashed border-linha px-4 py-3 text-sm text-suave">
        Saldo e pagamentos do Asaas entram aqui automaticamente quando a integração for ativada. Por enquanto, o caixa soma os lançamentos manuais.
      </p>

      <form onSubmit={adicionar} className="cartao mb-6 grid grid-cols-2 gap-3 p-4 md:grid-cols-[150px_140px_1fr_170px_140px_auto] md:items-end">
        <div>
          <label className="rotulo">Data</label>
          <input type="date" className="campo" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} required />
        </div>
        <div>
          <label className="rotulo">Tipo</label>
          <select className="campo" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as "entrada" | "saida" })}>
            <option value="entrada">Entrada</option>
            <option value="saida">Saída</option>
          </select>
        </div>
        <div className="col-span-2 md:col-span-1">
          <label className="rotulo">Descrição</label>
          <input className="campo" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} placeholder="Ex.: Compra de madeira" />
        </div>
        <div>
          <label className="rotulo">Categoria</label>
          <input className="campo" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} placeholder="Opcional" />
        </div>
        <div>
          <label className="rotulo">Valor R$</label>
          <input className="campo" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} placeholder="0,00" />
        </div>
        <button className="botao col-span-2 md:col-span-1">Lançar</button>
      </form>

      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      <div className="cartao hidden overflow-x-auto md:block">
        <table className="tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Categoria</th>
              <th>Origem</th>
              <th className="text-right">Valor</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {doMes.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap text-suave">{data(l.data)}</td>
                <td className="font-medium">{l.descricao}</td>
                <td className="text-suave">{l.categoria ?? ""}</td>
                <td>
                  <span className="selo">{l.origem === "asaas" ? "Asaas" : "Manual"}</span>
                </td>
                <td className={`text-right whitespace-nowrap font-semibold ${l.tipo === "entrada" ? "text-ok" : "text-alerta"}`}>
                  {l.tipo === "entrada" ? "+ " : "− "}
                  {moeda(l.valor)}
                </td>
                <td className="text-right">
                  {l.origem === "manual" && (
                    <button className="text-xs text-suave hover:text-alerta" onClick={() => excluir(l)}>
                      Excluir
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!carregando && doMes.length === 0 && <p className="px-4 py-10 text-center text-sm text-suave">Nenhum lançamento neste mês.</p>}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>

      {/* Celular: lista */}
      <div className="cartao divide-y divide-linha md:hidden">
        {doMes.map((l) => (
          <div key={l.id} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="font-medium leading-snug">{l.descricao}</p>
              <p className="mt-0.5 text-xs text-suave">
                {data(l.data)}
                {l.categoria ? ` · ${l.categoria}` : ""} · {l.origem === "asaas" ? "Asaas" : "Manual"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className={`whitespace-nowrap font-semibold ${l.tipo === "entrada" ? "text-ok" : "text-alerta"}`}>
                {l.tipo === "entrada" ? "+ " : "− "}
                {moeda(l.valor)}
              </span>
              {l.origem === "manual" && (
                <button className="text-xs text-suave hover:text-alerta" onClick={() => excluir(l)}>
                  Excluir
                </button>
              )}
            </div>
          </div>
        ))}
        {!carregando && doMes.length === 0 && <p className="px-4 py-10 text-center text-sm text-suave">Nenhum lançamento neste mês.</p>}
        {carregando && <p className="px-4 py-10 text-center text-sm text-suave">Carregando...</p>}
      </div>
    </>
  );
}
