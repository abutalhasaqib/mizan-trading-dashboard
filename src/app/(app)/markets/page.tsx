import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MarketsView } from "@/components/views/MarketsView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("markets") };
}

export default function MarketsPage() {
  return <MarketsView />;
}
