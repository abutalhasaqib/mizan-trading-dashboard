"use client";

import { Bell, BellRing, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { LivePrice } from "@/components/market/LivePrice";
import { useFeed } from "@/feed/FeedProvider";
import { formatDateTime, formatPrice } from "@/lib/format";
import { SYMBOLS, getSymbol, priceDecimals } from "@/lib/symbols";
import { useAppDispatch, useAppSelector } from "@/store";
import { alertAdded, alertRemoved, alertRestored, type Alert } from "@/store/slices";
import { Button, IconButton } from "@/ui/Button";
import { Badge, Card, CardHeader, EmptyState } from "@/ui/Card";
import { cn } from "@/ui/cn";
import { Field, inputClass } from "@/ui/Field";
import { Segmented } from "@/ui/Segmented";
import { toast } from "@/ui/Toast";
import { PageHeader } from "./PageHeader";

function AlertForm({ initialSymbol }: { initialSymbol: string }) {
  const t = useTranslations("alerts");
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const { store } = useFeed();
  const selectId = useId();
  const [symbol, setSymbol] = useState(initialSymbol);
  const [op, setOp] = useState<Alert["op"]>("above");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string>();

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(price);
    const last = store.getQuote(symbol)?.last ?? 0;
    if (price.trim() === "" || !Number.isFinite(value) || value <= 0) return setError(t("errors.price"));
    // An alert that is already true would fire instantly, which is never what was meant.
    if (op === "above" && value <= last) return setError(t("errors.alreadyAbove", { last: formatPrice(last) }));
    if (op === "below" && value >= last) return setError(t("errors.alreadyBelow", { last: formatPrice(last) }));
    setError(undefined);
    dispatch(
      alertAdded({ id: crypto.randomUUID(), symbol, op, price: value, status: "active", createdAt: Date.now() }),
    );
    toast({ tone: "success", title: t("createdTitle"), description: t("createdBody", { symbol }) });
    setPrice("");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor={selectId} className="text-[13px] font-medium text-ink">
            {t("symbol")}
          </label>
          <span className="text-xs text-muted">
            {t("lastPrice")} <LivePrice symbol={symbol} className="font-medium text-ink" />
          </span>
        </div>
        <select id={selectId} value={symbol} onChange={(e) => setSymbol(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
          {SYMBOLS.map((s) => (
            <option key={s.symbol} value={s.symbol}>
              {s.symbol} · {locale === "ar" ? s.nameAr : s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-ink">{t("condition")}</span>
        <Segmented
          className="w-full"
          label={t("condition")}
          value={op}
          onChange={setOp}
          options={[
            { value: "above", label: t("above") },
            { value: "below", label: t("below") },
          ]}
        />
      </div>
      <Field
        label={t("price")}
        numeric
        inputMode="decimal"
        autoComplete="off"
        suffix="QAR"
        placeholder={(store.getQuote(symbol)?.last ?? 0).toFixed(priceDecimals(getSymbol(symbol)?.prevClose ?? 1))}
        value={price}
        onChange={(e) => {
          setPrice(e.target.value.replace(/[^\d.]/g, ""));
          setError(undefined);
        }}
        error={error}
      />
      <Button type="submit" variant="primary" size="lg">
        <Bell aria-hidden className="size-4" />
        {t("create")}
      </Button>
    </form>
  );
}

export function AlertsView({ initialSymbol }: { initialSymbol: string }) {
  const t = useTranslations("alerts");
  const tc = useTranslations("common");
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const alerts = useAppSelector((s) => s.alerts);

  function remove(alert: Alert) {
    dispatch(alertRemoved(alert.id));
    toast({
      tone: "info",
      title: t("removedTitle"),
      action: { label: tc("undo"), onClick: () => dispatch(alertRestored(alert)) },
    });
  }

  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="grid grid-cols-1 gap-3 md:gap-4 lg:grid-cols-3">
        <Card className="lg:self-start">
          <CardHeader title={t("newAlert")} />
          <AlertForm key={initialSymbol} initialSymbol={initialSymbol} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={t("yourAlerts")} description={t("count", { count: alerts.length })} />
          {alerts.length === 0 ? (
            <EmptyState icon={<BellRing aria-hidden className="size-4.5" />} title={t("emptyTitle")} body={t("emptyBody")} />
          ) : (
            <ul>
              {alerts.map((alert) => {
                const ref = getSymbol(alert.symbol)?.prevClose;
                return (
                  <li key={alert.id} className="group flex items-center gap-3 border-b border-line px-4 py-3 transition-colors duration-150 last:border-0 hover:bg-surface-2">
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", alert.status === "active" ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted")}>
                      {alert.status === "active" ? <Bell aria-hidden className="size-4" /> : <BellRing aria-hidden className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink">
                        <span className="font-semibold">{alert.symbol}</span>{" "}
                        {t(alert.op === "above" ? "risesAbove" : "fallsBelow")}{" "}
                        <span className="num font-semibold">{formatPrice(alert.price, ref)}</span>
                      </p>
                      <p className="text-xs text-muted">
                        {alert.status === "triggered" && alert.triggeredAt
                          ? t("triggeredAt", { time: formatDateTime(alert.triggeredAt, locale) })
                          : t("createdAt", { time: formatDateTime(alert.createdAt, locale) })}
                        <span className="mx-1.5">·</span>
                        {t("now")} <LivePrice symbol={alert.symbol} />
                      </p>
                    </div>
                    <Badge tone={alert.status === "active" ? "accent" : "neutral"}>{t(`statuses.${alert.status}`)}</Badge>
                    <IconButton size="sm" label={t("remove", { symbol: alert.symbol })} onClick={() => remove(alert)} className="hover:bg-down-soft hover:text-down">
                      <Trash2 aria-hidden className="size-4" />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
