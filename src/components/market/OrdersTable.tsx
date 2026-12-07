"use client";

import { ArrowDownRight, ArrowUpRight, ClipboardList, X } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { formatDateTime, formatInt, formatMoney, formatPrice } from "@/lib/format";
import { getSymbol } from "@/lib/symbols";
import type { Order } from "@/store/slices";
import { Button, buttonClass } from "@/ui/Button";
import { Badge, EmptyState } from "@/ui/Card";
import { cn } from "@/ui/cn";
import { useCancelOrder } from "./useOrders";

const statusTone = { open: "accent", filled: "up", cancelled: "neutral" } as const;

export function SideBadge({ side }: { side: Order["side"] }) {
  const t = useTranslations("orders");
  const Icon = side === "buy" ? ArrowUpRight : ArrowDownRight;
  return (
    <Badge tone={side === "buy" ? "up" : "down"}>
      <Icon aria-hidden className="size-3" />
      {t(side)}
    </Badge>
  );
}

const th = "px-4 py-2.5 text-start text-xs font-medium whitespace-nowrap text-muted";
const td = "px-4 py-3 whitespace-nowrap";

export function OrdersTable({
  orders,
  compact,
  emptyTitle,
  emptyBody,
}: {
  orders: Order[];
  compact?: boolean;
  emptyTitle: string;
  emptyBody: string;
}) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const cancel = useCancelOrder();

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList aria-hidden className="size-4.5" />}
        title={emptyTitle}
        body={emptyBody}
        action={
          <Link href="/trade/QNBK" className={buttonClass("primary", "sm")}>
            {t("placeFirst")}
          </Link>
        }
      />
    );
  }

  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full min-w-max text-[13px]">
        <caption className="sr-only">{t("tableCaption")}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={th}>{t("symbol")}</th>
            <th scope="col" className={th}>{t("side")}</th>
            <th scope="col" className={cn(th, compact && "hidden")}>{t("type")}</th>
            <th scope="col" className={cn(th, "text-end")}>{t("qty")}</th>
            <th scope="col" className={cn(th, "text-end")}>{t("price")}</th>
            <th scope="col" className={cn(th, "text-end", compact && "hidden")}>{t("value")}</th>
            <th scope="col" className={th}>{t("status")}</th>
            <th scope="col" className={cn(th, compact && "hidden")}>{t("time")}</th>
            <th scope="col" className={cn(th, "text-end")}>
              <span className="sr-only">{t("actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const price = order.filledPrice ?? order.limitPrice;
            const ref = getSymbol(order.symbol)?.prevClose;
            return (
              <tr key={order.id} className="group border-b border-line transition-colors duration-150 last:border-0 hover:bg-surface-2">
                <th scope="row" className={cn(td, "text-start font-semibold")}>
                  <Link href={`/trade/${order.symbol}`} className="rounded text-ink underline-offset-4 hover:text-accent hover:underline">
                    {order.symbol}
                  </Link>
                </th>
                <td className={td}>
                  <SideBadge side={order.side} />
                </td>
                <td className={cn(td, "text-muted", compact && "hidden")}>{t(order.type)}</td>
                <td className={cn(td, "num text-end")}>{formatInt(order.qty)}</td>
                <td className={cn(td, "num text-end")}>{price !== undefined ? formatPrice(price, ref) : t("market")}</td>
                <td className={cn(td, "num text-end", compact && "hidden")}>
                  {price !== undefined ? formatMoney(price * order.qty) : "—"}
                </td>
                <td className={td}>
                  <Badge tone={statusTone[order.status]}>{t(`statuses.${order.status}`)}</Badge>
                </td>
                <td className={cn(td, "num text-muted", compact && "hidden")}>
                  {formatDateTime(order.filledAt ?? order.createdAt, locale)}
                </td>
                <td className={cn(td, "text-end")}>
                  {order.status === "open" && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => cancel(order)}
                      aria-label={t("cancelLabel", { id: order.id, symbol: order.symbol })}
                    >
                      <X aria-hidden className="size-3.5" />
                      {t("cancel")}
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
