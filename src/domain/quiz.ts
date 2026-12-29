/** Níveis na ordem em que aparecem na partida (RN01). */
export const LEVELS = ["business", "beginner", "intermediate", "advanced"] as const;
export type Level = (typeof LEVELS)[number];

export const QUESTIONS_PER_LEVEL = 5;
export const QUESTIONS_PER_GAME = LEVELS.length * QUESTIONS_PER_LEVEL;

export const TOPICS = [
  "fundamentals",
  "security",
  "costs",
  "context_memory",
  "permissions",
  "configuration",
  "mcp",
  "skills_plugins",
  "hooks",
  "subagents",
  "automation",
  "workflow",
] as const;
export type Topic = (typeof TOPICS)[number];
