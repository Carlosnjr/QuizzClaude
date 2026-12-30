import { z } from "zod";
import { LEVELS, TOPICS } from "./quiz";

const translation = z.object({
  statement: z.string().trim().min(1).max(200),
  explanation: z.string().trim().min(1).max(400),
});

/** Campos exigidos para publicar (RN27). */
export const questionContent = z.object({
  level: z.enum(LEVELS),
  topic: z.enum(TOPICS),
  answer: z.boolean(),
  // Só https: o endereço vira link na página.
  sourceUrl: z.url({ protocol: /^https$/ }),
  translations: z.object({ pt: translation, en: translation }),
});
export type QuestionContent = z.infer<typeof questionContent>;

/** Formato de content/questions.json (seção 14 do PRD). */
export const questionFile = z
  .array(
    questionContent.extend({
      slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      verifiedAt: z.iso.date(),
    }),
  )
  .refine((items) => new Set(items.map((q) => q.slug)).size === items.length, "há slugs repetidos");
export type QuestionFile = z.infer<typeof questionFile>;
