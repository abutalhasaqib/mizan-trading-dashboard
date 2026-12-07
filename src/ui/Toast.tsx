"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "./cn";

export interface ToastItem {
  id: number;
  tone: "success" | "error" | "info";
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(item: Omit<ToastItem, "id">) {
  items = [...items, { ...item, id: ++seq }].slice(-4);
  emit();
}

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

const EMPTY: ToastItem[] = [];
const icons = { success: CircleCheck, error: CircleAlert, info: Info };
const toneClass = { success: "text-up", error: "text-down", info: "text-accent" };

function ToastCard({ item }: { item: ToastItem }) {
  const t = useTranslations("common");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const Icon = icons[item.tone];
  // Toasts with an action stay longer, and all of them wait while hovered or focused.
  const duration = item.action ? 8000 : 5000;
  const start = () => {
    timer.current = setTimeout(() => dismiss(item.id), duration);
  };
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => {
    start();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <li
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
      className="anim-toast pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-pop"
    >
      <Icon aria-hidden className={cn("mt-0.5 size-4.5 shrink-0", toneClass[item.tone])} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{item.title}</p>
        {item.description && <p className="mt-0.5 text-[13px] text-muted">{item.description}</p>}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              dismiss(item.id);
            }}
            className="mt-2 cursor-pointer rounded-md text-[13px] font-semibold text-accent underline-offset-4 hover:underline"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={t("dismiss")}
        onClick={() => dismiss(item.id)}
        className="-me-1 -mt-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </li>
  );
}

/** A polite live region: results are announced without stealing focus. */
export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => EMPTY,
  );
  const t = useTranslations("common");
  return (
    <ol
      role="status"
      aria-live="polite"
      aria-label={t("notifications")}
      className="pointer-events-none fixed inset-x-3 bottom-20 z-[60] flex flex-col gap-2 sm:inset-x-auto sm:end-5 sm:w-96 md:bottom-5"
    >
      {list.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </ol>
  );
}
