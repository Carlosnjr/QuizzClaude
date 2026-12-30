import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import { startGame } from "@/server/actions/game";
import { SubmitButton } from "./submit-button";

export function StartButton({ children }: { children: ReactNode }) {
  return (
    <form action={startGame.bind(null, useLocale(), false)}>
      <SubmitButton className="w-full sm:w-auto">{children}</SubmitButton>
    </form>
  );
}
