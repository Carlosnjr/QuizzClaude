import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** Aceita o Postgres real, o PGlite dos testes e transações. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
