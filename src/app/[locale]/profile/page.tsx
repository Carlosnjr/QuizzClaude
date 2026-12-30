import { Award, Lock } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { NicknameForm } from "@/components/nickname-form";
import { ScoreBars } from "@/components/score-bars";
import { SignInButton } from "@/components/sign-in-button";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { ACHIEVEMENTS } from "@/domain/achievements";
import { currentStreak } from "@/domain/dates";
import { QUESTIONS_PER_GAME } from "@/domain/quiz";
import { Link } from "@/i18n/navigation";
import { deleteAccount, signOut } from "@/server/actions/account";
import { getUserCertificate } from "@/server/certificates";
import { getDb } from "@/server/db/client";
import { getProfile } from "@/server/games";
import { getUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Profile"))("title") };
}

export default async function ProfilePage({ searchParams }: PageProps<"/[locale]/profile">) {
  const [t, account, user, { error }] = await Promise.all([
    getTranslations("Profile"),
    getTranslations("Account"),
    getUser(),
    searchParams,
  ]);

  if (!user) {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        {error === "login" && (
          <p role="alert" className="border-danger mt-6 rounded-lg border p-4">
            {account("login")}
          </p>
        )}
        <p className="mt-4 mb-6 max-w-xl">{t("signInText")}</p>
        <SignInButton variant="primary" />
      </>
    );
  }

  // No primeiro acesso, o apelido vem antes de tudo.
  if (!user.nickname) {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">{t("welcome")}</h1>
        <NicknameForm current={null} />
      </>
    );
  }

  const [achievements, topics, certificateText, format, locale, profile, certificate] = await Promise.all([
    getTranslations("Achievements"),
    getTranslations("Topics"),
    getTranslations("Certificate"),
    getFormatter(),
    getLocale(),
    getProfile(getDb(), user.id),
    getUserCertificate(getDb(), user.id),
  ]);
  const date = (value: Date) => format.dateTime(value, { dateStyle: "medium" });
  const earned = new Map(profile.achievements.map((a) => [a.code, a.earnedAt]));
  const best = profile.bestScore;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight break-all">{user.nickname}</h1>
        <form action={signOut.bind(null, locale)}>
          <SubmitButton variant="outline">{account("signOut")}</SubmitButton>
        </form>
      </div>
      {user.role === "admin" && (
        <Link href="/admin" className="text-primary mt-2 inline-block py-2 underline underline-offset-4">
          {t("admin")}
        </Link>
      )}

      <dl className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          [t("streak"), t("streakDays", { count: currentStreak(profile.completedAt, new Date()) })],
          [t("games"), String(profile.completedAt.length)],
          [t("best"), best === null ? "–" : `${best}/${QUESTIONS_PER_GAME}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border p-4">
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {certificate && (
        <Link href={`/certificate/${certificate.code}`} className={buttonVariants({ className: "mt-6" })}>
          {certificateText("view")}
        </Link>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{achievements("title")}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ACHIEVEMENTS.map((code) => {
            const at = earned.get(code);
            const Icon = at ? Award : Lock;
            return (
              <li key={code} className={at ? "flex gap-3 rounded-lg border p-4" : "bg-muted flex gap-3 rounded-lg p-4"}>
                <Icon aria-hidden="true" className={at ? "text-primary shrink-0" : "text-muted-foreground shrink-0"} />
                <div>
                  <h3 className="font-medium">{achievements(`${code}.name`)}</h3>
                  <p className="text-sm">{achievements(`${code}.description`)}</p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {at ? achievements("earned", { date: date(at) }) : achievements("locked")}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {profile.topics.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">{t("topics")}</h2>
          <ScoreBars items={profile.topics.map((item) => ({ ...item, label: topics(item.topic) }))} />
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t("history")}</h2>
        {profile.history.length === 0 ? (
          <p className="mt-3">{t("noGames")}</p>
        ) : (
          <>
            <p className="text-muted-foreground mt-1 text-sm">{t("historyNote")}</p>
            <ul className="mt-4 divide-y border-y">
              {profile.history.map((game) => (
                <li key={game.id}>
                  <Link href={`/result/${game.id}`} className="hover:bg-muted flex justify-between gap-4 px-1 py-3">
                    <span>{date(game.completedAt)}</span>
                    <span className="font-medium tabular-nums">
                      {game.score}/{QUESTIONS_PER_GAME}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t("nickname")}</h2>
        <NicknameForm current={user.nickname} />
      </section>

      <section className="mt-12 border-t pt-8">
        <h2 className="text-xl font-semibold">{t("deleteTitle")}</h2>
        <p className="mt-2">{t("deleteText")}</p>
        <form action={deleteAccount.bind(null, locale)} className="mt-4 space-y-4">
          <label className="flex items-center gap-3 py-2">
            <input type="checkbox" name="confirm" required className="size-5" />
            {t("deleteConfirm")}
          </label>
          <SubmitButton variant="danger">{t("deleteSubmit")}</SubmitButton>
        </form>
      </section>
    </>
  );
}
