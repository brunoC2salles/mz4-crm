const moedaFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function moeda(valor: number | null | undefined) {
  return moedaFmt.format(Number(valor ?? 0));
}

/** Aceita "1.234,56", "1234.56", "R$ 1.234". Devolve null se não for número. */
export function lerValor(texto: string): number | null {
  let t = texto.replace(/[R$\s]/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** Datas "AAAA-MM-DD" sem passar por fuso horário. */
export function data(iso: string | null | undefined) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function hojeISO() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Dias entre hoje e a data (negativo = atrasado). */
export function diasAte(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const alvo = Date.UTC(a, m - 1, d);
  const [ha, hm, hd] = hojeISO().split("-").map(Number);
  return Math.round((alvo - Date.UTC(ha, hm - 1, hd)) / 86400000);
}

export function linkWhatsApp(telefone: string) {
  let d = telefone.replace(/\D/g, "");
  /* "+" na frente: o número já traz o código do país */
  if (!telefone.trim().startsWith("+") && (d.length === 10 || d.length === 11)) d = `55${d}`;
  return `https://wa.me/${d}`;
}

export function telefoneBonito(telefone: string) {
  let d = telefone.replace(/\D/g, "");
  if (telefone.trim().startsWith("+") && !d.startsWith("55")) return `+${d}`;
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return telefone;
}
