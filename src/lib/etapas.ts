export const ETAPAS = [
  { id: "novo_lead", nome: "Novo lead", cor: "#b8875a" },
  { id: "reuniao_agendada", nome: "Reunião agendada", cor: "#9a7b4f" },
  { id: "pedido_feito", nome: "Pedido feito", cor: "#7d6a43" },
  { id: "pagamento", nome: "Pagamento", cor: "#a0632f" },
  { id: "producao", nome: "Produção", cor: "#5e3d26" },
  { id: "envio", nome: "Envio", cor: "#4a5b4c" },
  { id: "pos_venda", nome: "Pós-venda", cor: "#6b6258" },
] as const;

export type Etapa = (typeof ETAPAS)[number]["id"];

export const STATUS_PEDIDO = [
  { id: "pedido_pendente", nome: "Pedido pendente" },
  { id: "pedido_confirmado", nome: "Pedido confirmado" },
  { id: "pagamento_pendente", nome: "Pagamento pendente" },
  { id: "producao", nome: "Produção" },
  { id: "entrega", nome: "Entrega" },
  { id: "concluido", nome: "Concluído" },
] as const;

export type StatusPedido = (typeof STATUS_PEDIDO)[number]["id"];

export const PAGAMENTO = {
  sem_cobranca: "Sem cobrança",
  pendente: "Pagamento pendente",
  confirmado: "Pagamento confirmado",
} as const;

export type StatusPagamento = keyof typeof PAGAMENTO;

export function nomeEtapa(id: string) {
  return ETAPAS.find((e) => e.id === id)?.nome ?? id;
}

export function corEtapa(id: string) {
  return ETAPAS.find((e) => e.id === id)?.cor ?? "#6b6258";
}

export function nomeStatusPedido(id: string) {
  return STATUS_PEDIDO.find((s) => s.id === id)?.nome ?? id;
}
