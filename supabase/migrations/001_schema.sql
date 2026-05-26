create table public.vendedor (
  id_vendedor uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  role text not null default 'vendedor' check (role in ('vendedor', 'gerente')),
  ativo boolean not null default true,
  created_at timestamptz default now()
);

create table public.cliente_equipamento (
  id_cliente_equipamento uuid primary key default gen_random_uuid(),
  cod_contrato text,
  cliente_nome text not null,
  celular text,
  equipamento text not null,
  periodicidade text not null check (periodicidade in ('6 meses', '1 ano', '2 anos')),
  data_compra date,
  ultima_troca_refil date,
  data_vencimento date generated always as (
    case periodicidade
      when '6 meses' then ultima_troca_refil + interval '6 months'
      when '1 ano'   then ultima_troca_refil + interval '1 year'
      when '2 anos'  then ultima_troca_refil + interval '2 years'
    end
  ) stored,
  importado_em timestamptz default now(),
  updated_at timestamptz default now(),
  unique (cliente_nome, equipamento)
);

create table public.contato (
  id_contato uuid primary key default gen_random_uuid(),
  id_cliente_equipamento uuid not null references public.cliente_equipamento(id_cliente_equipamento) on delete cascade,
  id_vendedor uuid not null references public.vendedor(id_vendedor),
  data_contato date not null default current_date,
  status text not null check (status in ('Em Contato', 'Trocado', 'Sem Interesse', 'Inválido', 'Agendado')),
  proximo_retorno date,
  observacao text,
  valor_fechado numeric(10,2),
  created_at timestamptz default now()
);

create view public.cliente_status_atual as
select
  ce.*,
  c.id_vendedor,
  v.nome as vendedor_nome,
  c.data_contato as primeiro_contato,
  c.data_contato + interval '60 days' as protecao_ate,
  c.data_contato + interval '60 days' > current_date as protecao_ativa,
  c.status as status_atual,
  c.proximo_retorno,
  c.observacao,
  c.valor_fechado
from public.cliente_equipamento ce
left join lateral (
  select * from public.contato
  where id_cliente_equipamento = ce.id_cliente_equipamento
  order by data_contato asc
  limit 1
) c on true
left join public.vendedor v on v.id_vendedor = c.id_vendedor;
