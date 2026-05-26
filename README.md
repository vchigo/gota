# gota

Sistema web para equipes comerciais acompanharem ciclos de reposicao de refis de filtros de agua, com cadastro de clientes, registro de contatos e protecao temporaria do cliente por vendedor.

O repositorio e publico e generico: marca, nome da empresa, logos, cores e chaves ficam fora do codigo e sao injetados via variaveis de ambiente. Qualquer empresa do segmento consegue clonar, configurar o `.env` e usar.

## Origem do projeto

O projeto comecou como um experimento no [Jules](https://jules.google.com/) para avaliar a qualidade do codigo gerado pela plataforma. A partir do esqueleto inicial, o sistema foi sendo ajustado conforme as necessidades reais foram aparecendo, com um objetivo bem concreto: melhorar o fluxo de cadastro de contatos e troca de refis dos vendedores de uma empresa de purificacao de agua que ate entao trabalhava com planilhas Excel de baixa qualidade.

A ideia era resolver o problema de forma simples e barata, centralizando tudo em um unico lugar capaz de:

- Importar uma lista de clientes vinda de uma planilha sem se preocupar com sujeira nos dados.
- Mostrar para o vendedor, de forma visual e direta, quais clientes estao proximos do vencimento do refil.
- Registrar contato, status, observacoes e proximo retorno em poucos cliques.
- Garantir que dois vendedores nao tropecem no mesmo cliente, atraves de uma protecao automatica de 60 dias.

O resultado e este projeto: um Next.js 14 + Supabase enxuto, com identidade visual parametrizavel e custo de operacao quase zero (Supabase free tier + Vercel hobby).

## Stack

- Next.js 14 App Router
- TypeScript strict
- Tailwind CSS
- Framer Motion + Lucide React + Google Fonts
- Supabase (Auth, PostgreSQL e RLS)
- Vitest
- `xlsx` para leitura de planilhas no frontend

## Screenshots

### Tela Inicial
![Tela Inicial](docs/screenshots/Tela-Inicial.png)

### Painel Gerencial
![Painel Gerencial](docs/screenshots/Painel-Gerencial.png)

### Contatos do Cliente
![Contatos do Cliente](docs/screenshots/Contatos-Cliente.png)

### Registro de Contato
![Registro de Contato](docs/screenshots/Registro-Contato.png)

### Importar Planilha
![Importar Planilha](docs/screenshots/Importar-Planilha.png)

### Controle de Usuários
![Controle de Usuários](docs/screenshots/Controle-Usuarios.png)

## Setup local

1. Instale as dependencias:

```powershell
npm install
```

2. Copie `.env.example` para `.env.local` e preencha as variaveis.

3. Rode o servidor:

```powershell
npm run dev
```

4. Acesse `http://localhost:3000`.

## Variaveis de ambiente

As variaveis publicas (`NEXT_PUBLIC_*`) podem ir para o bundle do navegador. A `SUPABASE_SERVICE_ROLE_KEY` nunca deve ser usada em componentes client-side.

Consulte `.env.example` para a lista completa:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_COMPANY_NAME`
- `NEXT_PUBLIC_COMPANY_TAGLINE`
- `NEXT_PUBLIC_LOGO_HORIZONTAL_URL`
- `NEXT_PUBLIC_LOGO_ICON_URL`
- `NEXT_PUBLIC_THEME_PRIMARY`
- `NEXT_PUBLIC_THEME_PRIMARY_DARK`
- `NEXT_PUBLIC_THEME_PRIMARY_LIGHT`
- `NEXT_PUBLIC_THEME_ACCENT`
- `NEXT_PUBLIC_AUTHOR_NAME`
- `NEXT_PUBLIC_AUTHOR_URL`
- `NEXT_PUBLIC_PROTECAO_DIAS`

## Logos e favicon

O projeto inclui um SVG flat de gota como identidade padrao em `public/branding/icon.svg`. O mesmo desenho fica em `app/icon.svg`, que o Next 14 usa automaticamente como favicon da aba do navegador.

Para customizar:

- `NEXT_PUBLIC_LOGO_ICON_URL` aceita um caminho em `/public` (ex.: `/branding/cliente.svg`) ou uma URL HTTPS (Supabase Storage, CDN).
- `NEXT_PUBLIC_LOGO_HORIZONTAL_URL` e opcional. Quando vazio, o header compoe `icone + nome do app`. Quando preenchido, o app passa a renderizar a imagem informada como logo horizontal.
- Para trocar o favicon, substitua `app/icon.svg` pelo asset do cliente mantendo o mesmo nome de arquivo.

## Supabase

As migrations ficam em `supabase/migrations`.

Fluxo recomendado para um projeto novo:

1. Crie um projeto Supabase.
2. Configure as variaveis de ambiente.
3. Rode as migrations com Supabase CLI.
4. Crie o primeiro usuario no Supabase Auth com `user_metadata` contendo `nome` e `role: "gerente"`.
5. Acesse o app e gerencie os demais usuarios pela tela de usuarios.

## Deploy na Vercel

1. Configure todas as variaveis de `.env.example` no projeto da Vercel.
2. Garanta que `SUPABASE_SERVICE_ROLE_KEY` esteja definida apenas como variavel de servidor.
3. Rode o deploy.
4. Apos rotacionar chaves Supabase, atualize as variaveis na Vercel e faca redeploy.

## Scripts

```powershell
npm run dev
npm run build
npm run lint
npm test
```

## Documentacao

O PRD anonimo fica em `docs/PRD.md`.

## Licenca

[MIT](./LICENSE).