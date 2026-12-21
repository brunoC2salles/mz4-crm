-- Esquema do CRM do MZ4 Ateliê (já aplicado no projeto xohqlemnpgaxehlnjhar).
-- O site grava leads com a service role; no CRM só o admin lê e altera (RLS).

create extension if not exists pgcrypto;

create or replace function public.is_admin() returns boolean
language sql stable security invoker set search_path = public as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'atelie@mz4atelie.com.br'
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  nome text not null,
  telefone text not null,
  email text,
  mensagem text,
  origem text not null default '/',
  status text not null default 'novo_lead'
    check (status in ('novo_lead','reuniao_agendada','pedido_feito','pagamento','producao','envio','pos_venda')),
  posicao double precision not null default 0,
  endereco_entrega text,
  orcamento numeric(12,2),
  observacoes text,
  consent boolean not null default false,
  consent_at timestamptz
);
create index leads_status_pos_idx on public.leads (status, posicao);
create trigger leads_touch before update on public.leads for each row execute function public.touch_updated_at();

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  descricao text not null,
  valor numeric(12,2) not null default 0,
  prazo date,
  status text not null default 'pedido_pendente'
    check (status in ('pedido_pendente','pedido_confirmado','pagamento_pendente','producao','entrega','concluido')),
  pagamento_status text not null default 'sem_cobranca'
    check (pagamento_status in ('sem_cobranca','pendente','confirmado')),
  asaas_payment_id text unique,
  asaas_link text,
  observacoes text
);
create index pedidos_lead_idx on public.pedidos (lead_id);
create index pedidos_status_idx on public.pedidos (status);
create trigger pedidos_touch before update on public.pedidos for each row execute function public.touch_updated_at();

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  data date not null default current_date,
  tipo text not null check (tipo in ('entrada','saida')),
  descricao text not null,
  categoria text,
  valor numeric(12,2) not null check (valor >= 0),
  origem text not null default 'manual' check (origem in ('manual','asaas')),
  pedido_id uuid references public.pedidos(id) on delete set null,
  asaas_id text unique
);
create index lancamentos_data_idx on public.lancamentos (data desc);

alter table public.leads enable row level security;
alter table public.pedidos enable row level security;
alter table public.lancamentos enable row level security;

create policy admin_tudo on public.leads for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_tudo on public.pedidos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_tudo on public.lancamentos for all to authenticated using (public.is_admin()) with check (public.is_admin());
