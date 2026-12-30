import { readFile } from "node:fs/promises";
import { questionFile } from "../src/domain/question-content";
import { importQuestions } from "../src/server/admin";
import { connect } from "./connect";

// Sempre como in_review: publicar cabe a uma pessoa, pelo painel (RN26).
const file = questionFile.parse(JSON.parse(await readFile("content/questions.json", "utf8")));
const { db, close } = connect();
try {
  const created = await importQuestions(db, file);
  console.log(`${created} perguntas criadas em revisão; ${file.length - created} já existiam.`);
} finally {
  await close();
}
