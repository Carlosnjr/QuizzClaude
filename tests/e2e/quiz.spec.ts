import { expect, test } from "@playwright/test";
import { answerKey, deleteGuestGames, deleteUser, guestHash, playAll, signIn, sql } from "./helpers";

test.describe.configure({ timeout: 90_000 });
test.afterEach(({ context }) => deleteGuestGames(context));
test.afterAll(() => sql.end());

const start = async (page: import("@playwright/test").Page) => {
  await page.goto("/pt");
  await page.getByRole("button", { name: "Começar agora" }).click();
  await expect(page).toHaveURL(/\/pt\/play$/);
};

test("visitante joga 20 perguntas, sem gabarito antes da hora, e vê o resultado", async ({ page, context }) => {
  // Tudo o que chega ao navegador, exceto arquivos estáticos.
  const bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (!r.url().includes("/_next/static/") && r.status() < 300) bodies.push(r.text().catch(() => ""));
  });
  await start(page);
  const guest = (await guestHash(context))!;
  const questions = await sql<{ explanation: string }[]>`
    select t.explanation from games g join game_questions gq on gq.game_id = g.id
    join question_translations t on t.question_id = gq.question_id and t.locale = 'pt'
    where g.guest_token_hash = ${guest} order by gq.position`;
  const key = await answerKey({ guest });

  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("1/20")).toBeVisible();
  const before = (await Promise.all(bodies)).join("\n");
  expect(before).not.toMatch(/correctAnswer|isCorrect/);
  for (const { explanation } of questions) expect(before).not.toContain(explanation);

  // A primeira, pelo teclado e errada; a explicação aparece.
  await page.keyboard.press(key[0] ? "f" : "v");
  await expect(page.getByRole("heading", { name: "Não foi desta vez" })).toBeFocused();
  await expect(page.getByText(questions[0].explanation)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("2/20")).toBeVisible();

  // Recarregar mantém o progresso, e trocar o idioma também.
  await page.reload();
  await expect(page.getByText("2/20")).toBeVisible();
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.getByRole("button", { name: "True", exact: true })).toBeVisible();
  await expect(page.getByText("2/20")).toBeVisible();
  await page.getByRole("link", { name: "Português" }).click();
  await expect(page.getByRole("button", { name: "Verdadeiro", exact: true })).toBeVisible();

  for (let position = 2; position <= 20; position++) {
    if (position % 5 === 1) await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: key[position - 1] ? "Verdadeiro" : "Falso", exact: true }).click();
    await page.getByRole("button", { name: position === 20 ? "Ver resultado" : "Próxima" }).click();
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Você acertou 19 de 20");
  await expect(page.getByText(questions[0].explanation)).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar com Google" })).toBeVisible();

  // Relato de erro na pergunta revisada.
  await page.getByText("Reportar erro nesta pergunta").click();
  await page.getByLabel("O que está errado?").fill("Relato de teste");
  await page.getByRole("button", { name: "Enviar relato" }).click();
  await expect(page.getByText("Relato enviado")).toBeVisible();

  // Outra pessoa não vê este resultado.
  const other = await context.browser()!.newContext();
  const response = await (await other.newPage()).goto(page.url());
  expect(response?.status()).toBe(404);
  await other.close();
});

test("falha de rede mostra 'Tentar novamente' sem perder a partida", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.route("**/play", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await page.getByRole("button", { name: "Verdadeiro", exact: true }).click();
  await expect(page.getByText("Seu progresso está salvo")).toBeVisible();
  await page.unroute("**/play");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("button", { name: "Próxima" })).toBeVisible();
});

test("começar outra partida pede confirmação", async ({ page }) => {
  await start(page);
  await page.getByText("Começar uma nova partida").click();
  await expect(page.getByText("será abandonada")).toBeVisible();
  await page.getByRole("button", { name: "Abandonar e começar outra" }).click();
  await expect(page.getByText("Nível 1 de 4")).toBeVisible();
});

