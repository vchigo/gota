Begin Transaction;

Create Index If Not Exists cliente_equipamento_data_vencimento_idx
  On public.cliente_equipamento (data_vencimento);

Create Index If Not Exists cliente_equipamento_cliente_nome_idx
  On public.cliente_equipamento (cliente_nome);

Create Index If Not Exists contato_id_cliente_equipamento_idx
  On public.contato (id_cliente_equipamento);

Create Index If Not Exists contato_id_vendedor_idx
  On public.contato (id_vendedor);

Create Index If Not Exists contato_data_contato_idx
  On public.contato (data_contato Desc);

Create Index If Not Exists vendedor_role_ativo_idx
  On public.vendedor (role, ativo);

Grant Usage On Schema public To anon, authenticated, service_role;

Grant Execute On Function public.get_my_role() To authenticated, service_role;

Grant Select On public.vendedor To authenticated;
Grant Update On public.vendedor To authenticated;

Grant Select On public.cliente_status_atual To authenticated, service_role;
Grant Select, Insert, Update On public.cliente_equipamento To authenticated;
Grant Select, Insert, Update, Delete On public.contato To authenticated;
Grant Select, Insert On public.historico_importacao To authenticated;

Grant Select, Insert, Update, Delete On public.vendedor To service_role;
Grant Select, Insert, Update, Delete On public.cliente_equipamento To service_role;
Grant Select, Insert, Update, Delete On public.contato To service_role;
Grant Select, Insert, Update, Delete On public.historico_importacao To service_role;

Alter Default Privileges In Schema public
  Grant Select, Insert, Update, Delete On Tables To service_role;

Alter Default Privileges In Schema public
  Grant Execute On Functions To service_role;

Commit;
