import type { Etapa, StatusPagamento, StatusPedido } from "./etapas";

export type Lead = {
  id: string;
  created_at: string;
  updated_at: string;
  nome: string;
  telefone: string;
  email: string | null;
  mensagem: string | null;
  tipo_peca: string | null;
  origem: string;
  status: Etapa;
  endereco_entrega: string | null;
  orcamento: number | null;
  observacoes: string | null;
};

export type Pedido = {
  id: string;
  created_at: string;
  lead_id: string;
  descricao: string;
  valor: number;
  prazo: string | null;
  status: StatusPedido;
  pagamento_status: StatusPagamento;
  asaas_link: string | null;
  observacoes: string | null;
};

export type PedidoComLead = Pedido & { leads: { id: string; nome: string; telefone: string } | null };

export type Lancamento = {
  id: string;
  created_at: string;
  data: string;
  tipo: "entrada" | "saida";
  descricao: string;
  categoria: string | null;
  valor: number;
  origem: "manual" | "asaas";
  pedido_id: string | null;
};
