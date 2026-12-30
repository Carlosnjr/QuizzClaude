import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { buttonVariants } from "@/components/ui/button";
import { QUESTIONS_PER_GAME } from "@/domain/quiz";
import { serverEnv } from "@/env";
import * as certificates from "@/server/certificates";
import { getDb } from "@/server/db/client";

const getCertificate = cache((code: string) => certificates.getCertificate(getDb(), code));

const LANGUAGES = { pt: "Português", en: "English" } as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/certificate/[code]">): Promise<Metadata> {
  const { locale, code } = await params;
  const [t, certificate] = await Promise.all([getTranslations("Certificate"), getCertificate(code)]);
  if (!certificate) return { title: t("title") };
  const title = `${t("title")}: ${certificate.displayName}`;
  const image = `${serverEnv().NEXT_PUBLIC_SITE_URL}/${locale}/certificate/${code}/image`;
  // O nome é público para quem tem o link, mas não precisa aparecer em buscadores.
  return { title, robots: { index: false }, openGraph: { title, images: [{ url: image, width: 1200, height: 630 }] } };
}

export default async function CertificatePage({ params }: PageProps<"/[locale]/certificate/[code]">) {
  const { code } = await params;
  const [t, format, locale, certificate] = await Promise.all([
    getTranslations("Certificate"),
    getFormatter(),
    getLocale(),
    getCertificate(code),
  ]);
  if (!certificate) notFound();
  const url = `${serverEnv().NEXT_PUBLIC_SITE_URL}/${locale}/certificate/${code}`;

  return (
    <>
      <article className="border-primary rounded-lg border-2 px-5 py-10 text-center sm:px-10">
        <p className="text-primary font-semibold">{t("title")}</p>
        <p className="mt-6">{t("certifies")}</p>
        <h1 className="mt-2 text-3xl font-semibold break-words sm:text-4xl">{certificate.displayName}</h1>
        <p className="mt-3 text-lg">{t("achieved", { score: certificate.score, total: QUESTIONS_PER_GAME })}</p>
        <div className="text-muted-foreground mt-6 space-y-1 text-sm">
          <p>{t("issuedAt", { date: format.dateTime(certificate.issuedAt, { dateStyle: "long" }) })}</p>
          <p>{t("language", { language: LANGUAGES[certificate.locale] })}</p>
          <p className="break-all">{t("code", { code })}</p>
        </div>
        <p className="mt-6 text-sm">{t("disclaimer")}</p>
      </article>
      <p className="mt-6 text-center">{t("verified")}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={`/${locale}/certificate/${code}/image`} download="certificado.png" className={buttonVariants()}>
          {t("download")}
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "outline" })}
        >
          {t("linkedin")}
        </a>
      </div>
    </>
  );
}
