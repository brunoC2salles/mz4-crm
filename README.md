# CRM MZ4 Ateliê

Painel interno do ateliê: leads do site, kanban de etapas, pedidos e caixa.
Acesso exclusivo de atelie@mz4atelie.com.br.

- Next.js 16 (App Router), Tailwind v4, Supabase (projeto `xohqlemnpgaxehlnjhar`), @dnd-kit.
- Esquema do banco em `supabase/migrations/0001_crm.sql` (já aplicado).
- Segurança: RLS em todas as tabelas, liberadas só para o e-mail do admin. O site grava leads com a service role.

## Páginas

- `/` Painel: novos leads, pedidos em andamento, a receber, saldo, funil, prazos e clientes recentes.
- `/kanban` Etapas do lead com arrastar e soltar.
- `/leads` Lista com busca, criação, edição, mover e excluir em massa.
- `/pedidos` Pedidos com filtro por status.
- `/contabilidade` Caixa com entradas e saídas.

## Asaas (próxima etapa)

`/api/cobranca` responde 501 até a integração ser ativada com a variável `ASAAS_API_KEY` na Vercel.
