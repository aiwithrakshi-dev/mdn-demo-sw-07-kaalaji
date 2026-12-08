/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, Textarea } from "@/components/kj";
import { useFamily } from "@/hooks/useFamily";

export default function Messages() {
  const { senior } = useFamily();
  const q = trpc.family.messages.useQuery({ seniorId: senior?.id ?? 0 }, { enabled: Boolean(senior) });
  const utils = trpc.useUtils();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const send = trpc.family.sendMessage.useMutation({
    onSuccess: () => { setBody(""); utils.family.messages.invalidate(); },
    onError: (e) => setError(e.message),
  });

  const items = [...(q.data?.items ?? [])].reverse();

  return (
    <AppShell title="Messages">
      <PageHeader
        eyebrow="Messages"
        title={`Notes to ${senior?.preferredName.split(" ")[0] ?? "your parent"}`}
        subtitle="A message is read out on the next check-in call, in their language. It is not an SMS and not a notification they have to read."
      />
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      {q.data ? (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {items.length ? items.map((m) => (
                <div key={m.id} className={`max-w-[88%] rounded-[14px] px-4 py-3 ${m.direction === "to_senior" ? "ml-auto bg-primary text-on-primary" : "bg-surface-2 text-ink"}`}>
                  <p className="mb-1 text-[12px] font-semibold opacity-75">{m.direction === "to_senior" ? `From ${m.authorName ?? "the family"}` : `${senior?.preferredName.split(" ")[0]} · said on the call`}</p>
                  <p className="text-[16px] leading-6">{m.body}</p>
                  <p className="mt-1 text-[11px] opacity-70">{m.at}</p>
                </div>
              )) : <EmptyState icon={<MessageSquare className="size-6" aria-hidden />} title="No messages yet" body="Write the first note below. It will be read out on the next call, after the check-in questions." />}
            </div>
          </Card>
          {q.data.scopes.messages ? (
            <Card className="p-4">
              <label htmlFor="msg" className="type-label text-ink">New message</label>
              <Textarea id="msg" rows={3} className="mt-2" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Amma, I will call on Sunday after the temple. Take the tablet with breakfast." />
              {error ? <p role="alert" className="mt-2 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{error}</p> : null}
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="type-sm text-ink-2">Short is kinder. One or two sentences.</p>
                <Button loading={send.isPending} disabled={body.trim().length < 2} onClick={() => { setError(null); if (senior) send.mutate({ seniorId: senior.id, body }); }} icon={<Send className="size-4" aria-hidden />}>Send</Button>
              </div>
            </Card>
          ) : (
            <Card className="p-4"><p className="type-sm text-ink-2">Messages are turned off for this parent. You can ask them on the next call, or change the privacy choice with their agreement in Family and privacy.</p></Card>
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
