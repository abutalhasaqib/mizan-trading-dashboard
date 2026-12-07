import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PortfolioView } from "@/components/views/PortfolioView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("portfolio") };
}

export default function PortfolioPage() {
  return <PortfolioView />;
}
