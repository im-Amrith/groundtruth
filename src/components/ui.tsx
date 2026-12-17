"use client";

import { Loader2, ShieldAlert, UserRoundCheck } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useState } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
export function Button({
  variant = "secondary",
  busy,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: "bg-ink text-paper hover:bg-ink/85 border-ink",
    secondary: "bg-white text-ink border-line hover:border-ink/40",
    ghost: "bg-transparent border-transparent text-ink/70 hover:text-ink hover:bg-ink/5",
    danger: "bg-white text-red-700 border-red-200 hover:border-red-400",
  };
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        styles[variant],
        className,
      )}
    >
      {busy && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-lg border border-line bg-white p-4", className)}>{children}</div>;
}

const TONES = {
  gray: "bg-ink/5 text-ink/70 border-ink/10",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200",
  red: "bg-red-50 text-red-800 border-red-200",
  amber: "bg-amber-50 text-amber-900 border-amber-200",
  blue: "bg-sky-50 text-sky-800 border-sky-200",
  violet: "bg-violet-50 text-violet-800 border-violet-200",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "gray", children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-medium", TONES[tone])}>
      {children}
    </span>
  );
}

/** Marks a human checkpoint: where the founder, not the agent, decides. */
export function Checkpoint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm">
      <UserRoundCheck className="mt-0.5 size-5 shrink-0 text-accent" />
      <div>
        <div className="font-semibold text-accent">Your call: {title}</div>
        <div className="mt-0.5 text-ink/75">{children}</div>
      </div>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: { message: string; raw?: string } | null; onRetry?: () => void }) {
  const [show, setShow] = useState(false);
  if (!error) return null;
  return (
    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
        <div className="flex-1">
          {error.message}
          <div className="mt-2 flex gap-2">
            {onRetry && (
              <Button variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            )}
            {error.raw && (
              <Button variant="ghost" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"} raw model output
              </Button>
            )}
          </div>
          {show && <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-white p-2 text-xs">{error.raw}</pre>}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      {hint && <span className="ml-2 text-xs text-ink/55">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none placeholder:text-ink/35 focus:border-ink/50";

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink/60">{children}</div>;
}

export function SectionTitle({ step, title, sub, right }: { step?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {step && <div className="text-xs font-semibold uppercase tracking-wider text-accent">{step}</div>}
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {sub && <p className="mt-1 max-w-2xl text-sm text-ink/65">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export const STANCE: Record<string, { label: string; tone: Tone }> = {
  supports: { label: "Supports", tone: "green" },
  contradicts: { label: "Contradicts", tone: "red" },
  mixed: { label: "Mixed", tone: "amber" },
  no_evidence: { label: "No evidence", tone: "gray" },
};

export const VERDICT: Record<string, { label: string; tone: Tone }> = {
  validated: { label: "Validated", tone: "green" },
  invalidated: { label: "Invalidated", tone: "red" },
  unclear: { label: "Unclear", tone: "amber" },
};
