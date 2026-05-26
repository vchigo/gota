# PRD — gota

## 1. Contexto

gota e um sistema web para equipes comerciais acompanharem ciclos de reposicao de refis, priorizando clientes vencidos, proximos do vencimento e clientes ja em atendimento.

O repositorio deve permanecer publico e reutilizavel. Qualquer identidade visual, nome de empresa, URL de logo e dados especificos de uma instalacao devem vir de variaveis de ambiente.

## 2. Usuarios

| Perfil | Acesso |
| --- | --- |
| Vendedor | Listagem de clientes, detalhe do equipamento e registro de contatos permitidos |
| Gerente | Tudo acima, importacao de planilha, painel gerencial e administracao de usuarios |

## 3. Stack

- Frontend: Next.js 14 App Router, TypeScript strict e Tailwind CSS.
- UI: Framer Motion, Lucide React e fonte DM Sans/Montserrat conforme configuracao do app.
- Backend/Auth/Banco: Supabase (PostgreSQL, Auth e RLS).
- Parsing de Excel: `xlsx`, executado no frontend antes do envio para a API.
- Validacao: Zod.
- Testes: Vitest.
- Deploy alvo: Vercel + Supabase Cloud.

## 4. Funcionalidades

### 4.1 Autenticacao

- Login com e-mail e senha via Supabase Auth.
- Middleware protegendo rotas autenticadas.
- Perfil publico em `vendedor`, vinculado diretamente a `auth.users`.
- Roles: `vendedor` e `gerente`.

### 4.2 Carteira de clientes

- Lista clientes e equipamentos importados.
- Busca por nome, filtro por status e filtro por vendedor quando o usuario e gerente.
- Cards de resumo para vencidos, proximos, em dia e contatados.
- Vendedor visualiza clientes sem responsavel e clientes em atendimento por ele.

### 4.3 Detalhe do cliente

- Exibe dados do equipamento, periodicidade, ultima troca e vencimento.
- Mostra historico de contatos.
- Permite registrar novo contato quando a regra de protecao autoriza.

### 4.4 Registro de contato

- Registra status, proximo retorno, observacao e valor fechado.
- O primeiro contato protege o cliente por uma janela configuravel.
- Gerente pode atuar como excecao para remover protecao.

### 4.5 Importacao de planilha

- Gerente faz upload de `.xlsx` ou `.xls`.
- O frontend interpreta a planilha e envia dados normalizados para a API.
- A deduplicacao usa `(cliente_nome, equipamento)`.
- Atualizacoes de importacao nao sobrescrevem historico de contatos.

### 4.6 Painel gerencial

- Mostra metricas por vendedor e periodo.
- Lista clientes em atencao.
- Lista clientes com protecao ativa.
- Permite remover protecao quando necessario.

### 4.7 Usuarios

- Gerente cria, edita, desativa e reativa usuarios.
- Operacoes administrativas usam `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor.

## 5. Regras de negocio

- Periodicidades aceitas: `6 meses`, `1 ano`, `2 anos`.
- Datas Excel numericas usam conversao baseada no serial do Excel.
- Nomes de vendedores sao normalizados em uppercase e com trim.
- RLS e a fonte de autorizacao por linha; o frontend nunca deve ser tratado como autoridade.
- A chave anonima do Supabase pode estar no cliente, desde que RLS e grants estejam corretos.
- A service role nunca deve ser exposta ao bundle client-side.

## 6. Parametrizacao publica

As informacoes abaixo devem vir de variaveis de ambiente:

- Nome do app.
- Nome da empresa.
- Tagline.
- Logos.
- Cores principais do tema.
- Credito publico do autor.
- Janela padrao de protecao.

## 7. Fora de escopo

- Notificacoes push.
- Integracao WhatsApp.
- E-mail automatico.
- Relatorios PDF.
- Aplicativo mobile nativo.
- Multi-tenant completo.
