# SaaS Admin Dashboard

[English](./README.md) | [Português](./README.pt-BR.md)

Um dashboard full-stack de gerenciamento SaaS construído com Next.js, TypeScript, TanStack Query, Prisma, PostgreSQL, Auth.js e Upstash Redis.

A aplicação simula o workspace interno de uma equipe SaaS para monitorar receita e gerenciar clientes, planos, assinaturas, transações e membros da equipe, com permissões por função e dados realistas de demonstração.

![Visão geral do dashboard](./docs/screenshots/dashboard-light.png)

## Demo ao Vivo

**Aplicação ao vivo:** [Abrir a demo](https://saas-admin-dashboard-theta.vercel.app)

O projeto inclui contas de demonstração protegidas para que avaliadores possam testar os três níveis de permissão sem precisar criar seus próprios dados.

| Função  | Email               | Senha              |
| ------- | ------------------- | ------------------ |
| Admin   | `admin@email.com`   | `AdminDemo2026!`   |
| Manager | `manager@email.com` | `ManagerDemo2026!` |
| User    | `user@email.com`    | `UserDemo2026!`    |

> As contas públicas de demonstração são protegidas intencionalmente contra alterações que poderiam quebrar as credenciais públicas.

## Funcionalidades

- **Analytics:** receita recorrente mensal (MRR), receita recorrente anual (ARR = MRR × 12), assinaturas ativas, clientes, receita de pagamentos realizados, transações recentes e gráficos de receita, crescimento, status e distribuição de assinaturas por plano.
- **Gerenciamento:** criação, edição e exclusão protegida de clientes e planos; criação e alteração de status de assinaturas; gerenciamento da equipe restrito ao Admin.
- **Autenticação:** cadastro com workspace próprio, rotas protegidas e permissões para Admin, Manager e User.
- **Tabelas de dados:** busca, filtros por status, ordenação, paginação, skeletons de carregamento, estados vazios e de erro, diálogos de confirmação e feedback por toast.
- **Notificações:** alertas de pagamentos e assinaturas derivados dos dados do negócio, com contagem de alertas não vistos e indicadores de alertas não resolvidos. O estado de leitura é armazenado por conta no navegador.
- **Interface responsiva:** temas claro e escuro, sidebar no desktop, drawer de navegação no mobile, tabelas com rolagem horizontal, paginação responsiva e modais adaptados à viewport.

## Screenshots

### Gerenciamento de Assinaturas

![Gerenciamento de assinaturas](./docs/screenshots/subscriptions.png)

### Modo Escuro

![Dashboard em modo escuro](./docs/screenshots/dashboard-dark.png)

### Autenticação e Funções de Demonstração

![Login e contas de demonstração](./docs/screenshots/login.png)

## Permissões por Função

| Capacidade                                                    | Admin | Manager | User |
| ------------------------------------------------------------- | :---: | :-----: | :--: |
| Visualizar analytics do dashboard                             |   ✓   |    ✓    |  ✓   |
| Visualizar equipe, clientes, planos, assinaturas e transações |   ✓   |    ✓    |  ✓   |
| Criar/editar/excluir membros da equipe                        |   ✓   |    —    |  —   |
| Criar/editar/excluir clientes                                 |   ✓   |    ✓    |  —   |
| Criar/editar/excluir planos                                   |   ✓   |    ✓    |  —   |
| Criar assinaturas                                             |   ✓   |    ✓    |  —   |
| Atualizar status de assinaturas                               |   ✓   |    ✓    |  —   |
| Atualizar configurações pessoais                              |   ✓   |    ✓    |  ✓   |
| Atualizar nome do workspace                                   |   ✓   |    —    |  —   |

As permissões são aplicadas no servidor. As contas públicas de demonstração são protegidas, a exclusão da própria conta é bloqueada e a API verifica se cada workspace mantém pelo menos um Admin. Clientes e planos com histórico de assinaturas não podem ser excluídos.

## Stack Tecnológica

| Área                | Tecnologia                                                  |
| ------------------- | ----------------------------------------------------------- |
| Framework           | Next.js (App Router)                                        |
| UI                  | React + TypeScript                                          |
| Estilização         | Tailwind CSS + design tokens/estilos globais compartilhados |
| Estado do servidor  | TanStack Query                                              |
| Banco de dados      | PostgreSQL (Prisma Postgres)                                |
| ORM                 | Prisma                                                      |
| Autenticação        | Auth.js / provider de credenciais do NextAuth               |
| Validação           | Zod                                                         |
| Rate limiting      | Upstash Redis + Upstash Ratelimit                            |
| Hash de senhas      | bcryptjs                                                    |
| Gráficos            | Recharts com componentes reutilizáveis baseados em Tremor   |
| Ícones              | Lucide React + Remix Icon React                             |
| Deploy              | Vercel                                                      |
| Qualidade de código | ESLint + Prettier                                           |
| Testes              | Vitest                                                      |

## Arquitetura

```text
Page / UI
   ↓
Custom Hook / TanStack Query
   ↓
Service
   ↓
API Route
   ↓
Prisma
   ↓
PostgreSQL
```

- **Estado do servidor:** o TanStack Query gerencia carregamento e erros, cache de leituras, cancelamento de requisições e mutations. Os dados são considerados atualizados por 30 segundos por padrão; mutations bem-sucedidas invalidam as query keys relacionadas. O cache é vinculado ao usuário autenticado, workspace e função.
- **Autenticação e autorização:** o Auth.js utiliza autenticação por credenciais, senhas com hash bcrypt e sessões JWT com informações atualizadas do usuário e validação via Zod. Helpers reutilizáveis de autorização aplicam as permissões por função e workspace no servidor.
- **Segurança:** o Upstash Redis limita tentativas de login, requisições de cadastro e alterações de senha por meio de janelas deslizantes. As contas públicas de demonstração continuam sujeitas ao limite de login por IP, mas são isentas do limite adicional por conta. Operações de autenticação sujeitas ao rate limiting são recusadas de forma segura quando o serviço está indisponível. Novas senhas exigem pelo menos oito caracteres e não podem ultrapassar o limite de 72 bytes do bcrypt. Os headers de segurança incluem proteção contra enquadramento e detecção indevida de tipo de conteúdo, políticas de referrer e permissões, e diretivas específicas de Content Security Policy.
- **Integridade do banco:** o PostgreSQL utiliza `ON DELETE RESTRICT` para proteger clientes e planos referenciados por assinaturas. Um índice único parcial em `Subscription.customerId` impede mais de uma assinatura Active ou Trialing por cliente, inclusive em requisições simultâneas. Violações relevantes das restrições do banco retornam HTTP `409 Conflict`.

O Redis é usado para rate limiting; o PostgreSQL é o banco principal e o TanStack Query gerencia o cache de dados do servidor no navegador.

## Domínio da Aplicação

```text
Workspace
├── Membros da Equipe (Users)
├── Clientes
│   └── Assinaturas
│       ├── Plano
│       └── Transações
├── Planos
├── Assinaturas
└── Transações
```

Os membros da equipe utilizam o sistema administrativo; os clientes compram o produto SaaS. Os planos definem preços mensais, as assinaturas conectam clientes a planos e as transações registram eventos de pagamento (Paid, Pending, Failed ou Refunded). Clientes podem existir sem assinatura e manter várias assinaturas com status Canceled ao longo do tempo.

## Estrutura do Projeto

```text
saas-admin-dashboard/
├── docs/screenshots/     # Imagens do README
├── prisma/
│   ├── migrations/       # Alterações versionadas do banco
│   ├── schema.prisma      # Models e relações
│   └── seed.ts            # Dados de demonstração
├── public/
├── src/
│   ├── app/               # Páginas, layouts, rotas de API e Server Actions
│   ├── components/        # UI e QueryProvider
│   ├── hooks/             # Dados no cliente e lógica React
│   ├── services/          # Comunicação com APIs
│   ├── lib/               # Banco, autorização e helpers compartilhados
│   ├── constants/
│   ├── contexts/
│   ├── types/
│   ├── utils/
│   ├── auth.ts            # Configuração do Auth.js
│   └── proxy.ts           # Ponto de controle de rotas com autenticação
├── prisma.config.ts
├── vitest.config.mts
└── package.json
```

O Prisma Client gerado e os arquivos reais de variáveis de ambiente não são versionados.

## Como Executar Localmente

**Pré-requisitos:** Node.js 24 e npm, um banco PostgreSQL dedicado ao desenvolvimento e um banco Upstash Redis com credenciais REST.

### 1. Clone e instale

```bash
git clone https://github.com/Matheus-mff/saas-admin-dashboard.git
cd saas-admin-dashboard
npm ci
```

### 2. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://USER:PASSWORD@POOLED_HOST:PORT/DATABASE?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@DIRECT_HOST:PORT/DATABASE?sslmode=require"
AUTH_SECRET="YOUR_AUTH_SECRET"
UPSTASH_REDIS_REST_URL="YOUR_REDIS_REST_URL"
UPSTASH_REDIS_REST_TOKEN="YOUR_REDIS_REST_TOKEN"
```

- `DATABASE_URL` é a conexão com pooling da aplicação; `DIRECT_URL` é a conexão direta para operações da CLI do Prisma e migrations. Ambas devem apontar para o mesmo banco de **desenvolvimento**. O Prisma Postgres utiliza `pooled.db.prisma.io` e `db.prisma.io`, respectivamente. Se o provedor não oferecer pooling, ambas podem usar a mesma URL direta. Use as strings de conexão completas fornecidas pelo provedor.
- Gere um segredo de autenticação com `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
- Copie a URL REST e o token do Upstash. Mantenha todas essas variáveis no servidor e nunca faça commit das credenciais reais.

### 3. Inicialize o banco de desenvolvimento

```bash
npx prisma generate
npx prisma migrate deploy
```

Para popular o banco com o workspace de demonstração, contas, clientes, planos, assinaturas e transações, execute:

```bash
npx prisma db seed
```

> **Atenção:** o seed exclui todos os registros existentes nas tabelas da aplicação, incluindo todos os workspaces. Execute-o apenas em um banco de desenvolvimento/demo dedicado que possa ser reinicializado. Nunca execute o seed em produção.

### 4. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

### Migrations do banco de dados

Desenvolvimento e produção possuem bancos separados. Aplique migrations revisadas em cada ambiente usando sua conexão direta; o build da Vercel gera o Prisma Client, mas não aplica migrations automaticamente. A migration de integridade de assinaturas define o índice único parcial diretamente em SQL, sem usar o recurso em preview do Prisma. Preserve esse índice em futuras alterações do banco.

## Scripts e Testes

```bash
npm run dev      # Inicia o servidor de desenvolvimento
npm run lint     # Executa o ESLint
npm test         # Executa o Vitest uma vez
npm run build    # Gera o Prisma Client e cria o build de produção
npm start        # Executa o servidor de produção após o build
```

A suíte contém **19 testes automatizados em quatro arquivos**, cobrindo validação de senhas, autorização de API, rate limiting de cadastro e conflitos de assinaturas. Os testes de handlers de API simulam dependências externas, não precisam de uma conexão real com o banco ou Redis e não são testes end-to-end.

Antes de publicar alterações, executo lint, testes e um build de produção, complementados por testes manuais no banco de desenvolvimento.

## Escopo do Projeto

Este é um projeto de portfólio de administração SaaS, não um provedor real de cobrança. As transações são registros simulados, e não pagamentos reais. O workspace criado pelo seed oferece dados coerentes para analytics e fluxos de gerenciamento, enquanto o estado de leitura das notificações é armazenado localmente por conta no navegador, sem sincronização entre dispositivos.

## Autor

**Matheus Faria**

Desenvolvedor front-end com foco em React, TypeScript e Next.js.
