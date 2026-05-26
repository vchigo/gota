-- service_role usa Admin API (criar/editar/desativar usuários, redirecionar contatos).
-- No Supabase, grants em service_role precisam ser explícitos: bypass de RLS não é o mesmo
-- que ter privilégios na tabela. Sem isto: "permission denied for table ...".

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendedor TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cliente_equipamento TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contato TO service_role;
GRANT SELECT ON public.cliente_status_atual TO service_role;

GRANT EXECUTE ON FUNCTION public.get_my_role() TO service_role;

-- Garantir grants para futuras tabelas/funções criadas em public
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;
