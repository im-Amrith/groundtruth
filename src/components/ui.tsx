"use client";

import { Loader2, ShieldAlert, TriangleAlert, UserRoundCheck } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useState } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "link";
export function Button({
  variant = "secondary",
  busy,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: "h-9 px-4 bg-accent text-white border-accent hover:bg-accent-hover hover:border-accent-hover",
    secondary: "h-9 px-3 bg-ground text-ink border-line-strong hover:bg-sunken",
    ghost: "h-9 px-3 bg-transparent border-transparent text-secondary hover:text-ink hover:bg-sunken",
    danger: "h-9 px-3 bg-ground text-bad border-bad/25 hover:border-bad/50",
    link: "h-auto px-0 border-transparent text-accent underline-offset-4 hover:underline",
  };
  return (
    <button
      {...rest}
      aria-busy={busy || undefined}
      disabled={rest.disabled || busy}
      className={cx(
        "relative inline-flex items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        styles[variant],
        className,
      )}
    >
      {/* Progress shows in place; the label stays in the layout so the button keeps its width. */}
      <span className={cx("inline-flex items-center gap-2", busy && "invisible")}>{children}</span>
      {busy && <Loader2 className="absolute size-4 animate-spin" aria-hidden />}
    </button>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-lg border border-line bg-ground p-5", className)}>{children}</div>;
}

const TONES = {
  gray: "bg-sunken text-secondary",
  green: "bg-good-soft text-good",
  red: "bg-bad-soft text-bad",
  amber: "bg-warn-soft text-warn",
  blue: "bg-accent-soft text-accent",
  violet: "bg-sunken text-secondary",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "gray", children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex items-center gap-1 rounded-sm px-2 text-xs font-medium whitespace-nowrap", TONES[tone])}>
      {children}
    </span>
  );
}

/** A quote with the product's signature: highlighter when verified word-for-word, a dashed warning underline when not. */
export function QuoteText({ text, verified }: { text: string; verified?: boolean }) {
  return verified ? (
    <span className="hl">“{text}”</span>
  ) : (
    <span className="unverified">
      “{text}” <TriangleAlert className="inline size-4 align-[-3px] text-warn" aria-label="not verified" />
    </span>
  );
}

/** Marks a human checkpoint: where the founder, not the agent, decides. */
export function Checkpoint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg bg-accent-soft p-4 text-sm">
      <UserRoundCheck className="mt-1 size-4 shrink-0 text-accent" />
      <div>
        <div className="font-semibold text-ink">Your call: {title}</div>
        <div className="mt-1 max-w-[75ch] text-secondary">{children}</div>
      </div>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: { message: string; raw?: string } | null; onRetry?: () => void }) {
  const [show, setShow] = useState(false);
  if (!error) return null;
  return (
    <div role="alert" className="rounded-lg bg-bad-soft p-4 text-sm text-bad">
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-1 size-4 shrink-0" />
        <div className="flex-1">
          {error.message}
          <div className="mt-2 flex gap-4">
            {onRetry && (
              <Button variant="link" onClick={onRetry}>
                Retry
              </Button>
            )}
            {error.raw && (
              <Button variant="link" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"} raw model output
              </Button>
            )}
          </div>
          {show && <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-md bg-ground p-3 text-xs text-ink">{error.raw}</pre>}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {hint && <span className="ml-2 text-xs text-muted">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-line-strong bg-ground px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent";

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line-strong p-6 text-sm text-secondary">{children}</div>;
}

export function SectionTitle({ title, sub, right }: { step?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-3xl">{title}</h2>
        {sub && <p className="mt-2 max-w-[75ch] text-base text-secondary">{sub}</p>}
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
