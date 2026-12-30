import { and, eq, like } from "drizzle-orm";
import { LEVELS, TOPICS } from "../src/domain/quiz";
import type { QuestionFile } from "../src/domain/question-content";
import { importQuestions } from "../src/server/admin";
import { questions } from "../src/server/db/schema";
import { connect } from "./connect";

// Perguntas fictícias publicadas só podem existir no projeto de desenvolvimento.
if (process.env.APP_ENV !== "development") {
  throw new Error("Recusado: este script só roda com APP_ENV=development");
}

const fake: QuestionFile = LEVELS.flatMap((level, l) =>
  Array.from({ length: 8 }, (_, i) => {
    const answer = i % 2 === 0;
    return {
      slug: `dev-${level}-${i + 1}`,
      level,
      topic: TOPICS[(l * 8 + i) % TOPICS.length],
      answer,
      sourceUrl: "https://code.claude.com/docs/en/overview",
      verifiedAt: "2026-12-29",
      translations: {
        pt: {
          statement: `[Teste ${l + 1}.${i + 1}] A resposta desta pergunta fictícia é ${answer ? "Verdadeiro" : "Verdadeiro, mas só no enunciado"}.`,
          explanation: `Pergunta fictícia de desenvolvimento. O gabarito é ${answer ? "Verdadeiro" : "Falso"}.`,
        },
        en: {
          statement: `[Test ${l + 1}.${i + 1}] The answer to this fictional question is ${answer ? "True" : "True, but only in this statement"}.`,
          explanation: `Fictional development question. The answer is ${answer ? "True" : "False"}.`,
        },
      },
    };
  }),
);

const { db, close } = connect();
try {
  if (process.argv.includes("--archive")) {
    const rows = await db
      .update(questions)
      .set({ status: "archived" })
      .where(and(like(questions.slug, "dev-%"), eq(questions.status, "published")))
      .returning({ id: questions.id });
    console.log(`${rows.length} perguntas fictícias arquivadas.`);
  } else {
    const created = await importQuestions(db, fake, "published");
    console.log(`${created} perguntas fictícias publicadas; ${fake.length - created} já existiam.`);
  }
} finally {
  await close();
}
