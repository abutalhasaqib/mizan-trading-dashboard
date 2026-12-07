"use client";

import { ArrowRight, Gauge, Languages, Moon, ShieldCheck, Sun, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { setCookie, useTheme } from "@/app/providers";
import { AuthorCredit } from "@/components/shell/AuthorCredit";
import { Logo } from "@/components/shell/Logo";
import { LOCALE_COOKIE } from "@/i18n/config";
import { api } from "@/lib/api";
import { Button, IconButton } from "@/ui/Button";

export function LoginView({ next }: { next: string }) {
  const t = useTranslations("login");
  const locale = useLocale();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function enter() {
    setState("loading");
    try {
      await api.signIn();
      // A full navigation, so the new session cookie is sent with the first request.
      window.location.assign(next);
    } catch {
      setState("error");
    }
  }

  const features = [
    { icon: Zap, title: t("f1Title"), body: t("f1Body") },
    { icon: Languages, title: t("f2Title"), body: t("f2Body") },
    { icon: ShieldCheck, title: t("f3Title"), body: t("f3Body") },
    { icon: Gauge, title: t("f4Title"), body: t("f4Body") },
  ];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <main className="flex flex-col px-5 py-5 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <IconButton
              label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              onClick={() => {
                setCookie(LOCALE_COOKIE, locale === "ar" ? "en" : "ar");
                router.refresh();
              }}
            >
              <span aria-hidden className="text-[13px] font-semibold">{locale === "ar" ? "EN" : "ع"}</span>
            </IconButton>
            <IconButton label={theme === "dark" ? t("lightTheme") : t("darkTheme")} onClick={toggle}>
              {theme === "dark" ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
            </IconButton>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <p className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            <span className="size-1.5 rounded-full bg-current" />
            {t("badge")}
          </p>
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-4xl">{t("title")}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("body")}</p>

          <Button variant="primary" size="lg" className="group mt-7 h-12 w-full text-base" onClick={enter} disabled={state === "loading"} aria-busy={state === "loading"}>
            {state === "loading" ? t("entering") : t("enter")}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
          </Button>
          <p role="alert" className="mt-2 min-h-5 text-[13px] text-down">
            {state === "error" ? t("error") : ""}
          </p>
          <p className="text-xs leading-relaxed text-muted">{t("noAccount")}</p>
        </div>

        <div className="flex flex-col gap-1.5 text-xs text-muted">
          <AuthorCredit />
          <p>{t("footer")}</p>
        </div>
      </main>

      <aside className="relative hidden overflow-hidden border-s border-line bg-surface lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-accent-soft blur-3xl" />
        <h2 className="relative text-sm font-semibold tracking-wider text-muted uppercase">{t("featuresTitle")}</h2>
        <ul className="relative mt-6 flex flex-col gap-2">
          {features.map((f) => (
            <li key={f.title} className="group flex gap-4 rounded-xl border border-transparent p-4 transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line hover:bg-bg">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted transition-colors duration-200 group-hover:bg-accent group-hover:text-accent-fg">
                <f.icon aria-hidden className="size-5" />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-ink">{f.title}</h3>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
