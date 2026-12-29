# PRD: Quiz Claude Code

| Campo | Valor |
|---|---|
| Versão | 1.1 |
| Data | 29/12/2026 |
| Status | Pronto para desenvolvimento |
| Nome do produto | "Quiz Claude Code" (provisório) |

**Origem das decisões:** itens marcados com **[D]** foram decididos pelo dono do produto no brainstorm. Os demais são propostas deste PRD e podem ser ajustados.

---

# Parte 1: Negócio

## 1. Visão geral

Plataforma web de perguntas **verdadeiro ou falso** que ensina Claude Code. Cada partida conduz a pessoa por uma trilha única, de conceitos de negócio até recursos avançados. Toda resposta, certa ou errada, vem com uma explicação e um link para a documentação oficial.

**Problema:** quem quer aprender Claude Code encontra uma documentação extensa e não sabe por onde começar nem o que ainda não domina.

**Proposta de valor:** em cerca de 10 minutos, a pessoa aprende algo novo, descobre seus pontos fracos e sai com links para estudar.

## 2. Objetivos e métricas

O objetivo principal é **ensinar [D]**. Ranking, conquistas e certificado servem para motivar; em caso de conflito, o aprendizado vem primeiro.

As metas abaixo são hipóteses iniciais, a revisar após 30 dias de uso.

| Métrica | Como medir | Meta |
|---|---|---|
| Conclusão | Partidas concluídas / iniciadas | ≥ 60% |
| Retorno | Usuários logados com 2+ partidas concluídas | ≥ 30% |
| Evolução | Média de acertos da 2ª partida menos a da 1ª | ≥ +2 acertos |
| Conversão de visitante | Visitantes que concluem e fazem login, nos últimos 30 dias | ≥ 25% |

A evolução pode refletir perguntas repetidas (ver seção 11), então deve ser lida com cautela.

## 3. Público [D]

Da área de negócios até desenvolvedores avançados.

| Perfil | O que busca | Como o produto atende |
|---|---|---|
| Negócio e gestão | Entender o que é, para que serve, riscos e custos | Nível 1 sem jargão; explicações em linguagem simples |
| Dev iniciante | Instalar e usar no dia a dia | Níveis 2 e 3 |
| Dev avançado | Validar domínio e achar lacunas | Níveis 3 e 4, desempenho por tema, certificado |

## 4. Escopo

**Na primeira versão:**
- Partida de 20 perguntas com progressão única [D]
- Modo visitante e login com Google [D]
- Explicação após cada resposta [D]
- Ranking semanal e geral [D]
- Certificado, conquistas, sequência de dias e desempenho por tema [D]
- Português e inglês [D]
- Painel administrativo para revisar e publicar perguntas [D]
- Banco inicial de 60 perguntas [D]

**Fora da primeira versão:** outros tipos de pergunta, modo ao vivo, turmas e grupos, cronômetro, geração de perguntas por IA dentro do painel, aplicativo nativo, pagamentos, outros provedores de login e envio de e-mails.

## 5. Regras de negócio

### 5.1 Partida
- **RN01:** cada partida tem 20 perguntas, 5 por nível, nesta ordem: Negócio, Iniciante, Intermediário, Avançado.
- **RN02:** todos passam pelos 4 níveis. Não há escolha de nível nem nota mínima para avançar.
- **RN03:** ao responder, a pessoa vê se acertou, a explicação e o link da documentação, e então avança manualmente.
- **RN04:** a resposta é definitiva. Não é possível voltar, pular ou alterar.
- **RN05:** não há limite de tempo.
- **RN06:** o sorteio, feito dentro de cada nível, prioriza perguntas que a pessoa ainda não viu; depois, as vistas há mais tempo. Não há repetição na mesma partida. "Vista" significa respondida em qualquer partida, inclusive abandonada.
- **RN07:** cada jogador tem no máximo uma partida em andamento, que pode ser retomada. Iniciar outra exige confirmação e marca a anterior como abandonada.

