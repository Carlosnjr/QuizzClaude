import { X509Certificate } from "node:crypto";
import { expect, it } from "vitest";
import { databaseSsl } from "@/server/db/ssl";

const pooler = "postgresql://u:p@aws-0-sa-east-1.pooler.supabase.com:6543/postgres";

it.each([
  pooler,
  `${pooler}?sslmode=disable`,
  "postgresql://u:p@localhost.example.com:6543/postgres",
  "postgresql://u:p@localhost,example.com/postgres",
  "url inválida",
])("exige TLS verificado em %s", (url) => {
  expect(databaseSsl(url)).toMatchObject({ rejectUnauthorized: true });
});

it.each(["localhost", "127.0.0.1", "[::1]"])("dispensa TLS no banco local %s", (host) => {
  expect(databaseSsl(`postgresql://u:p@${host}:5432/postgres`)).toBe(false);
});

it("usa a CA raiz do Supabase", () => {
  const ssl = databaseSsl(pooler);
  if (!ssl) throw new Error("TLS ausente");
  expect(new X509Certificate(ssl.ca).fingerprint256).toBe(
    "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
  );
});
