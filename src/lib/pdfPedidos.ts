import type { jsPDF as JsPDF } from "jspdf";
import { supabase } from "@/lib/supabase/client";
import { PAGAMENTO, nomeStatusPedido } from "@/lib/etapas";
import { data as fmtData, moeda, telefoneBonito } from "@/lib/formato";
import type { Lead, Pedido } from "@/lib/tipos";

type PedidoCompleto = Pedido & { leads: Lead | null };

/* A4 em milímetros */
const L = 210;
const A = 297;
const M = 16;
const LARG = L - M * 2;

const TINTA: [number, number, number] = [27, 19, 13];
const CARVALHO: [number, number, number] = [184, 135, 90];
const SUAVE: [number, number, number] = [122, 106, 90];
const LINHA: [number, number, number] = [222, 210, 190];
const AREIA: [number, number, number] = [239, 226, 204];

const EMPRESA = "MZ4 DECOR e CONSTRUÇÃO · CNPJ 55.549.997/0001-25";
const ENDERECO = "Estrada dos Calegari, 5100, Pains, Santa Maria/RS, CEP 97140-000";
const CONTATO = "+55 55 99965-7668 · atelie@mz4atelie.com.br · www.mz4atelie.com.br";

async function carregarLogo(): Promise<string | null> {
  try {
    const r = await fetch("/logo-mz4-claro.png");
    const blob = await r.blob();
    return await new Promise((resolve) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(typeof leitor.result === "string" ? leitor.result : null);
      leitor.onerror = () => resolve(null);
      leitor.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function hoje() {
  return new Date().toLocaleDateString("pt-BR");
}

function numero(p: Pedido) {
  return p.id.slice(0, 8).toUpperCase();
}

function cabecalho(doc: JsPDF, logo: string | null, direita: string[]) {
  doc.setFillColor(...TINTA);
  doc.rect(0, 0, L, 42, "F");
  if (logo) doc.addImage(logo, "PNG", M, 14, 44, 44 * (318 / 1014));
  else {
    doc.setTextColor(...AREIA);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("MZ4", M, 26);
  }
  doc.setTextColor(...AREIA);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  direita.forEach((linha, i) => doc.text(linha, L - M, 17 + i * 6, { align: "right" }));
}

function rodape(doc: JsPDF, pagina: number, total: number) {
  doc.setDrawColor(...LINHA);
  doc.setLineWidth(0.3);
  doc.line(M, A - 24, L - M, A - 24);
  doc.setTextColor(...SUAVE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(EMPRESA, M, A - 18);
  doc.text(ENDERECO, M, A - 13.5);
  doc.text(CONTATO, M, A - 9);
  doc.text(`${pagina} / ${total}`, L - M, A - 9, { align: "right" });
}

function rotulo(doc: JsPDF, texto: string, x: number, y: number, align: "left" | "right" = "left") {
  doc.setTextColor(...SUAVE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(texto.toUpperCase(), x, y, { charSpace: 0.6, align });
}

function valor(doc: JsPDF, texto: string, x: number, y: number, largura: number, tamanho = 13): number {
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(tamanho);
  const linhas = doc.splitTextToSize(texto || "-", largura) as string[];
  doc.text(linhas, x, y);
  return linhas.length * tamanho * 0.42;
}

function secao(doc: JsPDF, titulo: string, y: number) {
  doc.setTextColor(...CARVALHO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(titulo.toUpperCase(), M, y, { charSpace: 0.8 });
  doc.setDrawColor(...TINTA);
  doc.setLineWidth(0.5);
  doc.line(M, y + 3, L - M, y + 3);
  return y + 12;
}

/** Uma página por pedido */
function paginaPedido(doc: JsPDF, p: PedidoCompleto, logo: string | null) {
  cabecalho(doc, logo, ["PEDIDO", `Nº ${numero(p)}`, `Emitido em ${hoje()}`]);
  const lead = p.leads;
  let y = 62;

  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  const titulo = doc.splitTextToSize(p.descricao, LARG) as string[];
  doc.text(titulo, M, y);
  y += titulo.length * 11 + 2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...SUAVE);
  doc.text(`Criado em ${fmtData(p.created_at)}`, M, y);
  y += 12;

  /* Valor, prazo e situação em três blocos */
  const col = LARG / 3;
  doc.setFillColor(...AREIA);
  doc.rect(M, y, LARG, 34, "F");
  rotulo(doc, "Valor", M + 6, y + 10);
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(moeda(p.valor), M + 6, y + 24);
  rotulo(doc, "Prazo de entrega", M + col + 6, y + 10);
  doc.setFontSize(18);
  doc.text(p.prazo ? fmtData(p.prazo) : "A combinar", M + col + 6, y + 24);
  rotulo(doc, "Situação", M + col * 2 + 6, y + 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text(nomeStatusPedido(p.status), M + col * 2 + 6, y + 20);
  doc.setTextColor(...SUAVE);
  doc.setFontSize(10);
  doc.text(PAGAMENTO[p.pagamento_status], M + col * 2 + 6, y + 27);
  y += 50;

  y = secao(doc, "Cliente", y);
  const meia = LARG / 2 - 4;
  rotulo(doc, "Nome", M, y);
  const h1 = valor(doc, lead?.nome ?? "-", M, y + 7, meia, 14);
  rotulo(doc, "Telefone", M + LARG / 2, y);
  valor(doc, lead ? telefoneBonito(lead.telefone) : "-", M + LARG / 2, y + 7, meia, 14);
  y += Math.max(h1, 6) + 14;
  rotulo(doc, "E-mail", M, y);
  valor(doc, lead?.email ?? "-", M, y + 7, meia, 13);
  rotulo(doc, "Tipo de peça", M + LARG / 2, y);
  const h2 = valor(doc, lead?.tipo_peca ?? "-", M + LARG / 2, y + 7, meia, 13);
  y += Math.max(h2, 6) + 14;
  rotulo(doc, "Endereço de entrega", M, y);
  y += valor(doc, lead?.endereco_entrega ?? "-", M, y + 7, LARG, 13) + 18;

  y = secao(doc, "Observações", y);
  const obs = [p.observacoes, lead?.observacoes].filter(Boolean).join("\n\n") || "Sem observações.";
  const limite = A - 34 - y;
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  const linhas = (doc.splitTextToSize(obs, LARG) as string[]).slice(0, Math.max(1, Math.floor(limite / 5.4)));
  doc.text(linhas, M, y, { lineHeightFactor: 1.45 });
}

/** Resumo no início quando vários pedidos são exportados juntos */
function paginaResumo(doc: JsPDF, pedidos: PedidoCompleto[], logo: string | null): number {
  const total = pedidos.reduce((s, p) => s + Number(p.valor), 0);
  let paginas = 1;
  cabecalho(doc, logo, ["RESUMO DE PEDIDOS", `${pedidos.length} pedidos`, `Emitido em ${hoje()}`]);
  let y = 62;
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.text("Pedidos", M, y);
  doc.setFontSize(14);
  doc.text(`Total ${moeda(total)}`, L - M, y, { align: "right" });
  y += 14;

  const cols = [
    { t: "Pedido", x: M, w: 62 },
    { t: "Cliente", x: M + 64, w: 42 },
    { t: "Prazo", x: M + 108, w: 22 },
    { t: "Situação", x: M + 132, w: 26 },
    { t: "Valor", x: L - M, w: 20 },
  ];
  const linhaCab = () => {
    doc.setFillColor(...AREIA);
    doc.rect(M, y - 6, LARG, 10, "F");
    cols.forEach((c, i) => {
      if (i === 4) rotulo(doc, c.t, L - M - 2, y, "right");
      else rotulo(doc, c.t, c.x + 2, y);
    });
    y += 10;
  };
  linhaCab();

  pedidos.forEach((p) => {
    if (y > A - 40) {
      doc.addPage();
      paginas += 1;
      cabecalho(doc, logo, ["RESUMO DE PEDIDOS", "continuação", `Emitido em ${hoje()}`]);
      y = 62;
      linhaCab();
    }
    doc.setTextColor(...TINTA);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const desc = (doc.splitTextToSize(p.descricao, cols[0].w) as string[]).slice(0, 2);
    const cli = (doc.splitTextToSize(p.leads?.nome ?? "-", cols[1].w) as string[]).slice(0, 2);
    doc.text(desc, cols[0].x + 2, y);
    doc.text(cli, cols[1].x + 2, y);
    doc.text(p.prazo ? fmtData(p.prazo) : "-", cols[2].x + 2, y);
    doc.text(doc.splitTextToSize(nomeStatusPedido(p.status), cols[3].w) as string[], cols[3].x + 2, y);
    doc.setFont("helvetica", "bold");
    doc.text(moeda(p.valor), L - M - 2, y, { align: "right" });
    const alt = Math.max(desc.length, cli.length, 1) * 4.6 + 5;
    y += alt;
    doc.setDrawColor(...LINHA);
    doc.setLineWidth(0.2);
    doc.line(M, y - 4, L - M, y - 4);
  });
  return paginas;
}

/** Busca os pedidos e baixa o PDF (um pedido por página; com resumo quando são vários). */
export async function exportarPedidosPdf(ids: string[]) {
  if (!ids.length) return;
  const { jsPDF } = await import("jspdf");
  const { data, error } = await supabase()
    .from("pedidos")
    .select("*, leads(*)")
    .in("id", ids)
    .order("created_at", { ascending: true });
  if (error || !data?.length) throw new Error("Não foi possível carregar os pedidos.");
  const pedidos = data as PedidoCompleto[];
  const logo = await carregarLogo();

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let primeira = true;
  if (pedidos.length > 1) {
    paginaResumo(doc, pedidos, logo);
    primeira = false;
  }
  pedidos.forEach((p) => {
    if (!primeira) doc.addPage();
    primeira = false;
    paginaPedido(doc, p, logo);
  });

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    rodape(doc, i, total);
  }

  const nome =
    pedidos.length === 1
      ? `pedido-${numero(pedidos[0])}-${(pedidos[0].leads?.nome ?? "cliente").toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.pdf`
      : `pedidos-mz4-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nome);
}