### 5.2 Pontuação e ranking
- **RN08:** cada acerto vale 1 ponto, com máximo de 20 **[D]**.
- **RN09:** só partidas concluídas de usuários logados entram no ranking.
- **RN10:** cada pessoa aparece uma vez por ranking, com sua melhor partida no período.
- **RN11:** desempate, nesta ordem: mais acertos no nível Avançado; mais acertos no Intermediário; quem concluiu primeiro.
- **RN12:** a semana começa na segunda-feira às 00:00 no fuso `America/Sao_Paulo`. Vale a data de conclusão.
- **RN13:** o ranking exibe os 50 primeiros e a posição da própria pessoa, mesmo fora desse grupo.
- **RN14:** o ranking mostra apenas o apelido, nunca o nome ou o e-mail do Google.

### 5.3 Visitante
- **RN15:** o visitante joga a partida completa, com explicações e resultado, sem criar conta.
- **RN16:** ranking, certificado, conquistas e histórico exigem login.
- **RN17:** ao fazer login no mesmo navegador, as partidas do visitante passam para a conta, inclusive se a conta já existia. Isso vale por 7 dias a partir do início da partida.
- **RN18:** se a conta já tiver uma partida em andamento, ela é mantida, e a do visitante em andamento é marcada como abandonada.

### 5.4 Certificado
- **RN19:** é liberado com **16 ou mais acertos (80%) [D]** em uma partida concluída por usuário logado.
- **RN20:** contém nome escolhido pela pessoa, pontuação, data, idioma e código único, com página pública de verificação.
- **RN21:** cada pessoa tem um único certificado, atualizado se ela obtiver pontuação maior. O código não muda.
- **RN22:** deve exibir: "Certificado de um projeto independente, sem vínculo com a Anthropic".

### 5.5 Conquistas e sequência
- **RN23:** a sequência conta dias consecutivos, no fuso `America/Sao_Paulo`, com ao menos uma partida concluída.
- **RN24:** cada conquista é concedida uma única vez.

| Código | Conquista | Critério |
|---|---|---|
| `first_game` | Primeiro passo | Concluir a 1ª partida |
| `level_business` | Visão de negócio | 5/5 no nível Negócio |
| `level_advanced` | Especialista | 5/5 no nível Avançado |
| `certified` | Certificado | Obter 16+ acertos |
| `perfect` | Gabarito | Obter 20/20 |
| `streak_3` | Constância | 3 dias seguidos |
| `streak_7` | Semana completa | 7 dias seguidos |
| `ten_games` | Veterano | Concluir 10 partidas |

### 5.6 Perguntas
- **RN25:** estados: `draft`, `in_review`, `published`, `archived`. Só `published` é sorteada.
- **RN26:** **toda pergunta gerada por IA precisa de aprovação humana antes de ser publicada [D].** O Claude Code nunca deve aprovar ou publicar perguntas em produção.
- **RN27:** para publicar, são obrigatórios: textos em PT e EN, explicação em PT e EN, URL da fonte oficial, tema, nível e resposta.
- **RN28:** uma partida só pode começar se houver pelo menos 5 perguntas publicadas por nível. Caso contrário, mostrar uma mensagem amigável.
- **RN29:** jogadores podem reportar erro em uma pergunta já respondida. Os relatos aparecem no painel.
- **RN30:** perguntas já usadas em partidas são arquivadas, nunca excluídas. Mudar o gabarito não recalcula partidas antigas.

## 6. Conteúdo

### 6.1 Distribuição: 60 perguntas, 15 por nível

