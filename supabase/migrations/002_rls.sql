alter table public.cliente_equipamento enable row level security;
alter table public.contato enable row level security;
alter table public.vendedor enable row level security;

create policy "todos_leem_clientes" on public.cliente_equipamento
  for select using (auth.role() = 'authenticated');

create policy "gerente_insere_clientes" on public.cliente_equipamento
  for insert with check (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );
create policy "gerente_atualiza_clientes" on public.cliente_equipamento
  for update using (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

create policy "todos_leem_contatos" on public.contato
  for select using (auth.role() = 'authenticated');

create policy "vendedor_insere_proprio_contato" on public.contato
  for insert with check (id_vendedor = auth.uid());

create policy "vendedor_edita_proprio_contato" on public.contato
  for update using (
    id_vendedor = auth.uid()
    or exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

create policy "gerente_remove_contatos" on public.contato
  for delete using (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

create policy "vendedor_ve_proprio_perfil" on public.vendedor
  for select using (
    id_vendedor = auth.uid()
  );
