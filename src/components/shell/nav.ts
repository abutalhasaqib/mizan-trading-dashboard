import { ArrowLeftRight, Bell, BriefcaseBusiness, ChartCandlestick, ClipboardList, LayoutDashboard, type LucideIcon } from "lucide-react";

export interface NavItem {
  key: "overview" | "markets" | "trade" | "portfolio" | "orders" | "alerts";
  href: string;
  icon: LucideIcon;
  /** Path prefix that marks the item as current. */
  match: string;
}

export const NAV: NavItem[] = [
  { key: "overview", href: "/", icon: LayoutDashboard, match: "/" },
  { key: "markets", href: "/markets", icon: ChartCandlestick, match: "/markets" },
  { key: "trade", href: "/trade/QNBK", icon: ArrowLeftRight, match: "/trade" },
  { key: "portfolio", href: "/portfolio", icon: BriefcaseBusiness, match: "/portfolio" },
  { key: "orders", href: "/orders", icon: ClipboardList, match: "/orders" },
  { key: "alerts", href: "/alerts", icon: Bell, match: "/alerts" },
];

export function isActive(item: NavItem, pathname: string): boolean {
  return item.match === "/" ? pathname === "/" : pathname.startsWith(item.match);
}
