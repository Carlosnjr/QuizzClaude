import { expect, it } from "vitest";
import { questionFile } from "@/domain/question-content";
import { LEVELS } from "@/domain/quiz";
import raw from "../../content/questions.json";

const questions = questionFile.parse(raw);

it("são 15 perguntas por nível, com 7 ou 8 verdadeiras (seção 6 do PRD)", () => {
  expect(questions).toHaveLength(60);
  for (const level of LEVELS) {
    const inLevel = questions.filter((q) => q.level === level);
    expect(inLevel, level).toHaveLength(15);
    expect([7, 8], level).toContain(inLevel.filter((q) => q.answer).length);
  }
});

it("toda fonte é a documentação oficial", () => {
  for (const q of questions) expect(q.sourceUrl).toMatch(/^https:\/\/code\.claude\.com\/docs\/en\//);
});
