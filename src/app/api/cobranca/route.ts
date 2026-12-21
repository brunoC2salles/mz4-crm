import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Gera o link de cobrança de um pedido no Asaas.
 * A integração ainda não foi ativada: quando a chave ASAAS_API_KEY existir na Vercel,
 * esta rota passa a criar a cobrança, gravar asaas_payment_id e asaas_link no pedido
 * e marcar pagamento_status = 'pendente'. O webhook do Asaas confirma o pagamento.
 */
export async function POST() {
  return NextResponse.json(
    { error: "asaas_pendente", message: "A integração com o Asaas ainda não foi ativada." },
    { status: 501 },
  );
}
