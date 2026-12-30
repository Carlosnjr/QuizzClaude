import { hasLocale } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import { QUESTIONS_PER_GAME } from "@/domain/quiz";
import { routing } from "@/i18n/routing";
import { getCertificate } from "@/server/certificates";
import { getDb } from "@/server/db/client";

export async function GET(_: Request, { params }: RouteContext<"/[locale]/certificate/[code]/image">) {
  const { locale, code } = await params;
  const certificate = hasLocale(routing.locales, locale) && (await getCertificate(getDb(), code));
  if (!certificate) return new Response(null, { status: 404 });
  // Rotas não têm root params, então o idioma vai explícito.
  const t = await getTranslations({ locale, namespace: "Certificate" });
  const format = await getFormatter({ locale });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          background: "#ffffff",
          color: "#1c2330",
          border: "12px solid #1f5fbf",
          padding: 48,
          fontSize: 30,
        }}
      >
        <div style={{ color: "#1f5fbf", fontSize: 36 }}>{t("title")}</div>
        <div style={{ marginTop: 32 }}>{t("certifies")}</div>
        <div style={{ marginTop: 12, fontSize: certificate.displayName.length > 30 ? 44 : 64 }}>
          {certificate.displayName}
        </div>
        <div style={{ marginTop: 20 }}>{t("achieved", { score: certificate.score, total: QUESTIONS_PER_GAME })}</div>
        <div style={{ marginTop: 36, fontSize: 24, color: "#566072" }}>
          {`${t("issuedAt", { date: format.dateTime(certificate.issuedAt, { dateStyle: "long" }) })} · ${t("code", { code })}`}
        </div>
        <div style={{ marginTop: 24, fontSize: 22 }}>{t("disclaimer")}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
