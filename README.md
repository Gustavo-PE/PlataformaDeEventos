# Plataforma de Eventos

Trabalho acadêmico de uma plataforma de agendamento de eventos construída com React, Node.js e Supabase.

## Interface web

A aplicação React contém:

- login e criação de conta pelo Supabase Auth;
- catálogo pesquisável de eventos;
- modal de detalhes e inscrição;
- agenda de eventos do usuário e cancelamento de inscrição;
- painel administrativo para criar, publicar e cancelar eventos;
- gerenciamento e cadastro de locais;
- layout responsivo para desktop e celular;
- modo demonstração automático enquanto o Supabase não estiver configurado.

Para executar o frontend:

```bash
npm install
cp .env.example .env
npm run dev
```

Sem um `.env` válido, a aplicação utiliza dados locais de demonstração. Depois de preencher `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, autenticação, eventos, locais e inscrições passam a usar o banco com RLS.

## Escopo inicial do banco

- cadastro e perfil de usuários integrado ao Supabase Auth;
- papéis `client` e `admin`;
- cadastro de locais e controle de capacidade;
- cadastro de eventos, com bloqueio de conflito de horários no mesmo local;
- inscrição e cancelamento de inscrição em eventos;
- Row Level Security (RLS) em todas as tabelas públicas;
- inscrição transacional, evitando vagas acima da capacidade do evento.

## Estrutura do Supabase

```text
supabase/
├── config.toml
├── migrations/
│   └── 20261202120000_initial_schema.sql
└── seed.sql
```

### Regras de acesso

| Recurso | Cliente | Admin |
|---|---|---|
| Próprio perfil | visualizar e editar nome/telefone | mesmas ações no próprio perfil |
| Locais ativos | visualizar | visualizar e gerenciar |
| Eventos publicados | visualizar | visualizar e gerenciar todos os eventos |
| Próprias inscrições | visualizar, inscrever-se e cancelar | mesmas ações |
| Inscrições de outros usuários | sem acesso | visualizar |

O navegador usa somente a chave `anon`. A chave `service_role` nunca deve ser usada no React.

## Executando localmente

Pré-requisitos: Docker e [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).

```bash
supabase start
supabase db reset
```

O segundo comando aplica as migrations e carrega os dados de desenvolvimento de `supabase/seed.sql`.

Para conferir se o banco remoto está sincronizado:

```bash
supabase link --project-ref SEU_PROJECT_REF
supabase db push --dry-run
supabase db push
```

Copie `.env.example` para `.env` e preencha a URL e a chave pública (`anon`) mostradas nas configurações de API do projeto Supabase.

## Definindo o primeiro administrador

1. Cadastre o usuário normalmente pelo Supabase Auth.
2. No SQL Editor do Supabase, execute o comando abaixo com o e-mail correto:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id
  from auth.users
  where email = 'admin@exemplo.com'
);
```

Usuários criados pelo aplicativo sempre recebem o papel `client`. O papel não pode ser alterado pela API pública.

## Operações de inscrição

As tabelas não aceitam escrita direta de inscrições pelo frontend. Isso evita contornar a capacidade do evento. Use as funções RPC:

```ts
await supabase.rpc('register_for_event', { p_event_id: eventId })
await supabase.rpc('cancel_event_registration', { p_event_id: eventId })
```
