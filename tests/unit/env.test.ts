import { expect, it } from "vitest";
import { parseServerEnv } from "@/env";

const valid = {
  APP_ENV: "development",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "key",
  SUPABASE_SECRET_KEY: "secret",
  DATABASE_URL: "postgresql://u:p@localhost:6543/postgres",
  IP_HASH_SECRET: "x".repeat(32),
};

it("aceita uma configuração completa", () => {
  expect(parseServerEnv(valid)).toEqual(valid);
});

it("cita a variável inválida sem expor o valor", () => {
  const run = () => parseServerEnv({ ...valid, DATABASE_URL: "valor-secreto" });
  expect(run).toThrow(/DATABASE_URL/);
  expect(run).not.toThrow(/valor-secreto/);
});