| Nível | Código | Temas principais |
|---|---|---|
| 1. Negócio | `business` | O que é, casos de uso, onde funciona, segurança e privacidade, custos |
| 2. Iniciante | `beginner` | Instalação, primeiros comandos, CLAUDE.md, contexto, boas práticas |
| 3. Intermediário | `intermediate` | Permissões, modos, configurações, MCP, skills, fluxo com Git |
| 4. Avançado | `advanced` | Hooks, subagentes, plugins, uso programático, GitHub Actions |

**Códigos de tema** (cada pergunta tem exatamente um): `fundamentals`, `security`, `costs`, `context_memory`, `permissions`, `configuration`, `mcp`, `skills_plugins`, `hooks`, `subagents`, `automation`, `workflow`.

### 6.2 Diretrizes de redação
1. Uma única ideia por afirmação, com até 200 caracteres.
2. A afirmação deve ser inequivocamente verdadeira ou falsa segundo a documentação oficial.
3. Sem pegadinhas de redação, dupla negação ou termos como "sempre" e "nunca" que entreguem a resposta.
4. Explicação de até 400 caracteres, dizendo **por que** é verdadeira ou falsa.
5. Em cada nível, 7 ou 8 perguntas verdadeiras e o restante falsas.
6. Evitar fatos voláteis: preços, limites, números de versão e nomes de modelos.
7. Nível Negócio sem jargão técnico.
8. A versão em inglês deve ter o mesmo sentido e a mesma resposta, sem tradução literal forçada.

### 6.3 Processo de criação
1. O Claude Code **consulta a documentação atual**, a partir do índice `https://code.claude.com/docs/llms.txt`, e não escreve de memória.
2. Gera `content/questions.json` com as 60 perguntas e registra a data da consulta.
3. Um script valida e importa tudo como `in_review`.
4. Uma pessoa revisa, corrige e publica pelo painel.
5. A cada 3 meses, as perguntas são revalidadas com a documentação.

### 6.4 Perguntas de exemplo

Conferidas com a documentação em 29/12/2026. Também devem passar pela revisão humana.

