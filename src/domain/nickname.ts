import { z } from "zod";

/** De 3 a 20 letras, números, "_", "-" ou "."; sem espaços, para evitar imitações. */
export const nicknameSchema = z
  .string()
  .trim()
  .regex(/^[\p{L}\p{N}_.-]{3,20}$/u);
