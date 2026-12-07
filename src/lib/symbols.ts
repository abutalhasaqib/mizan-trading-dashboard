import { hashString, mulberry32 } from "./prng";

export type Sector =
  | "banks"
  | "industrials"
  | "transport"
  | "telecom"
  | "realEstate"
  | "consumer"
  | "insurance";

export const SECTORS: Sector[] = [
  "banks",
  "industrials",
  "transport",
  "telecom",
  "realEstate",
  "consumer",
  "insurance",
];

export interface SymbolMeta {
  symbol: string;
  name: string;
  nameAr: string;
  sector: Sector;
  /** Previous close, in QAR. Simulated. */
  prevClose: number;
  /** Relative liquidity, drives simulated volume and book size. */
  liquidity: number;
}

/**
 * Tickers resemble Qatar Stock Exchange listings so the demo feels familiar.
 * Every price in this app is generated; none is real market data.
 */
export const SYMBOLS: SymbolMeta[] = [
  { symbol: "QNBK", name: "QNB Group", nameAr: "مجموعة QNB", sector: "banks", prevClose: 17.42, liquidity: 1.0 },
  { symbol: "QIBK", name: "Qatar Islamic Bank", nameAr: "مصرف قطر الإسلامي", sector: "banks", prevClose: 21.86, liquidity: 0.7 },
  { symbol: "CBQK", name: "Commercial Bank", nameAr: "البنك التجاري", sector: "banks", prevClose: 4.615, liquidity: 0.8 },
  { symbol: "DHBK", name: "Doha Bank", nameAr: "بنك الدوحة", sector: "banks", prevClose: 2.478, liquidity: 0.9 },
  { symbol: "MARK", name: "Masraf Al Rayan", nameAr: "مصرف الريان", sector: "banks", prevClose: 2.334, liquidity: 1.0 },
  { symbol: "QIIK", name: "Qatar International Islamic Bank", nameAr: "الدولي الإسلامي", sector: "banks", prevClose: 10.95, liquidity: 0.5 },
  { symbol: "DUBK", name: "Dukhan Bank", nameAr: "بنك دخان", sector: "banks", prevClose: 3.582, liquidity: 0.6 },
  { symbol: "IQCD", name: "Industries Qatar", nameAr: "صناعات قطر", sector: "industrials", prevClose: 12.71, liquidity: 0.8 },
  { symbol: "MPHC", name: "Mesaieed Petrochemical", nameAr: "مسيعيد للبتروكيماويات", sector: "industrials", prevClose: 1.412, liquidity: 0.9 },
  { symbol: "QAMC", name: "Qatar Aluminium Manufacturing", nameAr: "قامكو", sector: "industrials", prevClose: 1.336, liquidity: 0.9 },
  { symbol: "QEWS", name: "Qatar Electricity & Water", nameAr: "الكهرباء والماء", sector: "industrials", prevClose: 15.88, liquidity: 0.4 },
  { symbol: "GISS", name: "Gulf International Services", nameAr: "الخليج الدولية للخدمات", sector: "industrials", prevClose: 3.127, liquidity: 0.7 },
  { symbol: "AHCS", name: "Aamal Company", nameAr: "أعمال", sector: "industrials", prevClose: 0.874, liquidity: 0.6 },
  { symbol: "QGTS", name: "Nakilat", nameAr: "ناقلات", sector: "transport", prevClose: 4.538, liquidity: 0.8 },
  { symbol: "QNNS", name: "Milaha", nameAr: "ملاحة", sector: "transport", prevClose: 11.24, liquidity: 0.4 },
  { symbol: "ORDS", name: "Ooredoo", nameAr: "أريدُ", sector: "telecom", prevClose: 12.96, liquidity: 0.6 },
  { symbol: "VFQS", name: "Vodafone Qatar", nameAr: "فودافون قطر", sector: "telecom", prevClose: 2.391, liquidity: 0.8 },
  { symbol: "BRES", name: "Barwa Real Estate", nameAr: "بروة العقارية", sector: "realEstate", prevClose: 2.744, liquidity: 0.7 },
  { symbol: "UDCD", name: "United Development", nameAr: "المتحدة للتنمية", sector: "realEstate", prevClose: 1.058, liquidity: 0.8 },
  { symbol: "ERES", name: "Ezdan Holding", nameAr: "إزدان القابضة", sector: "realEstate", prevClose: 1.019, liquidity: 0.9 },
  { symbol: "QFLS", name: "Qatar Fuel", nameAr: "قطر للوقود", sector: "consumer", prevClose: 15.03, liquidity: 0.5 },
  { symbol: "BLDN", name: "Baladna", nameAr: "بلدنا", sector: "consumer", prevClose: 1.287, liquidity: 0.9 },
  { symbol: "MCGS", name: "Medicare Group", nameAr: "الرعاية الطبية", sector: "consumer", prevClose: 4.902, liquidity: 0.4 },
  { symbol: "QATI", name: "Qatar Insurance", nameAr: "قطر للتأمين", sector: "insurance", prevClose: 2.065, liquidity: 0.6 },
];

const BY_SYMBOL = new Map(SYMBOLS.map((s) => [s.symbol, s]));

export function getSymbol(symbol: string): SymbolMeta | undefined {
  return BY_SYMBOL.get(symbol.toUpperCase());
}

/** Minimum price increment: 0.001 below 10 QAR, 0.01 from 10 QAR up. */
export function tickSize(price: number): number {
  return price < 10 ? 0.001 : 0.01;
}

export function priceDecimals(price: number): number {
  return price < 10 ? 3 : 2;
}

export function roundToTick(price: number): number {
  const tick = tickSize(price);
  return Math.max(tick, Math.round(price / tick) * tick);
}

/** Opening state for a symbol, identical on server and client. */
export function openingState(meta: SymbolMeta) {
  const rand = mulberry32(hashString(meta.symbol) ^ 0x9e3779b9);
  const openMove = (rand() - 0.5) * 0.012;
  const dayMove = (rand() - 0.48) * 0.035;
  const open = roundToTick(meta.prevClose * (1 + openMove));
  const last = roundToTick(meta.prevClose * (1 + dayMove));
  const high = roundToTick(Math.max(open, last) * (1 + rand() * 0.006));
  const low = roundToTick(Math.min(open, last) * (1 - rand() * 0.006));
  const volume = Math.round((400_000 + rand() * 3_600_000) * meta.liquidity);
  return { open, last, high, low, volume };
}
