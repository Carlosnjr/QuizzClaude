import { LEVELS, QUESTIONS_PER_LEVEL, type Level } from "./quiz";

export type Candidate = { id: string; level: Level; lastSeenAt: Date | null };

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Sorteia a partida na ordem dos níveis (RN01), priorizando perguntas não vistas e,
 * depois, as vistas há mais tempo (RN06). Devolve null se faltar pergunta (RN28).
 */
export function drawQuestions(
  candidates: readonly Candidate[],
  random: () => number = Math.random,
): string[] | null {
  const drawn: string[] = [];
  for (const level of LEVELS) {
    const pool = shuffle(candidates.filter((c) => c.level === level), random)
      // A ordenação é estável: entre as não vistas, vale o embaralhamento.
      .sort((a, b) => (a.lastSeenAt?.getTime() ?? 0) - (b.lastSeenAt?.getTime() ?? 0))
      .slice(0, QUESTIONS_PER_LEVEL);
    if (pool.length < QUESTIONS_PER_LEVEL) return null;
    // Embaralha de novo para que a ordem não revele quais já foram vistas.
    drawn.push(...shuffle(pool, random).map((c) => c.id));
  }
  return drawn;
}
