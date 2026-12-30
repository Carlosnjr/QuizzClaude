import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { serverEnv } from "@/env";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Privacy"))("title") };
}

const SECTIONS = ["guest", "account", "certificate", "abuse", "providers", "rights"] as const;

export default async function PrivacyPage() {
  // O contato vem do ambiente em execução, não do build.
  await connection();
  const t = await getTranslations("Privacy");
  const email = serverEnv().CONTACT_EMAIL;
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-4">{t("intro")}</p>
      {SECTIONS.map((section) => (
        <section key={section} className="mt-8">
          <h2 className="text-xl font-semibold">{t(`${section}Title`)}</h2>
          <p className="mt-2">{t(`${section}Text`)}</p>
        </section>
      ))}
      {email && <p className="mt-8">{t("contact", { email })}</p>}
    </>
  );
}
