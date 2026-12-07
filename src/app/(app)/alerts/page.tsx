import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AlertsView } from "@/components/views/AlertsView";
import { getSymbol } from "@/lib/symbols";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("alerts") };
}

export default async function AlertsPage({ searchParams }: { searchParams: Promise<{ symbol?: string | string[] }> }) {
  const raw = (await searchParams).symbol;
  // Only a known ticker is accepted from the URL.
  const symbol = getSymbol(typeof raw === "string" ? raw : "")?.symbol ?? "QNBK";
  return <AlertsView initialSymbol={symbol} />;
}
