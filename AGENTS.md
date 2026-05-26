# AGENTS.md — Controle de Refis

## O que é este projeto

Sistema web para equipe comercial de uma loja de filtros de água controlar o ciclo de reposição de refis dos clientes. 3–4 vendedores e 1 gerente comercial.

## Stack obrigatória

- **Frontend:** Next.js 14 App Router + Tailwind CSS
- **UI:** Framer Motion (animações) + Lucide React (ícones) + DM Sans (Google Fonts)
- **Backend/Auth/Banco:** Supabase (PostgreSQL + Auth + RLS)
- **Deploy:** Vercel + Supabase Cloud
- **Parsing de Excel:** biblioteca `xlsx` (npm), no frontend
- **Validação:** Zod
- **Testes:** Vitest
- Não usar: Redux, Prisma, ORMs, CSS Modules, Pages Router, libs de componentes (shadcn, MUI, etc.)

## Convenção de nomenclatura

- Tabelas no **singular**: `vendedor`, `cliente_equipamento`, `contato`
- PK sempre `id_<nome_tabela>` (ex.: `id_vendedor`, `id_cliente_equipamento`, `id_contato`)
- FK usa o **mesmo nome da PK** referenciada (ex.: `id_vendedor` em `contato`)
- Role da pessoa: `'vendedor'` ou `'gerente'`

## Modelo de dados

### `vendedor` (perfil público vinculado ao auth.users)
A PK `id_vendedor` referencia `auth.users(id)` diretamente — não há coluna separada para o auth id.
```sql
create table public.vendedor (
  id_vendedor uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  role text not null default 'vendedor' check (role in ('vendedor', 'gerente')),
  ativo boolean not null default true,
  created_at timestamptz default now()
);
```

### `cliente_equipamento`
Chave de deduplicação: `(cliente_nome, equipamento)` — um cliente pode ter N equipamentos.
```sql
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
```

### `contato`
```sql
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
```

### View `cliente_status_atual`
Consolida o estado atual de cada cliente (primeiro contato registrado = quem "protege").
```sql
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
```

## RLS — regras de segurança (implementar antes de qualquer feature)

```sql
alter table public.cliente_equipamento enable row level security;
alter table public.contato enable row level security;
alter table public.vendedor enable row level security;

-- Todos autenticados leem clientes
create policy "todos_leem_clientes" on public.cliente_equipamento
  for select using (auth.role() = 'authenticated');

-- Só gerente insere/atualiza clientes
create policy "gerente_insere_clientes" on public.cliente_equipamento
  for insert with check (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );
create policy "gerente_atualiza_clientes" on public.cliente_equipamento
  for update using (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

-- Todos autenticados leem contatos
create policy "todos_leem_contatos" on public.contato
  for select using (auth.role() = 'authenticated');

-- Vendedor insere apenas os próprios contatos
create policy "vendedor_insere_proprio_contato" on public.contato
  for insert with check (id_vendedor = auth.uid());

-- Vendedor edita os próprios; gerente edita todos
create policy "vendedor_edita_proprio_contato" on public.contato
  for update using (
    id_vendedor = auth.uid()
    or exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

-- Gerente remove contatos ao executar override de proteção
create policy "gerente_remove_contatos" on public.contato
  for delete using (
    exists (select 1 from public.vendedor where id_vendedor = auth.uid() and role = 'gerente')
  );

-- Vendedor vê só o próprio perfil; gerente vê todos
-- (usa function security definer get_my_role() para evitar recursão da policy)
create policy "vendedor_ve_proprio_perfil" on public.vendedor
  for select using (
    id_vendedor = auth.uid()
    or public.get_my_role() = 'gerente'
  );

-- Grants necessários para os roles Supabase acessarem schema, tabelas e view.
-- As policies de RLS continuam sendo a fonte da autorização por linha.
grant usage on schema public to anon, authenticated, service_role;
grant execute on function public.get_my_role() to authenticated, service_role;
grant select on public.vendedor to authenticated;
grant select on public.cliente_status_atual to authenticated, service_role;
grant select, insert, update on public.cliente_equipamento to authenticated;
grant select, insert, update, delete on public.contato to authenticated;

-- service_role (Admin API) precisa de grants explícitos — bypass de RLS não substitui privilégios.
grant select, insert, update, delete on public.vendedor to service_role;
grant select, insert, update, delete on public.cliente_equipamento to service_role;
grant select, insert, update, delete on public.contato to service_role;

-- Default privileges para futuras tabelas/funções
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
```

