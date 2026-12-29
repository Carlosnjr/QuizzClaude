# Quiz Claude Code

Quiz de verdadeiro ou falso que ensina Claude Code, em português e inglês. Os requisitos estão em [prd.md](prd.md). Projeto independente, sem vínculo com a Anthropic.

## Como rodar

Requisitos: Node.js 24 ou 26. Não é preciso Docker.

```bash
npm install
npx playwright install chromium --only-shell
npm run dev
```

O site abre em <http://localhost:3000>. A interface e os testes locais funcionam sem banco configurado.

## Banco de desenvolvimento

Use um projeto Supabase **só para desenvolvimento**, separado da produção.

1. Em <https://supabase.com/dashboard>, crie um projeto na região São Paulo e guarde a senha do banco.
2. Copie `.env.example` para `.env.local`.
3. Preencha as chaves do Supabase com os valores de **Project Settings > API Keys**.
4. Em **Connect**, copie a URL do **Transaction pooler** para `DATABASE_URL` e troque o marcador pela senha. Caracteres especiais na senha precisam ser codificados para URL.
5. Gere `IP_HASH_SECRET` com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
6. Aplique as migrações e confira a segurança:

```bash
npm run db:migrate
npm run test:cloud
```

`SUPABASE_SECRET_KEY` e `DATABASE_URL` dão acesso total ao banco. Não as compartilhe nem as versione.

## Comandos

| Comando | Função |
|---|---|
| `npm run lint` / `npm run typecheck` | Análise do código e dos tipos |
| `npm run test:unit` | Regras e configuração, sem banco |
| `npm run test:integration` | Banco e RLS em Postgres embutido |
| `npm run test:cloud` | Segurança no projeto Supabase de desenvolvimento |
| `npm run build` e `npm run test:e2e` | Navegador, sobre a versão de produção |
| `npm run db:generate -- --name=<nome>` | Cria a migração após mudar o esquema |
