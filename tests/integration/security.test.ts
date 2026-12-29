import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "../helpers/db";

const TABLES = [
  "profiles",
  "questions",
  "question_translations",
  "games",
  "game_questions",
  "user_achievements",
  "certificates",
  "question_reports",
  "rate_limits",
];

let t: TestDb;
let userId: string;

beforeAll(async () => {
  t = await createTestDb();
  userId = await t.createUser();
});
afterAll(() => t.client.close());

describe("acesso direto pelo navegador", () => {
  it("a lista de tabelas testadas está completa e todas têm RLS", async () => {
    const { rows } = await t.client.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'",
    );
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES].sort());
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  describe.each(["anon", "authenticated"] as const)("%s", (role) => {
    it.each(TABLES)("não lê %s", async (table) => {
      await expect(t.queryAs(role, `select * from ${table}`, userId)).rejects.toThrow(
        /permission denied/,
      );
    });

    it("não lê perguntas mesmo que a permissão volte por engano, por causa da RLS", async () => {
      await t.client.exec(
        "insert into questions (slug, level, topic, answer, source_url) values ('rls', 'business', 'costs', true, 'https://example.com') on conflict do nothing",
      );
      await t.client.exec(`grant select on questions to ${role}`);
      const { rows } = await t.queryAs(role, "select * from questions", userId);
      await t.client.exec(`revoke select on questions from ${role}`);
      expect(rows).toEqual([]);
    });
  });

  it("um usuário não altera o próprio papel", async () => {
    await expect(
      t.queryAs("authenticated", `update profiles set role = 'admin' where id = '${userId}'`, userId),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("cadastro", () => {
  it("cria o perfil de jogador, sem apelido", async () => {
    const { rows } = await t.client.query("select nickname, role from profiles where id = $1", [userId]);
    expect(rows).toEqual([{ nickname: null, role: "player" }]);
  });
});

describe("restrições do esquema", () => {
  const game = (columns: string, values: string) =>
    t.client.query(`insert into games (locale, ${columns}) values ('pt', ${values}) returning id`);

  it("uma partida tem exatamente um dono", async () => {
    await expect(game("user_id", "null")).rejects.toThrow(/games_single_owner/);
    await expect(game("user_id, guest_token_hash", `'${userId}', 'x'`)).rejects.toThrow(/games_single_owner/);
  });

  it("só uma partida em andamento por jogador (RN07)", async () => {
    await game("guest_token_hash", "'g1'");
    await expect(game("guest_token_hash", "'g1'")).rejects.toThrow(/games_one_in_progress_per_guest/);
    await game("guest_token_hash, status", "'g1', 'abandoned'");
    await game("user_id", `'${userId}'`);
    await expect(game("user_id", `'${userId}'`)).rejects.toThrow(/games_one_in_progress_per_user/);
  });

  it("partida concluída exige pontuação e data", async () => {
    await expect(game("guest_token_hash, status", "'g2', 'completed'")).rejects.toThrow(/games_completed_fields/);
  });

  it("apelido é único sem diferenciar maiúsculas", async () => {
    const other = await t.createUser();
    await t.client.query("update profiles set nickname = 'Ana' where id = $1", [userId]);
    await expect(
      t.client.query("update profiles set nickname = 'ANA' where id = $1", [other]),
    ).rejects.toThrow(/profiles_nickname_unique/);
  });

  it("excluir o usuário remove perfil e partidas", async () => {
    const id = await t.createUser();
    await game("user_id", `'${id}'`);
    await t.client.query("delete from auth.users where id = $1", [id]);
    const { rows } = await t.client.query("select 1 from games where user_id = $1", [id]);
    expect(rows).toEqual([]);
  });
});
