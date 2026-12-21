"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const ITENS = [
  { href: "/", nome: "Painel", icone: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" },
  { href: "/kanban", nome: "Kanban", icone: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z" },
  { href: "/leads", nome: "Leads", icone: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.7 0-6 1.3-6 3.5V19h7v-2.5c0-1 .4-1.9 1.1-2.7A8.6 8.6 0 0 0 8 13zm8 0c-3 0-6 1.5-6 3.5V19h12v-2.5c0-2-3-3.5-6-3.5z" },
  { href: "/pedidos", nome: "Pedidos", icone: "M6 2h9l5 5v15H6zM14 3v5h5M9 13h8M9 17h8M9 9h3" },
  { href: "/contabilidade", nome: "Caixa", icone: "M3 6h18v12H3zM3 10h18M7 15h4" },
];

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const ativo = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  async function sair() {
    await supabase().auth.signOut();
    window.location.href = "/login";
  }

  return (
    <>
      {/* Desktop: barra lateral */}
      <aside className="hidden md:flex md:w-56 md:shrink-0 md:flex-col md:border-r md:border-linha md:bg-papel md:px-4 md:py-6 md:sticky md:top-0 md:h-svh">
        <div className="mb-10 flex items-center gap-2.5 px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mz4-claro.png" alt="MZ4 Ateliê" className="h-6 w-auto brightness-[.12]" />
          <span className="titulo text-suave">CRM</span>
        </div>
        <nav className="flex flex-col gap-1">
          {ITENS.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                ativo(i.href) ? "bg-tinta text-white" : "text-suave hover:bg-fundo hover:text-tinta"
              }`}
            >
              <Icone d={i.icone} />
              {i.nome}
            </Link>
          ))}
        </nav>
        <button onClick={sair} className="mt-auto rounded-lg px-3 py-2.5 text-left text-sm text-suave hover:bg-fundo hover:text-tinta">
          Sair
        </button>
      </aside>

      {/* Celular: barra inferior */}
      <nav className="md:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-linha bg-papel/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {ITENS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[0.68rem] font-medium ${
              ativo(i.href) ? "text-tinta" : "text-suave"
            }`}
          >
            <Icone d={i.icone} />
            {i.nome}
          </Link>
        ))}
      </nav>
    </>
  );
}
