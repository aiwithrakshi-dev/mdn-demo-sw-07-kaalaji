/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { useEffect, useState } from "react";
import { Copy, Mail, PauseCircle, PlayCircle, Plus, UserPlus, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AppShell } from "@/components/shells";
import { Button, Card, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, StatusPill } from "@/components/kj";
import { ConsentRecord, PrivacyChoices } from "@/components/care";
import { useFamily } from "@/hooks/useFamily";

type Scopes = { calls: boolean; recordings: boolean; mood: boolean; medicines: boolean; healthNotes: boolean; messages: boolean };

export default function Family() {
  const { family, membership, seniors, ctx } = useFamily();
  const q = trpc.family.family.useQuery();
  const utils = trpc.useUtils();
  const isAdmin = membership?.role === "admin";
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [seniorOpen, setSeniorOpen] = useState(false);
  const [pForm, setPForm] = useState({ preferredName: "", fullName: "", age: 72, language: "kn" as "kn" | "hi" | "en", phone: "", area: "Hassan", callTime: "09:30", emergencyName: "", emergencyPhone: "" });
  const [err, setErr] = useState<string | null>(null);

  const invite = trpc.family.inviteMember.useMutation({
    onSuccess: (r) => { setInviteLink(r.link); utils.family.family.invalidate(); },
    onError: (e) => setErr(e.message),
  });
  const addSenior = trpc.family.addSenior.useMutation({
    onSuccess: () => { setSeniorOpen(false); utils.family.context.invalidate(); utils.family.family.invalidate(); },
    onError: (e) => setErr(e.message),
  });

  return (
    <AppShell title="Family">
      <PageHeader eyebrow="Family" title="Who is in this circle" subtitle="Invite the people your parent is comfortable with. Every member sees only what your parent has agreed to share." />
      {q.isLoading ? <Skeleton className="h-96 w-full" /> : null}
      {q.error ? <ErrorState message={q.error.message} onRetry={() => q.refetch()} /> : null}
      <div className="space-y-6">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="type-h2 flex items-center gap-2 text-ink"><Users className="size-5 text-primary" aria-hidden /> Members</h2>
            {isAdmin ? <Button size="sm" variant="secondary" onClick={() => { setInviteOpen(true); setInviteLink(null); setErr(null); }} icon={<UserPlus className="size-4" aria-hidden />}>Invite</Button> : null}
          </div>
          <div className="space-y-2">
            {q.data?.members.map((m) => (
              <Card key={m.membership.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div>
                  <p className="text-[16px] font-semibold text-ink">{m.name} {m.membership.userId === membership?.userId ? <span className="type-sm font-normal text-ink-2">(you)</span> : null}</p>
                  <p className="type-sm text-ink-2">{m.email} · {m.timeZone} · {m.membership.relationship}</p>
                </div>
                <StatusPill tone={m.membership.role === "admin" ? "info" : "neutral"}>{m.membership.role === "admin" ? "Family admin" : "Member"}</StatusPill>
              </Card>
            ))}
          </div>
          {q.data?.invites.length ? (
            <div className="mt-3">
              <p className="type-label text-ink-2">Pending invitations</p>
              <ul className="mt-1 space-y-1">
                {q.data.invites.filter((i) => !i.acceptedAt).map((i) => (
                  <li key={i.id} className="type-sm flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-surface-2 px-3 py-2">
                    <span className="flex items-center gap-2 text-ink"><Mail className="size-4 text-ink-2" aria-hidden /> {i.email} · {i.role}</span>
                    <a href={`/invite/${i.token}`} className="font-semibold text-primary hover:underline">Open invitation link</a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="type-h2 text-ink">Parents</h2>
            <Button size="sm" variant="secondary" onClick={() => { setSeniorOpen(true); setErr(null); }} icon={<Plus className="size-4" aria-hidden />}>Add a parent</Button>
          </div>
          <div className="space-y-4">
            {seniors.map((s) => (
              <SeniorCard key={s.id} senior={s} isAdmin={isAdmin} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="type-h2 mb-3 text-ink">Consent records</h2>
          <div className="space-y-3">
            {seniors.map((s) => (
              <div key={s.id}>
                <p className="type-label mb-2 text-ink-2">{s.preferredName}</p>
                {s.consent ? <ConsentRecord record={s.consent} /> : <Card className="p-4"><p className="type-sm text-ink-2">No consent recorded yet. Calls cannot begin until {s.preferredName.split(" ")[0]} agrees on the phone.</p></Card>}
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a family member"
        footer={inviteLink ? <Button onClick={() => setInviteOpen(false)}>Done</Button> : <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button><Button loading={invite.isPending} onClick={() => { setErr(null); invite.mutate({ email: inviteEmail, role: inviteRole }); }}>Create invitation</Button></div>}
      >
        {inviteLink ? (
          <div className="space-y-3">
            <p className="type-body text-ink">The invitation is ready. In this demo no email is sent — copy the link and share it privately.</p>
            <div className="flex items-center gap-2">
              <Input readOnly value={`${window.location.origin}${inviteLink}`} aria-label="Invitation link" />
              <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}${inviteLink}`); setCopied(true); }} icon={<Copy className="size-4" aria-hidden />}>{copied ? "Copied" : "Copy"}</Button>
            </div>
            <p className="type-sm text-ink-2">The link works once and expires in seven days.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Email" htmlFor="invite-email"><Input id="invite-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="sister@example.com" /></Field>
            <Field label="Role" htmlFor="invite-role" hint="Admins can invite people, change medicines and record privacy choices.">
              <Select id="invite-role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "member" | "admin")}><option value="member">Member</option><option value="admin">Family admin</option></Select>
            </Field>
            {err ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
          </div>
        )}
      </Modal>

      <Modal
        open={seniorOpen}
        onClose={() => setSeniorOpen(false)}
        title="Add a parent"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setSeniorOpen(false)}>Cancel</Button><Button loading={addSenior.isPending} onClick={() => { setErr(null); addSenior.mutate(pForm); }}>Add parent</Button></div>}
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="What they like to be called" htmlFor="p-pref"><Input id="p-pref" value={pForm.preferredName} onChange={(e) => setPForm({ ...pForm, preferredName: e.target.value })} placeholder="Lakshmi" /></Field>
            <Field label="Full name" htmlFor="p-full"><Input id="p-full" value={pForm.fullName} onChange={(e) => setPForm({ ...pForm, fullName: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Age" htmlFor="p-age"><Input id="p-age" type="number" value={pForm.age} onChange={(e) => setPForm({ ...pForm, age: Number(e.target.value) })} /></Field>
            <Field label="Language" htmlFor="p-lang"><Select id="p-lang" value={pForm.language} onChange={(e) => setPForm({ ...pForm, language: e.target.value as typeof pForm.language })}><option value="kn">Kannada</option><option value="hi">Hindi</option><option value="en">English</option></Select></Field>
            <Field label="Call time" htmlFor="p-time"><Input id="p-time" type="time" value={pForm.callTime} onChange={(e) => setPForm({ ...pForm, callTime: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Area" htmlFor="p-area"><Input id="p-area" value={pForm.area} onChange={(e) => setPForm({ ...pForm, area: e.target.value })} /></Field>
            <Field label="Phone" htmlFor="p-phone"><Input id="p-phone" value={pForm.phone} onChange={(e) => setPForm({ ...pForm, phone: e.target.value })} placeholder="+91 …" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Emergency contact name" htmlFor="p-en"><Input id="p-en" value={pForm.emergencyName} onChange={(e) => setPForm({ ...pForm, emergencyName: e.target.value })} /></Field>
            <Field label="Emergency contact phone" htmlFor="p-ep"><Input id="p-ep" value={pForm.emergencyPhone} onChange={(e) => setPForm({ ...pForm, emergencyPhone: e.target.value })} /></Field>
          </div>
          {err ? <p role="alert" className="rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
          <p className="type-sm text-ink-2">The first call will explain consent in {pForm.language === "kn" ? "Kannada" : pForm.language === "hi" ? "Hindi" : "English"}. No check-in happens before that.</p>
        </div>
      </Modal>
    </AppShell>
  );
}

function SeniorCard({ senior, isAdmin }: { senior: { id: number; preferredName: string; area: string; language: string; callWindow: { start: string; end: string; time: string } | null; emergencyContacts: { name: string; relation: string; phone: string }[] | null; healthNotes: string | null; callsPausedUntil: string | Date | null; consent: { scopes: Scopes; givenBy: string; evidence: string | null; givenAt: string | Date } | null }; isAdmin: boolean }) {
  const utils = trpc.useUtils();
  const [scopes, setScopes] = useState<Scopes>(senior.consent?.scopes ?? { calls: true, recordings: false, mood: true, medicines: true, healthNotes: true, messages: true });
  const [editing, setEditing] = useState(false);
  const [contacts, setContacts] = useState((senior.emergencyContacts ?? []).map((c) => `${c.name}|${c.relation}|${c.phone}`).join("\n"));
  const [notes, setNotes] = useState(senior.healthNotes ?? "");
  const [time, setTime] = useState(senior.callWindow?.time ?? "09:30");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (senior.consent) setScopes(senior.consent.scopes); }, [senior.consent]);

  const privacy = trpc.family.updatePrivacy.useMutation({ onSuccess: () => utils.family.family.invalidate(), onError: (e) => setErr(e.message) });
  const update = trpc.family.updateSenior.useMutation({ onSuccess: () => { setEditing(false); utils.family.family.invalidate(); utils.family.context.invalidate(); }, onError: (e) => setErr(e.message) });
  const paused = senior.callsPausedUntil && new Date(senior.callsPausedUntil) > new Date();

  const pause = (until: string | null) => {
    update.mutate({
      seniorId: senior.id,
      callWindow: { start: time, end: time, time },
      emergencyContacts: (senior.emergencyContacts ?? []),
      healthNotes: senior.healthNotes ?? "",
      callsPausedUntil: until,
    });
  };

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="type-h3 text-ink">{senior.preferredName}</p>
          <p className="type-sm text-ink-2">{senior.area} · {senior.language === "kn" ? "Kannada" : senior.language === "hi" ? "Hindi" : "English"} · call at {senior.callWindow?.time ?? "09:30"} IST</p>
        </div>
        <StatusPill tone={paused ? "watch" : "good"}>{paused ? `Paused until ${new Date(senior.callsPausedUntil!).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Calls on"}</StatusPill>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {paused ? (
          <Button size="sm" variant="secondary" onClick={() => pause(null)} icon={<PlayCircle className="size-4" aria-hidden />}>Resume calls</Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => { if (window.confirm("Pause calls for two days? Only do this if your parent agrees.")) pause(new Date(Date.now() + 2 * 864e5).toISOString()); }} icon={<PauseCircle className="size-4" aria-hidden />}>Pause 2 days</Button>
        )}
        <Button size="sm" variant="quiet" onClick={() => setEditing((e) => !e)}>{editing ? "Close details" : "Call window and contacts"}</Button>
      </div>
      {editing ? (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          <Field label="Morning call time (IST)" htmlFor={`t-${senior.id}`}><Input id={`t-${senior.id}`} type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <Field label="Emergency contacts" htmlFor={`c-${senior.id}`} hint="One per line: name | relation | phone"><textarea id={`c-${senior.id}`} rows={3} className="w-full rounded-[8px] border border-line bg-surface p-3 text-[15px] text-ink" value={contacts} onChange={(e) => setContacts(e.target.value)} /></Field>
          <Field label="Health notes the coordinator should know" htmlFor={`n-${senior.id}`}><textarea id={`n-${senior.id}`} rows={2} className="w-full rounded-[8px] border border-line bg-surface p-3 text-[15px] text-ink" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <Button size="sm" loading={update.isPending} onClick={() => {
            setErr(null);
            update.mutate({
              seniorId: senior.id,
              callWindow: { start: time, end: time, time },
              emergencyContacts: contacts.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0] && p[2]).map(([name, relation, phone]) => ({ name, relation: relation || "Emergency contact", phone })),
              healthNotes: notes,
              callsPausedUntil: senior.callsPausedUntil ? new Date(senior.callsPausedUntil).toISOString() : null,
            });
          }}>Save details</Button>
        </div>
      ) : null}
      <div className="mt-4 border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="type-label text-ink">What {senior.preferredName.split(" ")[0]} shares</p>
          {isAdmin ? <Button size="sm" variant="quiet" loading={privacy.isPending} onClick={() => { setErr(null); privacy.mutate({ seniorId: senior.id, scopes }); }}>Save choices</Button> : null}
        </div>
        <PrivacyChoices scopes={scopes} onChange={isAdmin ? setScopes : undefined} readOnly={!isAdmin} />
      </div>
      {err ? <p role="alert" className="mt-3 rounded-[8px] bg-urgent-soft px-3 py-2 text-[14px] text-urgent">{err}</p> : null}
    </Card>
  );
}
