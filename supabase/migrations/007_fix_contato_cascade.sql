-- Permite deletar um vendedor (e o auth.users associado) mesmo quando
-- ele já registrou contatos. Sem isso, a tentativa de exclusão falha
-- com "Database error deleting user" por FK violation.

alter table public.contato
  drop constraint if exists contato_id_vendedor_fkey;

alter table public.contato
  add constraint contato_id_vendedor_fkey
  foreign key (id_vendedor)
  references public.vendedor(id_vendedor)
  on delete cascade;
