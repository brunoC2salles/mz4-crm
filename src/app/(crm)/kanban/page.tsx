"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { supabase } from "@/lib/supabase/client";
import { ETAPAS, type Etapa } from "@/lib/etapas";
import { linkWhatsApp, moeda, telefoneBonito } from "@/lib/formato";
import type { Lead } from "@/lib/tipos";
import { Cabecalho } from "@/components/Cabecalho";
import { LeadPainel } from "@/components/LeadPainel";

function Cartao({ lead, fantasma = false }: { lead: Lead; fantasma?: boolean }) {
  return (
    <div className={`rounded-xl border border-linha bg-white p-3.5 shadow-[0_1px_0_rgb(27_19_13/0.04)] ${fantasma ? "rotate-2 shadow-xl" : ""}`}>
      <p className="font-medium leading-snug">{lead.nome}</p>
      <p className="mt-1 text-xs text-suave">{telefoneBonito(lead.telefone)}</p>
      {lead.tipo_peca && <p className="mt-1.5 text-xs text-nogueira">{lead.tipo_peca}</p>}
      {lead.orcamento != null && <p className="mt-2 text-sm font-semibold text-nogueira">{moeda(lead.orcamento)}</p>}
    </div>
  );
}

function CartaoArrastavel({ lead, onAbrir }: { lead: Lead; onAbrir: (l: Lead) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={`group relative cursor-grab touch-manipulation ${isDragging ? "opacity-30" : ""}`}>
      <div onClick={() => onAbrir(lead)}>
        <Cartao lead={lead} />
      </div>
      <a
        href={linkWhatsApp(lead.telefone)}
        target="_blank"
        rel="noopener noreferrer"
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute right-2.5 top-2.5 rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold text-ok opacity-80 hover:bg-[#e3efe5] hover:opacity-100"
      >
        WhatsApp
      </a>
    </div>
  );
}

function Coluna({ id, nome, cor, leads, onAbrir, onNovo }: {
  id: Etapa;
  nome: string;
  cor: string;
  leads: Lead[];
  onAbrir: (l: Lead) => void;
  onNovo: (e: Etapa) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const soma = leads.reduce((s, l) => s + Number(l.orcamento ?? 0), 0);
  return (
    <div className="flex w-[272px] shrink-0 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: cor }} />
          <h2 className="text-sm font-semibold">{nome}</h2>
          <span className="text-xs text-suave">{leads.length}</span>
        </div>
        <button onClick={() => onNovo(id)} className="rounded-md px-1.5 text-lg leading-none text-suave hover:bg-papel hover:text-tinta" aria-label={`Novo lead em ${nome}`}>
          +
        </button>
      </div>
      <div
        ref={setNodeRef}
        className={`flex min-h-40 flex-1 flex-col gap-2.5 rounded-2xl p-2 transition-colors ${isOver ? "bg-[#ecdfca]" : "bg-[#efe8dc]"}`}
      >
        {leads.map((l) => (
          <CartaoArrastavel key={l.id} lead={l} onAbrir={onAbrir} />
        ))}
        {leads.length === 0 && <p className="px-2 py-6 text-center text-xs text-suave">Arraste um lead para cá</p>}
      </div>
      {soma > 0 && <p className="mt-2 px-1 text-xs text-suave">Orçado {moeda(soma)}</p>}
    </div>
  );
}

export default function Kanban() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState<Lead | null>(null);
  const [aberto, setAberto] = useState<{ lead: Lead | null; etapa: Etapa } | null>(null);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  );

  useEffect(() => {
    supabase()
      .from("leads")
      .select("*")
      .order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErro("Não foi possível carregar os leads.");
        setLeads((data as Lead[]) ?? []);
        setCarregando(false);
      });
  }, []);

  const porEtapa = useMemo(() => {
    const m = new Map<Etapa, Lead[]>(ETAPAS.map((e) => [e.id, []] as [Etapa, Lead[]]));
    leads.forEach((l) => m.get(l.status)?.push(l));
    return m;
  }, [leads]);

  function inicio(e: DragStartEvent) {
    setArrastando(leads.find((l) => l.id === e.active.id) ?? null);
  }

  async function fim(e: DragEndEvent) {
    setArrastando(null);
    const id = String(e.active.id);
    const destino = e.over?.id as Etapa | undefined;
    const lead = leads.find((l) => l.id === id);
    if (!lead || !destino || lead.status === destino) return;

    const antes = leads;
    const agora = new Date().toISOString();
    setLeads((ls) => [{ ...lead, status: destino, updated_at: agora }, ...ls.filter((l) => l.id !== id)]);
    const { error } = await supabase().from("leads").update({ status: destino }).eq("id", id);
    if (error) {
      setLeads(antes);
      setErro("Não foi possível mover o lead.");
    }
  }

  const salvo = useCallback((l: Lead) => {
    setLeads((ls) => (ls.some((x) => x.id === l.id) ? ls.map((x) => (x.id === l.id ? l : x)) : [l, ...ls]));
    setAberto((a) => (a && a.lead ? { ...a, lead: l } : a));
  }, []);

  const fechar = useCallback(() => setAberto(null), []);

  return (
    <>
      <Cabecalho titulo="Kanban">
        <button className="botao" onClick={() => setAberto({ lead: null, etapa: "novo_lead" })}>
          Novo lead
        </button>
      </Cabecalho>

      {erro && <p className="mb-4 text-sm text-alerta">{erro}</p>}

      {carregando ? (
        <p className="text-sm text-suave">Carregando...</p>
      ) : (
        <DndContext sensors={sensores} onDragStart={inicio} onDragEnd={fim} onDragCancel={() => setArrastando(null)}>
          <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
            {ETAPAS.map((e) => (
              <Coluna
                key={e.id}
                id={e.id}
                nome={e.nome}
                cor={e.cor}
                leads={porEtapa.get(e.id) ?? []}
                onAbrir={(l) => setAberto({ lead: l, etapa: l.status })}
                onNovo={(etapa) => setAberto({ lead: null, etapa })}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>{arrastando ? <Cartao lead={arrastando} fantasma /> : null}</DragOverlay>
        </DndContext>
      )}

      <LeadPainel
        aberto={aberto !== null}
        lead={aberto?.lead ?? null}
        etapaInicial={aberto?.etapa}
        onFechar={fechar}
        onSalvo={salvo}
        onExcluido={(id) => setLeads((ls) => ls.filter((l) => l.id !== id))}
      />
    </>
  );
}
