"use client";

import { Popover } from "radix-ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useFeed, useFeedStatus } from "@/feed/FeedProvider";
import { SIM_SPEEDS } from "@/feed/transports";
import { formatTime } from "@/lib/format";
import { Button } from "@/ui/Button";
import { cn } from "@/ui/cn";
import { Segmented } from "@/ui/Segmented";

const tone = {
  open: "text-up",
  connecting: "text-warn",
  reconnecting: "text-warn",
  idle: "text-muted",
  closed: "text-down",
} as const;

/**
 * Keeps the state of the data feed visible at all times. A trader must never
 * mistake stale prices for live ones.
 */
export function ConnectionStatus() {
  const t = useTranslations("status");
  const locale = useLocale();
  const status = useFeedStatus();
  const { feed, store, simulated, speed, setSpeed } = useFeed();
  const [open, setOpen] = useState(false);
  const [rates, setRates] = useState({ messages: 0, flushes: 0, last: 0 });

  // Sample throughput only while the panel is open.
  useEffect(() => {
    if (!open) return;
    let prev = { ...feed.stats };
    const id = setInterval(() => {
      const now = { ...feed.stats };
      setRates({ messages: now.messages - prev.messages, flushes: now.flushes - prev.flushes, last: store.lastUpdate });
      prev = now;
    }, 1000);
    return () => clearInterval(id);
  }, [open, feed, store]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn(
          "group inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium transition-colors hover:bg-surface-2",
          "data-[state=open]:bg-surface-2",
        )}
        aria-label={t("label", { state: t(status) })}
        data-feed-status={status}
      >
        <span className={cn("relative flex size-2 rounded-full bg-current", tone[status], status === "open" && "anim-pulse")} />
        <span role="status" className="hidden text-ink sm:inline">
          {t(status)}
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="anim-pop z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-surface p-4 shadow-pop focus:outline-none"
        >
          <p className="text-sm font-semibold text-ink">{t("title")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">{t(`help.${status}`)}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 text-[13px]">
            <dt className="text-muted">{t("lastUpdate")}</dt>
            <dd className="num text-end text-ink">{rates.last ? formatTime(rates.last, locale) : "—"}</dd>
            <dt className="text-muted">{t("messages")}</dt>
            <dd className="num text-end text-ink">{rates.messages}</dd>
            <dt className="text-muted">{t("paints")}</dt>
            <dd className="num text-end text-ink">{rates.flushes}</dd>
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-muted">{t("batchingNote")}</p>
          {simulated && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-1.5 text-[13px] font-medium text-ink">{t("speed")}</p>
              <Segmented
                size="sm"
                className="w-full"
                label={t("speed")}
                value={speed}
                onChange={setSpeed}
                options={SIM_SPEEDS.map((s) => ({ value: s, label: t(`speeds.${s}`) }))}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{t(`speedHelp.${speed}`)}</p>
            </div>
          )}
          <Button
            size="sm"
            className="mt-3 w-full"
            disabled={status !== "open"}
            onClick={() => feed.simulateDrop()}
          >
            {t("simulateDrop")}
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