## Regras de negócio críticas

- **Proteção de cliente:** o vendedor que registra o primeiro contato "protege" o cliente por 60 dias. Nenhum outro vendedor pode registrar contato nesse período. Gerente é exceção.
- **Deduplicação na importação:** chave é `(cliente_nome, equipamento)`. Se o par já existe, atualiza apenas os campos da gerente (`ultima_troca_refil`, `periodicidade`, `data_compra`). Nunca sobrescreve dados dos vendedores (histórico de contatos / proteção).
- **Conversão de serial Excel:** `new Date((serialExcel - 25569) * 86400 * 1000)`
- **Normalização de periodicidade:** regex case-insensitive — `/6\s*meses?/i` → "6 meses", `/1\s*ano/i` → "1 ano", `/2\s*anos?/i` → "2 anos"
- Nomes de vendedores armazenados em UPPERCASE com trim
- **Remover proteção (gerente):** apaga todos os `contato` do `cliente_equipamento`, liberando o cliente para qualquer vendedor.

## Estrutura de pastas esperada

```
app/
  (auth)/login/page.tsx
  (app)/
    layout.tsx                              ← header + auth gate
    page.tsx                                ← listagem principal + MetricCards
    ClientesList.tsx                        ← filtros + grid de cards
    clientes/[id]/page.tsx                  ← detalhe (header + ciclo + timeline)
    clientes/[id]/RegistrarContatoBotao.tsx ← abre ContatoModal
    importar/page.tsx                       ← apenas gerente
    painel/page.tsx                         ← apenas gerente
    painel/RemoverProtecaoBotao.tsx
  api/contatos/route.ts                     ← POST registrar contato
  api/importar/route.ts                     ← POST upsert da planilha
  api/importar/preview/route.ts             ← POST gera categorização novo/atualização
  api/protecao/route.ts                     ← DELETE remove proteção (gerente)
  auth/callback/route.ts
components/
  ui/                                       ← primitivos genéricos
    Badge.tsx
    Button.tsx
    MetricCard.tsx
    Modal.tsx
    Skeleton.tsx
    Toast.tsx                               ← ToastProvider + useToast
  ClienteCard.tsx
  CicloProgressBar.tsx
  ContatoModal.tsx
  ContatoTimeline.tsx
  ImportadorPlanilha.tsx
  LogoutButton.tsx
  ProtecaoBadge.tsx
  StatusBadge.tsx
lib/
  supabase/client.ts
  supabase/server.ts
 parsers/planilhaImportacao.ts
 parsers/planilhaImportacao.test.ts
  types.ts                                  ← inclui helper calcularUrgencia
supabase/migrations/
  001_schema.sql
  002_rls.sql
  003_trigger_new_user.sql
  004_fix_rls_vendedor.sql
middleware.ts
```

## Convenções de código

- TypeScript strict, sem `any`
- Queries ao Supabase via server components ou route handlers — nunca `SUPABASE_SERVICE_ROLE_KEY` no cliente
- Validação de inputs com Zod
- Componentes com nomes em português quando específicos do negócio
- Variáveis de ambiente nunca hardcoded — usar `.env.local`
- Primitivos de UI ficam em `components/ui/`; componentes de domínio em `components/`
- Animações via Framer Motion; ícones via Lucide React

## Design System resumido

CSS variables em [app/globals.css](app/globals.css):
- `--color-primary` `#0369A1`, `--color-primary-light` `#BAE6FD`
- `--color-success` `#16A34A`, `--color-warning` `#D97706`, `--color-danger` `#DC2626`
- `--color-surface` `#F8FAFC`, `--color-card` `#FFFFFF`, `--color-border` `#E2E8F0`
- `--color-text` `#0F172A`, `--color-text-muted` `#64748B`

Detalhes completos em [docs/PRD.md](docs/PRD.md).

## O que não construir

Notificações push, e-mail automático, integração WhatsApp, integração iClass, relatórios PDF, audit log, multi-tenant, recuperação de senha por UI própria, aplicativo mobile nativo.
