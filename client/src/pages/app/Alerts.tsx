/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { BellRing } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, EmptyState, ErrorState, PageHeader, Skeleton, Tabs } from "@/components/kj";
import { AlertCard } from "@/components/care";

type Filter = "open" | "all" | "resolved";

export default function Alerts() {
  const [filter, setFilter] = useState<Filter>("open");
  const q = trpc.family.alerts.useQuery();
  const utils = trpc.useUtils();
  const ack = trpc.family.acknowledgeAlert.useMutation({ onSuccess: () => utils.family.alerts.invalidate() });

  const rows = q.data ?? [];
  const open = rows.filter((r) => r.alert.status !== "resolved");
  const resolved = rows.filter((r) => r.alert.status === "resolved");
  const shown = filter === "open" ? open : filter === "resolved" ? resolved : rows;

  return (
    <AppShell title="Alerts">
      <PageHeader eyebrow="Alerts" title="What needs a person" subtitle="Every alert has an owner and a chain. If nobody picks it up, it climbs to the next person — it does not disappear." />
      <Tabs
        label="Filter alerts"
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: "open", label: "Open", count: open.length },
          { id: "resolved", label: "Resolved", count: resolved.length },
          { id: "all", label: "All", count: rows.length },
        ]}
      />
      {q.isLoading ? <div className="space-y-3"><Skeleton className="h-40 w-full" /><Skeleton className="h-40 w-full" /></div> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {!q.isLoading && !shown.length ? (
        <EmptyState icon={<BellRing className="size-6" aria-hidden />} title="No alerts here" body="A quiet inbox is good news. Alerts appear here when a call is missed, a red flag is heard, or a critical dose is missed twice." />
      ) : null}
      <div className="space-y-3">
        {shown.map(({ alert, seniorName }) => (
          <AlertCard
            key={alert.id}
            alert={alert}
            seniorName={seniorName}
            onAcknowledge={alert.status === "open" ? () => ack.mutate({ alertId: alert.id }) : undefined}
            busy={ack.isPending}
            showChain={false}
          />
        ))}
      </div>
      <div className="mt-6 rounded-[14px] border border-line bg-surface p-4">
        <p className="type-sm text-ink-2">If an alert is about a medical emergency, do not wait for the app. Call 108 or your local emergency number, then call your parent. Kaalaji is not an emergency service.</p>
      </div>
    </AppShell>
  );
}
