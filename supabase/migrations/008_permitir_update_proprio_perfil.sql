Begin Transaction;

Grant Update On public.vendedor To authenticated;

Drop Policy If Exists "vendedor_atualiza_proprio_perfil" On public.vendedor;

Create Policy "vendedor_atualiza_proprio_perfil" On public.vendedor
  For Update
  Using (id_vendedor = auth.uid())
  With Check (id_vendedor = auth.uid());

Commit;
