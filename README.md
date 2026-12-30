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
4. Em **Connect**, copie a URL do **Transaction pooler** para `DATABASE_URL` e troque o marcador pela senha. Caracteres especiais na senha precisam ser codificados para URL. Não acrescente `sslmode`: o código já exige TLS e confere o certificado do Supabase (`src/server/db/ssl.ts`).
5. Gere `IP_HASH_SECRET` com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
6. Aplique as migrações, carregue perguntas fictícias e rode os testes de nuvem:

```bash
npm run db:migrate
npm run db:seed-dev
npm run test:cloud
```

`db:seed-dev` publica perguntas fictícias para testar o jogo e só roda com `APP_ENV=development`. Para retirá-las, use `npm run db:seed-dev -- --archive`.

`SUPABASE_SECRET_KEY` e `DATABASE_URL` dão acesso total ao banco. Não as compartilhe nem as versione.

## Login com Google

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto, configure a tela de consentimento e crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**.
2. Em **URIs de redirecionamento autorizados**, inclua `https://<projeto>.supabase.co/auth/v1/callback`.
3. No Supabase, em **Authentication > Sign In / Providers > Google**, ative o provedor e cole o ID e a chave secreta do cliente.
4. Em **Authentication > URL Configuration**, defina a **Site URL** e inclua em **Redirect URLs** `http://localhost:3000/auth/callback**` e o equivalente do domínio de produção.
5. Em produção, desative o provedor **Email**: o site só usa Google. Em desenvolvimento, mantenha-o ativo, pois o e2e cria sessões de teste com ele.

## Primeiro administrador

A pessoa entra no site uma vez com o Google. Depois, no **SQL Editor** do Supabase:

```sql
update public.profiles set role = admin
where id = (select id from auth.users where email = pessoa@exemplo.com);
```

O link **Administração** passa a aparecer no perfil dela.

## Perguntas

`content/questions.json` tem as 60 perguntas iniciais, escritas a partir da documentação oficial em 29/12/2026.

1. `npm run questions:import` cria as novas como **em revisão** e não altera as que já existem.
2. Uma pessoa revisa, corrige e publica cada uma em `/pt/admin/questions`. Só as publicadas são sorteadas, e são necessárias ao menos 5 por nível.
3. Repita a conferência com a documentação a cada 3 meses.

## Publicar na Vercel

1. Crie um projeto Supabase **de produção** e aplique as migrações nele, com um arquivo de ambiente próprio: `node --env-file=.env.producao scripts/migrate.ts`. O Git ignora arquivos `.env*`.
2. Importe o repositório na Vercel e cadastre as variáveis de `.env.example` com os valores de produção: `APP_ENV=production`, a URL pública em `NEXT_PUBLIC_SITE_URL`, um `IP_HASH_SECRET` novo, `CRON_SECRET` e `CONTACT_EMAIL`.
3. Em `vercel.json`, ajuste `regions` para a região do banco: `cle1` para Ohio (`us-east-2`) ou `gru1` para São Paulo (`sa-east-1`). Longe do banco, cada resposta fica lenta.
4. Configure o login com Google, defina o primeiro administrador, importe e revise as perguntas.

A limpeza diária em `vercel.json` apaga partidas de visitantes com mais de 30 dias e depende de `CRON_SECRET`.

## Comandos

| Comando | Função |
|---|---|
| `npm run lint` / `npm run typecheck` | Análise do código e dos tipos |
| `npm run test:unit` | Regras e configuração, sem banco |
| `npm run test:integration` | Banco e RLS em Postgres embutido |
| `npm run test:cloud` | Segurança e concorrência no projeto Supabase de desenvolvimento |
| `npm run build` e `npm run test:e2e` | Navegador, sobre a versão de produção e o banco de desenvolvimento |
| `npm run db:generate -- --name=<nome>` | Cria a migração após mudar o esquema |
