import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TradeView } from "@/components/views/TradeView";
import { getSymbol } from "@/lib/symbols";

type Props = { params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const meta = getSymbol((await params).symbol);
  return { title: meta ? `${meta.symbol} · ${meta.name}` : "Trade" };
}

export default async function TradePage({ params }: Props) {
  const meta = getSymbol((await params).symbol);
  if (!meta) notFound();
  return <TradeView symbol={meta.symbol} />;
}
