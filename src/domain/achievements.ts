import { dayNumber, streakEndingOn } from "./dates";
import { QUESTIONS_PER_GAME, QUESTIONS_PER_LEVEL } from "./quiz";
import { earnsCertificate, totalScore, type LevelScores } from "./scoring";

export const ACHIEVEMENTS = [
  "first_game",
  "level_business",
  "level_advanced",
  "certified",
  "perfect",
  "streak_3",
  "streak_7",
  "ten_games",
] as const;
export type Achievement = (typeof ACHIEVEMENTS)[number];

export type CompletedGame = { id: string; completedAt: Date; scores: LevelScores };

/**
 * Percorre as partidas em ordem de conclusão e indica qual delas rendeu cada conquista.
 * Serve tanto ao fim de uma partida quanto ao vincular as de um visitante.
 */
export function earnedAchievements(
  games: readonly CompletedGame[],
): { code: Achievement; gameId: string; earnedAt: Date }[] {
  const ordered = [...games].sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
  const days = new Set<number>();
  const earned = new Map<Achievement, { code: Achievement; gameId: string; earnedAt: Date }>();

  ordered.forEach((game, index) => {
    const day = dayNumber(game.completedAt);
    days.add(day);
    const streak = streakEndingOn(day, days);
    const score = totalScore(game.scores);
    const met: Record<Achievement, boolean> = {
      first_game: true,
      level_business: game.scores.business === QUESTIONS_PER_LEVEL,
      level_advanced: game.scores.advanced === QUESTIONS_PER_LEVEL,
      certified: earnsCertificate(score),
      perfect: score === QUESTIONS_PER_GAME,
      streak_3: streak >= 3,
      streak_7: streak >= 7,
      ten_games: index + 1 >= 10,
    };
    for (const code of ACHIEVEMENTS) {
      if (met[code] && !earned.has(code)) {
        earned.set(code, { code, gameId: game.id, earnedAt: game.completedAt });
      }
    }
  });
  return [...earned.values()];
}
