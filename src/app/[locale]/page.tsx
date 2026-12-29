import { useTranslations } from "next-intl";
import { LEVELS, QUESTIONS_PER_LEVEL } from "@/domain/quiz";

export default function HomePage() {
  const t = useTranslations("Home");
  const levels = useTranslations("Levels");

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
        {t("title")}
      </h1>
      <p className="text-muted-foreground mt-5 max-w-xl text-lg text-pretty">{t("subtitle")}</p>

      <section aria-labelledby="levels" className="mt-14">
        <h2 id="levels" className="text-xl font-semibold">
          {t("levelsTitle")}
        </h2>
        <p className="text-muted-foreground mt-1">{t("levelsIntro")}</p>
        <ol className="mt-6 divide-y border-y">
          {LEVELS.map((level, index) => (
            <li key={level} className="flex gap-4 py-5">
              <span
                aria-hidden="true"
                className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              >
                {index + 1}
              </span>
              <div className="flex-1">
                <h3 className="font-medium">{levels(`${level}.name`)}</h3>
                <p className="text-muted-foreground">{levels(`${level}.description`)}</p>
              </div>
              <span className="text-muted-foreground shrink-0 text-sm">
                {t("questions", { count: QUESTIONS_PER_LEVEL })}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
