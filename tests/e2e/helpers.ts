import { createHash, randomBytes } from "node:crypto";
import type { BrowserContext, Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { databaseSsl } from "../../src/server/db/ssl";

// Estes testes criam e apagam dados: só no projeto de desenvolvimento.
if (process.env.APP_ENV !== "development") throw new Error("O e2e exige APP_ENV=development em .env.local");

const url = process.env.DATABASE_URL!;
// Compartilhada pelos arquivos que rodam no mesmo processo: fecha sozinha quando ociosa.
export const sql = postgres(url, { prepare: false, max: 2, idle_timeout: 5, ssl: databaseSsl(url) });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(supabaseUrl, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

/** Sessão de teste: cria um usuário e grava os mesmos cookies que o login do site gravaria. */
export async function signIn(
  context: BrowserContext,
  baseURL: string,
  profile: { nickname?: string; role?: "player" | "admin" } = {},
): Promise<{ id: string }> {
  const email = `e2e-${randomBytes(8).toString("hex")}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  await sql`update profiles set nickname = ${profile.nickname ?? null}, role = ${profile.role ?? "player"} where id = ${data.user.id}`;

  const jar = new Map<string, string>();
  const client = createServerClient(supabaseUrl, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (items) => items.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: baseURL })));
  return { id: data.user.id };
}

export const deleteUser = (id: string) => admin.auth.admin.deleteUser(id);

export async function guestHash(context: BrowserContext): Promise<string | null> {
  const token = (await context.cookies()).find((c) => c.name === "quiz_guest")?.value;
  return token ? createHash("sha256").update(token).digest("hex") : null;
}

export async function deleteGuestGames(context: BrowserContext) {
  const hash = await guestHash(context);
  if (hash) await sql`delete from games where guest_token_hash = ${hash}`;
}

/** Gabarito da partida em andamento, lido direto do banco. */
export async function answerKey(owner: { guest: string } | { user: string }): Promise<boolean[]> {
  const rows = await sql<{ answer: boolean }[]>`
    select q.answer from games g
    join game_questions gq on gq.game_id = g.id join questions q on q.id = gq.question_id
    where g.status = 'in_progress' and ${"guest" in owner ? sql`g.guest_token_hash = ${owner.guest}` : sql`g.user_id = ${owner.user}`}
    order by gq.position`;
  return rows.map((r) => r.answer);
}

/** Responde a partir da pergunta atual, em português, e para no resultado. */
export async function playAll(page: Page, key: boolean[], wrong: number[] = []) {
  for (let position = 1; position <= key.length; position++) {
    if (position % 5 === 1) await page.getByRole("button", { name: "Continuar" }).click();
    const answer = wrong.includes(position) ? !key[position - 1] : key[position - 1];
    await page.getByRole("button", { name: answer ? "Verdadeiro" : "Falso", exact: true }).click();
    await page.getByRole("button", { name: position === key.length ? "Ver resultado" : "Próxima" }).click();
  }
  await page.waitForURL(/\/pt\/result\//);
}
