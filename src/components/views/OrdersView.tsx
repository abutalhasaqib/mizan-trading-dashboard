"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { OrdersTable } from "@/components/market/OrdersTable";
import { useAppSelector } from "@/store";
import { Card } from "@/ui/Card";
import { Segmented } from "@/ui/Segmented";
import { PageHeader } from "./PageHeader";

export function OrdersView() {
  const t = useTranslations("orders");
  const orders = useAppSelector((s) => s.orders);
  const [tab, setTab] = useState<"open" | "history">("open");
  const open = useMemo(() => orders.filter((o) => o.status === "open"), [orders]);
  const history = useMemo(() => orders.filter((o) => o.status !== "open"), [orders]);

  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Card>
        <div className="border-b border-line p-3">
          <Segmented
            label={t("title")}
            value={tab}
            onChange={setTab}
            options={[
              { value: "open", label: `${t("openTab")} (${open.length})` },
              { value: "history", label: `${t("historyTab")} (${history.length})` },
            ]}
          />
        </div>
        {tab === "open" ? (
          <OrdersTable orders={open} emptyTitle={t("emptyOpenTitle")} emptyBody={t("emptyOpenBody")} />
        ) : (
          <OrdersTable orders={history} emptyTitle={t("emptyHistoryTitle")} emptyBody={t("emptyHistoryBody")} />
        )}
      </Card>
    </>
  );
}
