import { useLocale, useTranslations } from "next-intl";
import { signInWithGoogle } from "@/server/actions/account";
import { SubmitButton } from "./submit-button";

export function SignInButton({ variant = "outline" }: { variant?: "primary" | "outline" }) {
  const t = useTranslations("Account");
  return (
    <form action={signInWithGoogle.bind(null, useLocale())}>
      <SubmitButton variant={variant} className="w-full sm:w-auto">
        {t("signIn")}
      </SubmitButton>
    </form>
  );
}
