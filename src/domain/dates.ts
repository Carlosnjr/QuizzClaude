/** Fuso da sequência de dias e da semana do ranking (RN12 e RN23). */
export const TIME_ZONE = "America/Sao_Paulo";

const DAY_MS = 86_400_000;

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Relógio de parede em São Paulo, representado como se fosse UTC. */
function wallClock(date: Date): number {
  const p = Object.fromEntries(parts.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Número do dia em São Paulo; dias seguidos diferem em 1. */
export const dayNumber = (date: Date) => Math.floor(wallClock(date) / DAY_MS);

/** Segunda-feira, 00:00 em São Paulo, da semana que contém a data. */
export function weekStart(date: Date): Date {
  const day = dayNumber(date);
  // O dia 0 (01/01/1970) foi uma quinta-feira.
  const monday = (day - ((day + 3) % 7)) * DAY_MS;
  // O fuso da própria segunda-feira, que pode diferir do atual se houver horário de verão.
  const guess = monday + (Math.floor(date.getTime() / 1000) * 1000 - wallClock(date));
  return new Date(guess + (monday - wallClock(new Date(guess))));
}

/** Dias seguidos com partida concluída, terminando no dia indicado. */
export function streakEndingOn(day: number, days: ReadonlySet<number>): number {
  let length = 0;
  while (days.has(day - length)) length++;
  return length;
}

/** Sequência atual: continua valendo hoje se a última partida foi ontem. */
export function currentStreak(completedAt: readonly Date[], now: Date): number {
  const days = new Set(completedAt.map(dayNumber));
  const today = dayNumber(now);
  return streakEndingOn(days.has(today) ? today : today - 1, days);
}
