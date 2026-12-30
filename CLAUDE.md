# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## O projeto

Quiz web de verdadeiro ou falso que ensina Claude Code, em português e inglês. O `prd.md` é a fonte da verdade: leia a seção relevante antes de implementar. As regras de negócio são numeradas (RN01 a RN30, seção 5) e o escopo está na seção 4.

- Trabalhe uma fase por vez (seção 15), com pausa para aprovação ao final de cada uma. **Concluídas: fases 1 a 5. Na fase 6, faltam as ações de uma pessoa: revisar as 60 perguntas, ativar o Google e publicar (passo a passo no README).**
- Se uma regra for ambígua ou inviável, pergunte em vez de presumir.
- Itens marcados com **[D]** foram decididos pelo dono do produto; não os altere sem confirmação.

## Comandos

```bash
npm run dev
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration          # PGlite, sem Docker
npm run test:cloud                # exige .env.local
npm run build && npm run test:e2e # o e2e usa a versão de produção já construída
npx vitest run tests/unit/env.test.ts -t "nome do teste"
npx playwright test tests/e2e/layout.spec.ts --project=desktop
npm run db:generate -- --name=<nome>  # após mudar src/server/db/schema.ts
npm run db:migrate                    # aplica no banco de .env.local
npm run db:seed-dev                   # perguntas fictícias; só em desenvolvimento
npm run questions:import              # content/questions.json, como in_review
```

A máquina de desenvolvimento tem 8 GB de RAM. Lint, tipos, unidade e integração podem rodar em paralelo; build e e2e, em sequência.

## Arquitetura

- **`src/domain`**: regras de negócio em funções puras, sem banco. Usa imports relativos, pois o drizzle-kit também carrega esses arquivos.
- **`src/server`**: acesso a dados, autorização e actions. É o único caminho de escrita. As funções recebem o banco (`Db`) por parâmetro e não conferem sessão; quem confere são as actions e páginas, com `getOwner`, `getUser` e `requireAdmin` de `session.ts`.
- **`src/app/[locale]`**: contém o layout raiz; não há `src/app/layout.tsx`. O idioma vem de `next/root-params` em `src/i18n/request.ts`. Server Actions não têm root params e precisam passar o `locale` explicitamente.
- **`src/proxy.ts`**: renova a sessão do Supabase e detecta o idioma.
- Cada página em `admin/` chama `requireAdmin`: o layout não protege as páginas.
- Links internos usam `@/i18n/navigation`, não `next/link`.
- shadcn/ui está configurado em `components.json`; os componentes são adicionados quando necessários.

### Banco

- Drizzle acessa o Postgres por `DATABASE_URL`; `supabase-js` serve só para login e sessão. Essa conexão **ignora a RLS**, então toda operação confere o dono do recurso e, em admin, `role = 'admin'`.
- O navegador não acessa nenhuma tabela: RLS ativa, nenhuma policy e permissões revogadas. Tabela nova precisa de `.enableRLS()` e deve entrar na lista de `tests/integration/security.test.ts`, que falha se for esquecida.
- Função SQL nova precisa de `revoke execute ... from public` explícito.
- RLS, gatilhos e funções ficam em migrações manuais: `npx drizzle-kit generate --custom --name=<nome>`.
- `tests/helpers/db.ts` simula o que o Supabase fornece e aplica as migrações reais. O PGlite tem conexão única, então concorrência se testa em `tests/cloud`.

### Restrições que atravessam o sistema

- **O gabarito nunca chega ao navegador antes da resposta**, nem em HTML, dados de página ou API.
- `submitAnswer` é idempotente. A 20ª resposta, a pontuação e as conquistas são gravadas em uma única transação.
- Uma partida pertence a um `user_id` **ou** a um `guest_token_hash`. No login, `claimGuestGames` transfere as partidas do visitante, preenche `claimed_at` e avalia conquistas.
- Datas são gravadas em UTC, mas a sequência de dias e a semana do ranking usam `America/Sao_Paulo`.

## Conteúdo das perguntas

- Escreva perguntas consultando a documentação atual (índice em `https://code.claude.com/docs/llms.txt`), nunca de memória. Diretrizes de redação na seção 6.2.
- Perguntas geradas por IA entram como `in_review`. **Nunca as aprove ou publique em produção**; isso cabe a uma pessoa.
- Perguntas fictícias publicadas só podem existir no projeto Supabase de desenvolvimento.
- Todo texto de interface e toda pergunta precisam existir em PT e EN.
