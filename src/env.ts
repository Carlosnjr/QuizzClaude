import { z } from "zod";

const serverEnvSchema = z.object({
  APP_ENV: z.enum(["development", "production"]),
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "deve ser uma URL postgres://"),
  IP_HASH_SECRET: z.string().min(32),
  /** Protege a limpeza diária; sem ela, a rota recusa todas as chamadas. */
  CRON_SECRET: z.string().min(16).optional().or(z.literal("").transform(() => undefined)),
  /** Contato exibido na política de privacidade. */
  CONTACT_EMAIL: z.email().optional().or(z.literal("").transform(() => undefined)),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Falha indicando quais variáveis estão erradas, sem expor os valores. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${names.join(", ")}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

/** Validação sob demanda, para que o build não exija segredos. */
export function serverEnv(): ServerEnv {
  return (cached ??= parseServerEnv(process.env));
}