| Nível | Tema | Afirmação | Resposta | Explicação | Fonte |
|---|---|---|---|---|---|
| Negócio | `fundamentals` | O Claude Code só pode ser usado no terminal. | Falso | Também está disponível em extensões de IDE, aplicativo desktop e na web. | [overview](https://code.claude.com/docs/en/overview) |
| Iniciante | `context_memory` | O arquivo CLAUDE.md é lido pelo Claude Code no início de cada sessão. | Verdadeiro | Ele guarda instruções persistentes, como padrões e comandos do projeto. | [memory](https://code.claude.com/docs/en/memory) |
| Iniciante | `context_memory` | O comando `/clear` mantém no contexto o histórico da conversa atual. | Falso | Ele inicia uma nova conversa com contexto vazio. Para liberar espaço e continuar a mesma conversa, use `/compact`. | [commands](https://code.claude.com/docs/en/commands) |
| Intermediário | `mcp` | O MCP permite conectar o Claude Code a ferramentas e fontes de dados externas. | Verdadeiro | O Model Context Protocol é o meio de conexão com ferramentas e dados externos. | [mcp](https://code.claude.com/docs/en/mcp) |
| Intermediário | `permissions` | Se uma regra `allow` e uma `deny` se aplicam à mesma ação, vale a `allow`. | Falso | A ordem de avaliação é deny, ask e allow. A primeira correspondência decide, então `deny` prevalece. | [permissions](https://code.claude.com/docs/en/permissions) |
| Avançado | `hooks` | Um hook `PreToolUse` que termina com código de saída 2 bloqueia a chamada da ferramenta. | Verdadeiro | O código 2 sinaliza bloqueio, e em `PreToolUse` a ferramenta não é executada. | [hooks](https://code.claude.com/docs/en/hooks) |

---

# Parte 2: Experiência

## 7. Telas

Rotas prefixadas pelo idioma: `/pt/...` e `/en/...`. A raiz redireciona conforme o idioma do navegador, com português como padrão. Os segmentos são iguais nos dois idiomas.

| Rota | Tela | Acesso | Conteúdo |
|---|---|---|---|
| `/` | Início | Todos | Proposta, "Começar agora", "Entrar com Google", como funciona |
| `/play` | Partida | Todos | Nível, progresso (ex.: 7/20), afirmação, botões, retorno da resposta |
| `/result/[id]` | Resultado | Dono da partida | Pontuação, acertos por nível e tema, revisão das erradas, próximos passos |
| `/ranking` | Ranking | Todos | Abas Semanal e Geral |
| `/profile` | Perfil | Logado | Histórico, sequência, conquistas, desempenho por tema, apelido, exclusão da conta |
| `/certificate/[code]` | Certificado | Público | Dados do certificado, baixar imagem, compartilhar no LinkedIn |
| `/privacy` | Privacidade | Todos | Dados coletados, finalidade, como excluir |
| `/admin/questions` | Perguntas | Admin | Lista com filtros, edição lado a lado PT/EN, mudança de estado |
| `/admin/reports` | Relatos | Admin | Relatos abertos e resolvidos |
| `/admin` | Indicadores | Admin | Métricas da seção 2 e taxa de acerto por pergunta |

### Fluxo principal
1. A pessoa clica em "Começar agora" e joga como visitante ou logada.
2. Lê a afirmação e escolhe **Verdadeiro** ou **Falso**.
3. Vê o resultado, a explicação e o link; clica em "Próxima".
4. Ao mudar de nível, vê uma transição curta com o nome do novo nível.
5. Ao final, vê o resultado. O visitante é convidado a entrar para salvar a partida.
6. No primeiro login, define um apelido único de 3 a 20 caracteres.

## 8. Design: limpo e claro [D]

- Fundo claro, muito espaço em branco, uma cor de destaque e tipografia sem serifa legível.
- Uma pergunta por tela, sem distrações.
- Pensado primeiro para celular, a partir de 360 px de largura.
- Verde e vermelho sempre acompanhados de ícone e texto.
- Animações discretas, respeitando `prefers-reduced-motion`.
- Atalhos no computador: `V`/`T` para verdadeiro, `F` para falso, `Enter` para avançar.
- Acessibilidade WCAG 2.2 AA: contraste, foco visível, navegação por teclado e resultado anunciado a leitores de tela.
- **Marca:** não usar logotipos da Anthropic nem sugerir produto oficial. O rodapé informa que o projeto é independente.

---

# Parte 3: Técnica

## 9. Arquitetura

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js (App Router) com TypeScript em modo `strict` **[D]** |
| Interface | Tailwind CSS e shadcn/ui |
| Idiomas | next-intl |
| Banco e login | Supabase: Postgres e Auth com Google **[D]** |
| Acesso ao banco | Drizzle ORM no servidor, por `DATABASE_URL`; `supabase-js` só para login e sessão |
| Validação | Zod |
| Testes | Vitest, PGlite (Postgres embutido, sem Docker) e Playwright |
| Hospedagem | Vercel **[D]** |

Usar as versões estáveis mais recentes e consultar a documentação atual de cada biblioteca antes de configurá-la, em especial a integração Supabase com Next.js.

**Princípios:**
1. **O servidor é a autoridade.** Sorteio, correção, pontuação, conquistas e certificado são calculados no servidor.
2. **O gabarito nunca chega ao navegador antes da resposta**, nem em HTML, dados de página ou respostas de API.
3. O navegador não grava diretamente no banco. Escritas passam por Server Actions ou Route Handlers.
4. Regras de negócio ficam em funções puras em `src/domain`, testáveis sem banco.

### Estrutura sugerida

```
content/questions.json      # banco inicial de perguntas
messages/{pt,en}.json       # textos da interface
scripts/import-questions.ts # valida e importa como in_review
supabase/migrations/        # esquema, RLS e funções SQL
src/app/[locale]/           # rotas
src/components/
src/domain/                 # sorteio, pontuação, sequência, conquistas
src/server/                 # acesso a dados, autorização, actions
tests/{unit,integration,e2e}/
```

## 10. Modelo de dados

Chaves `uuid` e datas `timestamptz` em UTC, salvo indicação contrária.

**`profiles`**: `id` (FK `auth.users`), `nickname` (único, sem diferenciar maiúsculas; nulo até o primeiro acesso), `role` (`player` | `admin`, padrão `player`), `locale`, `created_at`

**`questions`**: `id`, `slug` (único, usado na importação), `level`, `topic`, `answer` (boolean), `source_url`, `status`, `verified_at`, `reviewed_by`, `published_at`, `created_at`, `updated_at`

**`question_translations`**: `question_id`, `locale` (`pt` | `en`), `statement`, `explanation`. PK (`question_id`, `locale`)

**`games`**: `id`, `user_id` (nulo para visitante), `guest_token_hash` (nulo para logado), `claimed_at` (quando a partida de visitante passou para a conta), `locale`, `status` (`in_progress` | `completed` | `abandoned`), `score`, `score_intermediate`, `score_advanced`, `started_at`, `completed_at`
- Restrição: exatamente um entre `user_id` e `guest_token_hash` preenchido.
- Índices únicos parciais: uma partida `in_progress` por `user_id` e por `guest_token_hash`.

**`game_questions`**: `game_id`, `position` (1 a 20), `question_id`, `answer_given` (boolean, nulo), `is_correct` (nulo), `answered_at`. PK (`game_id`, `position`); único (`game_id`, `question_id`)

**`user_achievements`**: `user_id`, `code`, `game_id`, `earned_at`. PK (`user_id`, `code`)

**`certificates`**: `id`, `code` (único, aleatório, não sequencial), `user_id` (único), `game_id`, `display_name`, `score`, `locale`, `issued_at`

**`question_reports`**: `id`, `question_id`, `game_id`, `message` (até 500 caracteres), `status` (`open` | `resolved`), `created_at`. Único (`game_id`, `question_id`)

**`rate_limits`**: `ip_hash`, `window_start`, `count`. PK (`ip_hash`, `window_start`)

A sequência de dias e o desempenho por tema são calculados a partir das partidas, sem tabela própria. O ranking é uma função SQL que recebe o período e aplica RN09 a RN14.

## 11. Operações do servidor

| Operação | Entrada | Comportamento |
|---|---|---|
| `startGame` | `locale`, `abandonCurrent` | Sorteia 20 perguntas; retorna a primeira, sem gabarito |
| `getCurrentGame` | nenhuma | Retorna a partida em andamento e a pergunta atual |
| `submitAnswer` | `gameId`, `position`, `answer` | Valida dono e posição, grava, retorna acerto, explicação e link; na 20ª, conclui a partida |
| `claimGuestGames` | cookie | Após o login, transfere as partidas (RN17 e RN18) |
| `getLeaderboard` | `weekly` ou `all_time` | Top 50 e posição própria |
| `issueCertificate` | `gameId`, `displayName` | Valida RN19 e cria ou atualiza o certificado |
| `reportQuestion` | `gameId`, `questionId`, `message` | Só para pergunta já respondida na própria partida |
| `updateNickname` | `nickname` | Valida formato e unicidade |
| `deleteAccount` | confirmação | Remove a conta e os dados vinculados |
| Admin | vários | Listar, editar, mudar estado, resolver relatos |

**Regras de implementação:**
- `submitAnswer` é **idempotente**: um segundo envio da mesma posição devolve o resultado já gravado, sem alterá-lo.
- Gravar a 20ª resposta, calcular a pontuação e conceder conquistas ocorre em uma única transação.
- Conquistas também são avaliadas em `claimGuestGames`, processando as partidas em ordem de conclusão.
- **Visitante:** token aleatório em cookie `httpOnly`, `secure` e `sameSite=lax`, válido por 7 dias. O banco guarda somente o hash.
- Trocar o idioma durante a partida muda os textos, mas não as perguntas nem o progresso.

**Consequência do banco de 60 perguntas:** como cada partida usa 20, a pessoa verá todas em 3 partidas. A partir daí, a nota pode medir memorização. Isso afeta principalmente ranking e certificado; ampliar o banco para 120 é a primeira evolução recomendada.

## 12. Segurança e privacidade

- RLS ativada em **todas** as tabelas. `questions`, `question_translations`, `games` e `game_questions` não têm leitura direta pelo navegador.
- A chave administrativa do Supabase e a `DATABASE_URL` existem apenas no servidor, nunca em variável `NEXT_PUBLIC_*`.
- Como elas ignoram a RLS, toda operação confere no servidor o dono do recurso, e toda operação de admin confere `role = 'admin'`.
- O usuário não pode alterar o próprio `role`. O primeiro admin é definido por SQL, documentado no README.
- Entradas validadas com Zod; textos de usuários sempre renderizados com escape.
- Limite de criação de partidas por hash de IP, com valor inicial de 200 por hora, para não bloquear turmas na mesma rede.
- **LGPD:** coletar somente o necessário, publicar a política de privacidade, permitir exclusão da conta e apagar partidas de visitantes não vinculadas após 30 dias.
- O nome no certificado é público; avisar antes da emissão.

## 13. Requisitos não funcionais

| Requisito | Alvo |
|---|---|
| Resposta de `submitAnswer` | p95 abaixo de 500 ms |
| Carregamento (LCP) em celular | abaixo de 2,5 s |
| Lighthouse, acessibilidade | ≥ 95 |
| Navegadores | Duas últimas versões de Chrome, Edge, Firefox e Safari |
| Falha de rede ao responder | Mensagem com "Tentar novamente", sem perder o progresso |

## 14. Configuração

Criar `.env.example` com os nomes, sem valores reais:

```
APP_ENV=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
DATABASE_URL=
IP_HASH_SECRET=
```

**Ações que dependem de uma pessoa:** criar o projeto no Supabase, configurar o OAuth no Google Cloud, criar o projeto na Vercel e verificar se os planos gratuitos atendem ao uso pretendido. O README deve trazer o passo a passo.

### Formato de `content/questions.json`

```json
[
  {
    "slug": "clear-command-context",
    "level": "beginner",
    "topic": "context_memory",
    "answer": false,
    "sourceUrl": "https://code.claude.com/docs/en/commands",
    "verifiedAt": "2026-12-29",
    "translations": {
      "pt": {
        "statement": "O comando /clear mantém no contexto o histórico da conversa atual.",
        "explanation": "Ele inicia uma nova conversa com contexto vazio. Para continuar a mesma conversa liberando espaço, use /compact."
      },
      "en": {
        "statement": "The /clear command keeps the current conversation history in context.",
        "explanation": "It starts a new conversation with empty context. To free up space and continue the same conversation, use /compact."
      }
    }
  }
]
```

A importação é repetível pelo `slug`: cria as novas perguntas e **não sobrescreve** as existentes.

---

# Parte 4: Execução

## 15. Fases de construção

Concluir e validar cada fase antes de iniciar a próxima.

| Fase | Entrega | Pronto quando |
|---|---|---|
| 1. Base | Projeto, lint, testes, idiomas, layout, migrações e RLS | App roda localmente em PT e EN; testes de RLS passam |
| 2. Partida | Importação, sorteio, jogo como visitante, resultado | Um visitante completa 20 perguntas e vê o resultado |
| 3. Conta | Login Google, apelido, vínculo de partidas, perfil, exclusão | Partida de visitante aparece no perfil após o login |
| 4. Administração | Perguntas, relatos e indicadores | Admin revisa e publica; não admin recebe acesso negado |
| 5. Motivação | Ranking, conquistas, sequência, temas, certificado | Regras RN08 a RN24 cobertas por testes |
| 6. Lançamento | 60 perguntas, acessibilidade, privacidade, deploy | Critérios da seção 16 atendidos |

Para desenvolver e testar antes da revisão, usar perguntas fictícias publicadas **somente no projeto Supabase de desenvolvimento [D]**, separado da produção. O script de carga recusa rodar se `APP_ENV` não for `development`.

## 16. Critérios de aceite do lançamento

- [ ] Partida tem 20 perguntas, 5 por nível, na ordem correta e sem repetição.
- [ ] Nenhuma resposta de rede contém o gabarito antes de a pergunta ser respondida.
- [ ] Reenviar uma resposta não altera o resultado nem a pontuação.
- [ ] Recarregar a página durante a partida mantém o progresso.
- [ ] Um jogador não consegue ler nem alterar a partida de outro.
- [ ] Visitante que faz login mantém suas partidas, com conta nova ou existente.
- [ ] Com 15 acertos não há certificado; com 16, há.
- [ ] Ranking respeita o desempate e a virada da semana em `America/Sao_Paulo`.
- [ ] Um jogador comum não acessa telas nem operações de admin.
- [ ] As 60 perguntas estão em PT e EN, com fonte, e foram **aprovadas por uma pessoa**.
- [ ] Toda a interface está traduzida e utilizável por teclado e a 360 px.
- [ ] Lint, verificação de tipos, testes e build passam.

## 17. Testes

- **Unidade:** sorteio e prioridade de não vistas, pontuação, desempate, sequência em virada de dia, conquistas e limite do certificado.
- **Integração:** RLS, autorização, idempotência, envios simultâneos e vínculo de visitante.
- **Ponta a ponta:** partida completa como visitante, retomada, troca de idioma e publicação pelo admin. Usar sessão de teste, sem automatizar o login real do Google.

## 18. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Claude Code muda e perguntas ficam erradas | Ensina informação incorreta | Evitar fatos voláteis, revalidação trimestral, relatos de erro |
| Banco pequeno favorece memorização | Ranking e certificado perdem valor | Priorizar não vistas; ampliar para 120 |
| 50% de acerto no chute | Certificado sem mérito | Nota de 80%: chute puro atinge isso em cerca de 0,6% das partidas |
| Público de negócio desanima nos níveis avançados | Abandono | Explicações acolhedoras, transições entre níveis, acompanhar abandono por nível |
| Dev avançado acha o começo fácil | Abandono | Avaliar atalho de nível em versão futura |
| Escopo grande para a primeira versão | Atraso | Fases independentes; a fase 2 já é demonstrável |

## 19. Evoluções futuras

1. Ampliar o banco para 120 perguntas ou mais.
2. Permitir começar por um nível específico.
3. Refazer somente as perguntas erradas.
4. Turmas e empresas com ranking próprio.
5. Sugestão de perguntas pela API do Claude no painel.

## 20. Pendências do dono do produto

Nenhuma impede o início do desenvolvimento.

- [ ] Nome definitivo e domínio
- [ ] Quem revisará as 60 perguntas nos dois idiomas
- [ ] E-mail de contato para a política de privacidade
- [ ] Uso comercial ou não, o que influencia o plano da Vercel

---

## Instruções para o Claude Code

1. Leia este documento inteiro e apresente um plano para a fase 1 antes de escrever código.
2. Trabalhe uma fase por vez e, ao final, execute lint, tipos, testes e build e relate o resultado real.
3. Siga as regras RN01 a RN30. Se uma regra for ambígua ou inviável, pergunte em vez de presumir.
4. Não inclua itens fora do escopo (seção 4).
5. Não publique perguntas em produção nem marque a revisão humana como concluída.
6. Nunca grave segredos no repositório.
