-- Histórico de importações de planilhas.
-- Cada upsert da rota /api/importar registra um evento aqui.

create table if not exists public.historico_importacao (
  id_historico_importacao uuid primary key default gen_random_uuid(),
  id_vendedor uuid not null references public.vendedor(id_vendedor) on delete cascade,
  arquivo_nome text,
  total_linhas int not null default 0,
  adicionados int not null default 0,
  atualizados int not null default 0,
  problematicos int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists historico_importacao_created_at_idx
  on public.historico_importacao (created_at desc);

alter table public.historico_importacao enable row level security;

-- Todos os usuários autenticados podem ler o histórico.
drop policy if exists "todos_leem_historico" on public.historico_importacao;
create policy "todos_leem_historico" on public.historico_importacao
  for select using (auth.role() = 'authenticated');

-- Apenas o próprio usuário (gerente) registra o próprio evento de import.
drop policy if exists "gerente_insere_historico" on public.historico_importacao;
create policy "gerente_insere_historico" on public.historico_importacao
  for insert with check (
    id_vendedor = auth.uid()
    and exists (
      select 1 from public.vendedor
      where id_vendedor = auth.uid() and role = 'gerente'
    )
  );

grant usage on schema public to authenticated;
grant select, insert on public.historico_importacao to authenticated;
grant select, insert, update, delete on public.historico_importacao to service_role;
