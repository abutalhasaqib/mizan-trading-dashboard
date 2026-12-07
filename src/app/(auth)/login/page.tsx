import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginView } from "@/components/views/LoginView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("login"))("metaTitle") };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const raw = (await searchParams).next;
  // Only same-site paths are honoured, which closes the open-redirect hole.
  const next = typeof raw === "string" && /^\/(?!\/)[\w\-/]*$/.test(raw) ? raw : "/";
  return <LoginView next={next} />;
}
