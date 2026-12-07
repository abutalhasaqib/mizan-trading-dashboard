import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonClass } from "@/ui/Button";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-center">
      <p className="num text-5xl font-semibold text-accent">404</p>
      <h1 className="text-xl font-semibold text-ink">{t("title")}</h1>
      <p className="max-w-sm text-sm text-muted">{t("body")}</p>
      <Link href="/markets" className={buttonClass("primary", "md", "mt-2")}>
        {t("action")}
      </Link>
    </div>
  );
}
