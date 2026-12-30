import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { deleteGuestGames, deleteUser, signIn, sql } from "./helpers";

test.describe.configure({ timeout: 90_000 });
test.afterEach(({ context }) => deleteGuestGames(context));

async function check(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), name).toEqual([]);
}

test("páginas públicas e partida atendem à WCAG 2.2 AA", async ({ page }) => {
  for (const path of ["/pt", "/en/ranking", "/pt/profile", "/en/privacy", "/pt/play"]) {
    await page.goto(path);
    await check(page, path);
  }
  await page.getByRole("button", { name: "Começar partida" }).click();
  await expect(page.getByText("Nível 1 de 4")).toBeVisible();
  await check(page, "transição de nível");
  await page.getByRole("button", { name: "Continuar" }).click();
  await check(page, "pergunta");
  await page.getByRole("button", { name: "Falso", exact: true }).click();
  await expect(page.getByRole("button", { name: "Próxima" })).toBeVisible();
  await check(page, "resposta");
});

test("perfil e administração atendem à WCAG 2.2 AA", async ({ page, context, baseURL }) => {
  const { id } = await signIn(context, baseURL!, { nickname: `axe${Date.now()}`, role: "admin" });
  try {
    const [{ id: question }] = await sql<{ id: string }[]>`select id from questions limit 1`;
    for (const path of ["/profile", "/admin", "/admin/questions", `/admin/questions/${question}`, "/admin/reports"]) {
      await page.goto(`/pt${path}`);
      await check(page, path);
    }
  } finally {
    await deleteUser(id);
  }
});
