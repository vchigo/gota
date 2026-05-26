-- Remove a policy recursiva
DROP POLICY IF EXISTS "vendedor_ve_proprio_perfil" ON public.vendedor;

-- Function security definer que lê sem RLS (quebra a recursão)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.vendedor WHERE id_vendedor = auth.uid();
$$;

CREATE POLICY "vendedor_ve_proprio_perfil" ON public.vendedor
  FOR SELECT USING (
    id_vendedor = auth.uid()
    OR public.get_my_role() = 'gerente'
  );

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;
GRANT SELECT ON public.vendedor TO authenticated;
GRANT SELECT ON public.cliente_status_atual TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cliente_equipamento TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contato TO authenticated;
