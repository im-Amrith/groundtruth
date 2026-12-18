"use client";

import { AtSign, Check, ExternalLink, Mail, MapPin, MessageCircle, Phone, Plus, Search, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { api, getProject, uid, updateProject, useBusy, useSettings } from "@/lib/client";
import { checkMessage } from "@/lib/gate";
import { waNumber } from "@/lib/phone";
import type { Channel, Draft, Fit, Project, Prospect } from "@/lib/types";
import { Badge, Button, Card, Checkpoint, Empty, ErrorBox, Field, inputCls, QuoteText, SectionTitle } from "../ui";
import { IcpNotice } from "../IcpNotice";

const REJECT_REASONS = ["Not my target customer", "Too big / chain", "Not reachable", "Already talked to them", "Other"];

function icpText(p: Project) {
  const rejected = p.prospects.filter((x) => x.status === "rejected" && x.rejectReason);
  let s = p.icp?.description ?? "";
  if (rejected.length)
    s += `\nFounder REJECTED these, learn from it: ${rejected
      .slice(-8)
      .map((r) => `${r.name} (${r.rejectReason})`)
      .join("; ")}`;
  return s;
}

export function Reach({ p }: { p: Project }) {
  const { busy, error, run } = useBusy();
  const [tags, setTags] = useState((p.icp?.osmTags ?? []).filter(Boolean).join(", "));
  const [loc, setLoc] = useState(p.icp?.location ?? "");
  const [area, setArea] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "new" | "approved" | "rejected" | "sent">("all");
  const [manual, setManual] = useState(false);
  const [planNote, setPlanNote] = useState<string | null>(null);
  const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean);
  const individuals = p.icp?.customerKind === "individual";
  const set = (fn: (p: Project) => Project) => updateProject(p.id, fn);
  const setProspect = (id: string, patch: Partial<Prospect>) =>
    set((x) => ({ ...x, prospects: x.prospects.map((y) => (y.id === id ? { ...y, ...patch } : y)) }));

  const suggest = () =>
    run("plan", async () => {
      const r = await api<{ data: { osmTags: string[]; location: string; note: string; customerKind: "business" | "individual"; whereToFind: string[] } }>(
        "/api/scout/plan",
        { description: p.icp?.description ?? p.idea, location: loc },
        p.id,
      );
      setTags(r.data.osmTags.join(", "));
      if (r.data.location) setLoc(r.data.location);
      setPlanNote(r.data.note || null);
      set((x) => ({
        ...x,
        icp: {
          description: x.idea,
          location: "",
          ...x.icp,
          osmTags: r.data.osmTags,
          customerKind: r.data.customerKind,
          whereToFind: r.data.whereToFind.length ? r.data.whereToFind : x.icp?.whereToFind,
        },
      }));
      if (!r.data.osmTags.length) throw new Error(`No map category fits this customer: ${r.data.note} Add people manually instead.`);
    });

  const search = () =>
    run("search", async () => {
      const r = await api<{ prospects: Prospect[]; area: string }>("/api/scout/search", {
        osmTags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        location: loc,
      });
      setArea(r.area);
      set((x) => {
        const known = new Set(x.prospects.map((y) => y.id));
        return {
          ...x,
          icp: { description: "", ...x.icp, osmTags: tags.split(",").map((t) => t.trim()).filter(Boolean), location: loc },
          prospects: [...x.prospects, ...r.prospects.filter((y) => !known.has(y.id))],
        };
      });
    });

  const enrichOne = async (pr: Prospect) => {
    const latest = getProject(p.id)!;
    const r = await api<{ fit: Fit; email?: string; emailSource?: string; phone?: string; whatsapp?: string; instagram?: string }>(
      "/api/scout/enrich",
      { prospect: pr, icp: icpText(latest), hypotheses: latest.hypotheses },
      p.id,
    );
    setProspect(pr.id, {
      fit: r.fit,
      email: pr.email || r.email,
      emailSource: pr.email ? pr.emailSource : r.emailSource,
      phone: pr.phone || r.phone,
      whatsapp: pr.whatsapp || r.whatsapp,
      instagram: pr.instagram || r.instagram,
    });
  };

  const enrichMany = () =>
    run("enrich-all", async () => {
      const todo = getProject(p.id)!.prospects.filter((x) => x.status === "new" && !x.fit && x.website).slice(0, 6);
      for (const pr of todo) {
        try {
          await enrichOne(pr);
        } catch (e) {
          setProspect(pr.id, { fit: { score: 0, reasons: [`Could not research: ${(e as Error).message}`], evidence: [], sourceUrl: pr.website ?? "" } });
        }
      }
    });

  const counts = {
    all: p.prospects.length,
    new: p.prospects.filter((x) => x.status === "new").length,
    approved: p.prospects.filter((x) => x.status === "approved").length,
    rejected: p.prospects.filter((x) => x.status === "rejected").length,
    sent: p.prospects.filter((x) => x.status === "sent").length,
  };
  const shown = p.prospects
    .filter((x) => filter === "all" || x.status === filter)
    .sort((a, b) => (b.fit?.score ?? -1) - (a.fit?.score ?? -1));

  return (
    <div className="space-y-5">
      <SectionTitle
        step="Step 2"
        title="Find people to interview"
        sub="Finds real local businesses on OpenStreetMap, reads their own website, and drafts a short request for a 20-minute learning conversation. Not a sales pitch. Works with email or WhatsApp. Nothing is ever sent by the agent."
      />

      <Card>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Field
            label={individuals ? "Businesses that can introduce you (OpenStreetMap tags)" : "Business type (OpenStreetMap tags)"}
            hint="e.g. amenity=cafe, shop=bakery"
          >
            <input className={inputCls + " font-mono"} value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
          <Field label="Where">
            <input className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Lyon, France" />
          </Field>
          <div className="flex gap-2">
            <Button onClick={suggest} busy={busy === "plan"} title="Let the agent map your ICP to map tags">
              <Sparkles className="size-4" /> Suggest
            </Button>
            <Button variant="primary" onClick={search} busy={busy === "search"} disabled={!tags.trim() || !loc.trim()}>
              <Search className="size-4" /> Find
            </Button>
          </div>
        </div>
        {planNote && <p className="mt-2 text-xs text-muted">Agent: {planNote}</p>}
        {area && <p className="mt-2 text-xs text-muted">Searched around: {area}</p>}
        <div className="mt-3">
          <IcpNotice icp={p.icp} tags={tagList} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={enrichMany} busy={busy === "enrich-all"} disabled={!counts.new}>
            <Sparkles className="size-4" /> Research fit for next 6
          </Button>
          <Button variant="ghost" onClick={() => setManual(!manual)}>
            <Plus className="size-4" /> Add someone manually
          </Button>
        </div>
        {manual && <ManualAdd onAdd={(pr) => { set((x) => ({ ...x, prospects: [pr, ...x.prospects] })); setManual(false); }} />}
        <div className="mt-3">
          <ErrorBox error={error} />
        </div>
      </Card>

      <Checkpoint title="approve who you contact, and every word you send">
        Each lead shows why the agent thinks they fit, with quotes from their own website; highlighted quotes were found word-for-word on the page. Approve or reject with
        a reason. Rejections are fed back into later scoring. Messages pass a rule-based safety check and open in your own Gmail or WhatsApp; the agent cannot
        send.
      </Checkpoint>

      <div className="flex flex-wrap gap-1">
        {(Object.keys(counts) as (keyof typeof counts)[]).map((k) => (
          <Button key={k} variant={filter === k ? "primary" : "ghost"} onClick={() => setFilter(k)} className="capitalize">
            {k} ({counts[k]})
          </Button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Empty>No people here yet. Search the map, or add someone you already know.</Empty>
      ) : (
        <div className="space-y-3">
          {shown.map((pr) => (
            <ProspectCard key={pr.id} p={p} pr={pr} setProspect={setProspect} enrich={enrichOne} />
          ))}
        </div>
      )}
    </div>
  );
}

function ManualAdd({ onAdd }: { onAdd: (p: Prospect) => void }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", website: "", category: "" });
  return (
    <div className="mt-3 grid gap-2 rounded-md border border-line bg-sunken p-3 md:grid-cols-6">
      {(["name", "category", "email", "phone", "website"] as const).map((k) => (
        <input key={k} className={inputCls} placeholder={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      ))}
      <Button
        variant="primary"
        disabled={!f.name}
        onClick={() =>
          onAdd({
            id: uid(),
            name: f.name,
            category: f.category || "manual",
            email: f.email || undefined,
            emailSource: f.email ? "added by you" : undefined,
            phone: f.phone || undefined,
            website: f.website ? (/^https?:/.test(f.website) ? f.website : `https://${f.website}`) : undefined,
            status: "new",
          })
        }
      >
        Add
      </Button>
    </div>
  );
}

function ProspectCard({
  p,
  pr,
  setProspect,
  enrich,
}: {
  p: Project;
  pr: Prospect;
  setProspect: (id: string, patch: Partial<Prospect>) => void;
  enrich: (pr: Prospect) => Promise<void>;
}) {
  const { busy, error, run } = useBusy();
  const [settings] = useSettings();
  const [rejecting, setRejecting] = useState(false);
  const score = pr.fit?.score;
  const tone = score === undefined ? "gray" : score >= 70 ? "green" : score >= 40 ? "amber" : "red";

  const draft = (channel: Channel) =>
    run("draft", async () => {
      const problem = p.hypotheses.filter((h) => h.type === "problem").map((h) => h.text).join("; ") || p.idea;
      const r = await api<{ data: { subject: string; body: string } }>(
        "/api/outreach",
        { idea: p.idea, problem, prospect: pr, language: settings.emailLanguage || undefined, channel },
        p.id,
      );
      setProspect(pr.id, { draft: { ...r.data, channel } });
    });

  return (
    <Card className={pr.status === "rejected" ? "opacity-60" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{pr.name}</h3>
            <Badge>{pr.category}</Badge>
            {score !== undefined && <Badge tone={tone}>Fit {score}</Badge>}
            {pr.status !== "new" && (
              <Badge tone={pr.status === "approved" ? "green" : pr.status === "sent" ? "blue" : "red"}>{pr.status}</Badge>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {pr.address && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" /> {pr.address}
              </span>
            )}
            {pr.website && (
              <a className="inline-flex items-center gap-1 underline" href={pr.website} target="_blank" rel="noreferrer">
                website <ExternalLink className="size-4" />
              </a>
            )}
            {pr.osmUrl && (
              <a className="underline" href={pr.osmUrl} target="_blank" rel="noreferrer">
                map source
              </a>
            )}
            <span className="inline-flex items-center gap-1">
              <Mail className="size-4" /> {pr.email ? `${pr.email} (from ${pr.emailSource})` : "no email found"}
            </span>
            {(pr.whatsapp || pr.phone) && (
              <span className="inline-flex items-center gap-1">
                {pr.whatsapp ? <MessageCircle className="size-4" /> : <Phone className="size-4" />} {pr.whatsapp ?? pr.phone}
              </span>
            )}
            {pr.instagram && (
              <a className="inline-flex items-center gap-1 underline" href={pr.instagram} target="_blank" rel="noreferrer">
                <AtSign className="size-4" /> instagram
              </a>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!pr.fit && pr.website && (
            <Button onClick={() => run("enrich", () => enrich(pr))} busy={busy === "enrich"}>
              <Sparkles className="size-4" /> Research fit
            </Button>
          )}
          {pr.status === "new" && (
            <>
              <Button variant="primary" onClick={() => setProspect(pr.id, { status: "approved" })}>
                <Check className="size-4" /> Approve
              </Button>
              <Button variant="danger" onClick={() => setRejecting(!rejecting)}>
                <X className="size-4" /> Reject
              </Button>
            </>
          )}
          {pr.status !== "new" && (
            <Button variant="ghost" onClick={() => setProspect(pr.id, { status: "new", rejectReason: undefined })}>
              Undo
            </Button>
          )}
        </div>
      </div>

      {rejecting && (
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-sm text-secondary">Why? (teaches the scorer)</span>
          {REJECT_REASONS.map((r) => (
            <Button
              key={r}
              variant="secondary"
              onClick={() => {
                setProspect(pr.id, { status: "rejected", rejectReason: r });
                setRejecting(false);
              }}
            >
              {r}
            </Button>
          ))}
        </div>
      )}

      {pr.fit && (
        <div className="mt-3 rounded-md bg-sunken p-3 text-sm">
          <div className="font-medium text-ink">Why the agent thinks they fit</div>
          <ul className="mt-1 list-disc pl-5">
            {pr.fit.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          {pr.fit.evidence.map((e, i) => (
            <div key={i} className="mt-2" title={e.verified ? "Found word-for-word on their site" : "Not found on the page: treat with suspicion"}>
              <QuoteText text={e.quote} verified={e.verified} />
              <span className="ml-2 text-xs text-muted">{e.verified ? "found on their site" : "not found on the page"}</span>
            </div>
          ))}
          {pr.fit.sourceUrl && (
            <a href={pr.fit.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline-offset-4 hover:underline">
              Source page
            </a>
          )}
        </div>
      )}

      {(pr.status === "approved" || pr.status === "sent") && (
        <div className="mt-3">
          {!pr.draft ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => draft("email")} busy={busy === "draft"}>
                <Mail className="size-4" /> Draft email
              </Button>
              <Button onClick={() => draft("whatsapp")} busy={busy === "draft"}>
                <MessageCircle className="size-4" /> Draft WhatsApp message
              </Button>
            </div>
          ) : (
            <MessageEditor
              pr={pr}
              founderName={settings.founderName}
              countryCode={settings.countryCode}
              onChange={(d) => setProspect(pr.id, { draft: d })}
              onRedraft={(c) => draft(c)}
              redrafting={busy === "draft"}
              onSent={() => setProspect(pr.id, { status: "sent" })}
              onContact={(patch) => setProspect(pr.id, patch)}
            />
          )}
        </div>
      )}
      <div className="mt-2">
        <ErrorBox error={error} />
      </div>
    </Card>
  );
}

function MessageEditor({
  pr,
  founderName,
  countryCode,
  onChange,
  onRedraft,
  redrafting,
  onSent,
  onContact,
}: {
  pr: Prospect;
  founderName: string;
  countryCode: string;
  onChange: (d: Draft) => void;
  onRedraft: (c: Channel) => void;
  redrafting: boolean;
  onSent: () => void;
  onContact: (patch: Partial<Prospect>) => void;
}) {
  const d = pr.draft!;
  const wa = d.channel === "whatsapp";
  const body = founderName ? d.body.replaceAll("{{founder_name}}", founderName) : d.body;
  const to = wa ? waNumber(pr.whatsapp ?? pr.phone, countryCode) : pr.email;
  const issues = checkMessage({ channel: d.channel, to, subject: d.subject, body, founderName });
  const blocked = issues.some((i) => i.level === "block");
  const primary = wa
    ? { href: `https://wa.me/${to}?text=${encodeURIComponent(body)}`, label: "Open in WhatsApp", Icon: MessageCircle }
    : {
        href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(pr.email ?? "")}&su=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body)}`,
        label: "Open in Gmail",
        Icon: Mail,
      };
  const secondary = wa ? null : `mailto:${pr.email ?? ""}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body)}`;
  const other: Channel = wa ? "email" : "whatsapp";

  return (
    <div className="space-y-3 rounded-lg border border-line p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-ink">
        {wa ? <MessageCircle className="size-4" /> : <Mail className="size-4" />} {wa ? "WhatsApp message" : "Email"}
        {to && <span className="font-normal text-muted tabular-nums">to {wa ? `+${to}` : to}</span>}
      </div>
      {!to && (
        <input
          className={inputCls}
          placeholder={wa ? "WhatsApp number with country code, e.g. +91 98450 12345" : "Recipient email (none found automatically)"}
          onBlur={(e) => e.target.value && onContact(wa ? { whatsapp: e.target.value.trim() } : { email: e.target.value.trim(), emailSource: "added by you" })}
        />
      )}
      {!wa && <input className={inputCls + " font-medium"} value={d.subject} onChange={(e) => onChange({ ...d, subject: e.target.value })} />}
      <textarea className={inputCls + (wa ? " min-h-32" : " min-h-44")} value={d.body} onChange={(e) => onChange({ ...d, body: e.target.value })} />
      <div className="space-y-1">
        <div className="text-sm font-medium text-ink">Pre-send check <span className="font-normal text-muted">(rules, no AI)</span></div>
        {issues.length === 0 ? (
          <Badge tone="green">All checks passed</Badge>
        ) : (
          issues.map((i, k) => (
            <div key={k} className={i.level === "block" ? "text-sm text-bad" : "text-sm text-warn"}>
              <span className="font-medium">{i.level === "block" ? "Blocked: " : "Check: "}</span>
              {i.message}
              {i.message.includes("{{founder_name}}") && " (set your name in Settings)"}
            </div>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href={blocked ? undefined : primary.href}
          target="_blank"
          rel="noreferrer"
          aria-disabled={blocked}
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium ${blocked ? "pointer-events-none border-line text-muted" : "border-accent bg-accent text-white hover:bg-accent-hover"} h-9 transition-colors`}
        >
          <primary.Icon className="size-4" /> {primary.label}
        </a>
        {secondary && (
          <a href={blocked ? undefined : secondary} aria-disabled={blocked} className={`inline-flex h-9 items-center px-2 text-sm ${blocked ? "pointer-events-none text-muted" : "text-accent underline-offset-4 hover:underline"}`}>
            Other mail app
          </a>
        )}
        <Button variant="ghost" onClick={() => onRedraft(d.channel ?? "email")} busy={redrafting}>
          Redraft
        </Button>
        <Button variant="ghost" onClick={() => onRedraft(other)} busy={redrafting}>
          Switch to {other === "whatsapp" ? "WhatsApp" : "email"}
        </Button>
        {pr.status !== "sent" && (
          <Button variant="ghost" onClick={onSent} disabled={blocked}>
            I sent it
          </Button>
        )}
      </div>
    </div>
  );
}
