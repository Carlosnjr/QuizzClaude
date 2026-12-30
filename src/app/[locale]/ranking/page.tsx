import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SignInButton } from "@/components/sign-in-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getDb } from "@/server/db/client";
import { getLeaderboard } from "@/server/leaderboard";
import { getUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Ranking"))("title") };
}

export default async function RankingPage({ searchParams }: PageProps<"/[locale]/ranking">) {
  const [t, user, params] = await Promise.all([getTranslations("Ranking"), getUser(), searchParams]);
  const period = params.period === "all_time" ? "all_time" : "weekly";
  const rows = await getLeaderboard(getDb(), period, user?.id ?? null);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <nav aria-label={t("periods")} className="mt-6 flex gap-2">
        {(["weekly", "all_time"] as const).map((value) => (
          <Link
            key={value}
            href={{ pathname: "/ranking", query: { period: value } }}
            aria-current={value === period ? "page" : undefined}
            className={cn(
              "rounded-md border px-4 py-2",
              value === period ? "bg-primary text-primary-foreground border-primary font-medium" : "hover:bg-muted",
            )}
          >
            {t(value)}
          </Link>
        ))}
      </nav>
      {period === "weekly" && <p className="text-muted-foreground mt-4 text-sm">{t("weekNote")}</p>}

      {rows.length === 0 ? (
        <p className="mt-8">{t("empty")}</p>
      ) : (
        <table className="mt-6 w-full text-left">
          <thead className="text-muted-foreground border-b text-sm">
            <tr>
              <th scope="col" className="py-2 font-medium">{t("position")}</th>
              <th scope="col" className="py-2 font-medium">{t("player")}</th>
              <th scope="col" className="py-2 text-right font-medium">{t("score")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.position} className={cn("border-b", row.isMe && "bg-muted font-semibold")}>
                <td className="px-1 py-3 tabular-nums">{row.position}</td>
                <td className="py-3 break-all">
                  {row.nickname} {row.isMe && t("you")}
                </td>
                <td className="px-1 py-3 text-right tabular-nums">{row.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!user && (
        <div className="mt-8 space-y-3">
          <p>{t("signIn")}</p>
          <SignInButton />
        </div>
      )}
      {user && !user.nickname && (
        <p className="mt-8">
          <Link href="/profile" className="text-primary underline underline-offset-4">
            {t("nickname")}
          </Link>
        </p>
      )}
    </>
  );
}