test("conta: apelido, partida, conquistas, certificado, ranking e exclusão", async ({ page, context, baseURL }) => {
  const { id } = await signIn(context, baseURL!);
  try {
    await page.goto("/pt/profile");
    const nickname = `e2e_${id.slice(0, 8)}`;
    await page.getByLabel("Apelido").fill(nickname);
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(nickname);

    await start(page);
    await playAll(page, await answerKey({ user: id }), [1, 6]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Você acertou 18 de 20");
    await page.getByLabel("Nome no certificado").fill("Pessoa de Teste");
    await page.getByRole("button", { name: "Emitir certificado" }).click();
    await page.waitForURL(/\/pt\/certificate\//);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pessoa de Teste");
    await expect(page.getByText("sem vínculo com a Anthropic").first()).toBeVisible();
    const image = await page.request.get(`${page.url()}/image`);
    expect(image.headers()["content-type"]).toBe("image/png");

    await page.goto("/pt/ranking");
    await expect(page.getByRole("row", { name: new RegExp(nickname) })).toContainText("18");
    await page.goto("/pt/profile");
    await expect(page.getByText("Conquistada em")).toHaveCount(3);

    // Jogador comum não entra na administração.
    for (const path of ["", "/questions", "/reports"]) {
      expect((await page.goto(`/pt/admin${path}`))?.status()).toBe(404);
    }

    await page.goto("/pt/profile");
    await page.getByLabel("Entendo que esta ação é definitiva").check();
    await page.getByRole("button", { name: "Excluir minha conta" }).click();
    await expect(page).toHaveURL(/\/pt$/);
    expect(await sql`select 1 from profiles where id = ${id}`).toHaveLength(0);
  } finally {
    await deleteUser(id);
  }
});

test("partida de visitante passa para a conta depois do login", async ({ page, context, baseURL }) => {
  await start(page);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Verdadeiro", exact: true }).click();
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByText("2/20")).toBeVisible();
  const { id } = await signIn(context, baseURL!, { nickname: `e2e${Date.now()}` });
  try {
    // O login real vincula no retorno do Google; aqui, o vínculo ocorre ao clicar em começar.
    await start(page);
    await expect(page.getByText("2/20")).toBeVisible();
    expect(await sql`select 1 from games where user_id = ${id} and claimed_at is not null`).toHaveLength(1);
    expect(await guestHash(context)).toBeNull();
  } finally {
    await deleteUser(id);
  }
});

test("admin edita e publica uma pergunta", async ({ page, context, baseURL }) => {
  const slug = `e2e-${Date.now()}-${test.info().project.name}`;
  const { id } = await signIn(context, baseURL!, { nickname: `adm${Date.now()}`, role: "admin" });
  const [question] = await sql<{ id: string }[]>`
    insert into questions (slug, level, topic, answer, source_url, status)
    values (${slug}, 'business', 'costs', true, 'https://example.com', 'in_review') returning id`;
  try {
    await sql`insert into question_translations values (${question.id}, 'pt', ${slug}, 'Explicação'), (${question.id}, 'en', ${slug}, 'Explanation')`;
    await page.goto("/pt/admin/questions?status=in_review");
    await page.getByRole("link", { name: slug }).click();
    await page.getByLabel("Explicação").first().fill("Explicação revisada");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Salvo.")).toBeVisible();
    await page.getByLabel("Estado").selectOption("published");
    await page.getByRole("button", { name: "Mudar estado" }).click();
    await expect(page.getByText("Salvo.")).toHaveCount(2);
    const [row] = await sql`select q.status, q.reviewed_by, t.explanation from questions q
      join question_translations t on t.question_id = q.id and t.locale = 'pt' where q.id = ${question.id}`;
    expect(row).toEqual({ status: "published", reviewed_by: id, explanation: "Explicação revisada" });
    for (const path of ["/pt/admin", "/pt/admin/reports"]) expect((await page.goto(path))?.status()).toBe(200);
  } finally {
    // Se outra partida de teste já a sorteou, não pode ser excluída (RN30): arquiva.
    await sql`delete from questions where id = ${question.id}`.catch(
      () => sql`update questions set status = 'archived' where id = ${question.id}`,
    );
    await deleteUser(id);
  }
});

test("páginas públicas não rolam na horizontal", async ({ page }) => {
  for (const path of ["/pt/play", "/en/ranking", "/pt/profile", "/en/privacy"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});

test("limpeza diária recusa chamadas sem o segredo", async ({ request }) => {
  expect((await request.get("/api/cron/cleanup")).status()).toBe(401);
  const authorized = await request.get("/api/cron/cleanup", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(authorized.status()).toBe(200);
});
