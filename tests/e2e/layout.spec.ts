import { expect, test } from "@playwright/test";

test.describe("idioma detectado", () => {
  for (const [locale, path] of [["en-US", "/en"], ["pt-BR", "/pt"], ["ja-JP", "/pt"]] as const) {
    test(`${locale} abre ${path}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ locale, baseURL });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await context.close();
    });
  }
});

test("troca de idioma pelo teclado", async ({ page }) => {
  await page.goto("/pt");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page.getByRole("link", { name: "English" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How well do you know Claude Code?");
});

test("troca de idioma preserva os parâmetros da URL", async ({ page }) => {
  await page.goto("/pt?period=week&page=2");
  const link = page.getByRole("link", { name: "English" });
  await expect(link).toHaveAttribute("href", "/en?period=week&page=2");
  await link.click();
  await expect(page).toHaveURL(/\/en\?period=week&page=2$/);
});

for (const path of ["/pt", "/en"]) {
  test(`${path} não tem rolagem horizontal nem erros`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.getByRole("contentinfo")).toContainText("Anthropic");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    expect(errors).toEqual([]);
  });
}

test("rota inexistente mostra 404 traduzido", async ({ page }) => {
  const response = await page.goto("/en/nothing/here");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});
