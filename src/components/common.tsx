import type { ReactNode } from "react";
import { Inbox, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/types";

/** Standard portal page column — consistent vertical rhythm. */
export function PortalPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("portal-stack", className)}>{children}</div>;
}

/** Filter / search / primary-action row for desks. */
export function FilterToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("portal-toolbar", className)}>{children}</div>;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  compact = false,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Denser operational workspaces (staff desks). */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between",
        /* Prefer portal-stack gap; keep light margin when used alone */
        compact ? "mb-3" : "mb-4 sm:mb-5",
        className,
      )}
    >
      <div className="min-w-0">
        <h1
          className={cn(
            "font-display font-semibold tracking-tight text-navy",
            compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl md:text-[1.65rem]",
          )}
        >
          {title}
        </h1>
        {subtitle ? (
          <p
            className={cn(
              "mt-1 max-w-3xl text-muted-foreground",
              compact ? "text-xs sm:text-sm leading-snug" : "text-sm leading-relaxed",
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** Keep page title visible during loading / error so layout does not jump. */
export function PageLoadState({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <PageHeader title={title} {...(subtitle ? { subtitle } : {})} />
      {children}
    </div>
  );
}

/**
 * Soft KPI tints — brand-safe (navy/royal/bright + status softs).
 * Legacy aliases (purple/indigo/cyan/…) map to the same palette so callers stay typed.
 */
export type StatCardTone =
  | "neutral"
  | "slate"
  | "blue"
  | "navy"
  | "royal"
  | "bright"
  | "purple"
  | "amber"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "cyan"
  | "indigo"
  | "red";

const STAT_CARD_TONE: Record<
  StatCardTone,
  { shell: string; icon: string; selected: string; hover: string }
> = {
  neutral: {
    shell: "border-border bg-card",
    icon: "text-royal",
    selected: "border-royal/50 bg-navy/[0.04] ring-1 ring-royal/30",
    hover: "hover:border-navy/25 hover:bg-navy/[0.03]",
  },
  slate: {
    shell: "border-border bg-muted/80",
    icon: "text-navy/70",
    selected: "border-navy/30 bg-muted ring-1 ring-navy/20",
    hover: "hover:border-navy/20 hover:bg-muted",
  },
  navy: {
    shell: "border-navy/15 bg-navy/[0.04]",
    icon: "text-navy",
    selected: "border-navy/40 bg-navy/[0.08] ring-1 ring-navy/25",
    hover: "hover:border-navy/25 hover:bg-navy/[0.06]",
  },
  royal: {
    shell: "border-royal/25 bg-info-soft",
    icon: "text-royal",
    selected: "border-royal/50 bg-info-soft ring-1 ring-royal/30",
    hover: "hover:border-royal/40 hover:bg-info-soft",
  },
  bright: {
    shell: "border-bright/35 bg-bright/10",
    icon: "text-bright",
    selected: "border-bright/55 bg-bright/15 ring-1 ring-bright/35",
    hover: "hover:border-bright/45 hover:bg-bright/15",
  },
  blue: {
    shell: "border-royal/25 bg-info-soft",
    icon: "text-royal",
    selected: "border-royal/50 bg-info-soft ring-1 ring-royal/30",
    hover: "hover:border-royal/40 hover:bg-info-soft",
  },
  /* Alias → navy (assigned / primary count) */
  purple: {
    shell: "border-navy/15 bg-navy/[0.04]",
    icon: "text-navy",
    selected: "border-navy/40 bg-navy/[0.08] ring-1 ring-navy/25",
    hover: "hover:border-navy/25 hover:bg-navy/[0.06]",
  },
  amber: {
    shell: "border-warning/25 bg-warning-soft",
    icon: "text-warning",
    selected: "border-warning/45 bg-warning-soft ring-1 ring-warning/30",
    hover: "hover:border-warning/35 hover:bg-warning-soft",
  },
  orange: {
    shell: "border-warning/30 bg-warning-soft",
    icon: "text-warning",
    selected: "border-warning/50 bg-warning-soft ring-1 ring-warning/35",
    hover: "hover:border-warning/40 hover:bg-warning-soft",
  },
  yellow: {
    shell: "border-warning/20 bg-warning-soft",
    icon: "text-warning",
    selected: "border-warning/40 bg-warning-soft ring-1 ring-warning/25",
    hover: "hover:border-warning/30 hover:bg-warning-soft",
  },
  green: {
    shell: "border-success/25 bg-success-soft",
    icon: "text-success",
    selected: "border-success/45 bg-success-soft ring-1 ring-success/30",
    hover: "hover:border-success/35 hover:bg-success-soft",
  },
  teal: {
    shell: "border-success/20 bg-success-soft",
    icon: "text-success",
    selected: "border-success/40 bg-success-soft ring-1 ring-success/25",
    hover: "hover:border-success/30 hover:bg-success-soft",
  },
  /* Alias → royal / info */
  cyan: {
    shell: "border-royal/25 bg-info-soft",
    icon: "text-royal",
    selected: "border-royal/50 bg-info-soft ring-1 ring-royal/30",
    hover: "hover:border-royal/40 hover:bg-info-soft",
  },
  /* Alias → bright accent */
  indigo: {
    shell: "border-bright/35 bg-bright/10",
    icon: "text-bright",
    selected: "border-bright/55 bg-bright/15 ring-1 ring-bright/35",
    hover: "hover:border-bright/45 hover:bg-bright/15",
  },
  red: {
    shell: "border-danger/25 bg-danger-soft",
    icon: "text-danger",
    selected: "border-danger/45 bg-danger-soft ring-1 ring-danger/30",
    hover: "hover:border-danger/35 hover:bg-danger-soft",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  title,
  onClick,
  selected = false,
  /** White bordered KPI card (default). Use `bare` for denser inline metrics. */
  variant = "card",
  /** Soft tint. Defaults to neutral so shared screens stay unchanged. */
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: string | undefined;
  icon?: ReactNode;
  /** Optional long-form definition (native tooltip). Prefer short `hint` for on-card copy. */
  title?: string | undefined;
  /** When set, card is a filter/control button (keyboard accessible). */
  onClick?: () => void;
  selected?: boolean;
  variant?: "card" | "bare";
  tone?: StatCardTone;
}) {
  const tint = STAT_CARD_TONE[tone] ?? STAT_CARD_TONE.neutral;
  const body = (
    <>
      <div className="flex items-start justify-between gap-2 text-navy/70">
        <span className="text-xs font-semibold leading-snug tracking-wide">{label}</span>
        {icon ? <span className={cn("shrink-0 [&_svg]:size-4", tint.icon)}>{icon}</span> : null}
      </div>
      <div className="mt-1.5 font-display text-xl font-semibold leading-none tabular-nums text-navy sm:text-[1.375rem]">
        {value}
      </div>
      {hint ? <p className="mt-1 text-[0.7rem] leading-snug text-navy/60">{hint}</p> : null}
    </>
  );
  const shellClass = cn(
    "flex h-full min-h-[5rem] flex-col text-left gr-motion",
    variant === "card"
      ? cn("rounded-lg border p-3.5 shadow-soft", tint.shell)
      : "border-b border-border pb-3 pt-1",
    onClick &&
      cn(
        "w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/40",
        tint.hover,
        "hover:shadow-sm",
      ),
    selected && (variant === "card" ? tint.selected : "border-b-royal bg-navy/[0.04]"),
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={shellClass}
        title={title}
        onClick={onClick}
        aria-pressed={selected}
      >
        {body}
      </button>
    );
  }

  return (
    <div className={shellClass} title={title}>
      {body}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  compact = false,
  enter = false,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  compact?: boolean;
  /** Subtle entrance — avoid on large table panels. */
  enter?: boolean;
}) {
  return (
    <section className={cn("panel", enter && "gr-enter", className)}>
      {title ? (
        <header
          className={cn(
            "flex items-center justify-between gap-3 border-b border-border",
            compact ? "px-4 py-2.5" : "px-5 py-3.5",
          )}
        >
          <h2 className="min-w-0 font-sans text-sm font-semibold tracking-normal text-navy">
            {title}
          </h2>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn(compact ? "p-4" : "p-5")}>{children}</div>
    </section>
  );
}

/** Connection state chip for Realtime-backed workspaces (reflects subscription health only). */
export function LiveBadge({
  status,
  lastSync,
}: {
  status: "live" | "reconnecting" | "offline" | "connecting";
  lastSync?: string | null;
}) {
  const label =
    status === "live"
      ? "Live"
      : status === "connecting"
        ? "Connecting"
        : status === "reconnecting"
          ? "Reconnecting"
          : lastSync
            ? `Last updated ${lastSync}`
            : "Offline";
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-semibold uppercase tracking-wide",
        status === "live"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : status === "offline"
            ? "border-slate-200 bg-slate-100 text-slate-600"
            : "border-amber-200 bg-amber-50 text-amber-800",
      )}
      title={
        lastSync
          ? `Data synced ${lastSync}. Badge reflects subscription health, not payload trust.`
          : "Reflects Realtime subscription health"
      }
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "live"
            ? "bg-emerald-600"
            : status === "offline"
              ? "bg-slate-400"
              : "bg-amber-500",
        )}
        aria-hidden
      />
      {label}
      {lastSync && status === "live" ? (
        <span className="font-normal normal-case tracking-normal text-emerald-700/80">
          · {lastSync}
        </span>
      ) : null}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:py-14">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Inbox className="h-5 w-5 text-muted-foreground" aria-hidden />
      </div>
      <p className="mt-3.5 font-semibold text-navy">{title}</p>
      {body ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  body = "Something went wrong loading this data.",
  onRetry,
}: {
  body?: string;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg bg-danger-soft p-4 text-sm text-danger sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span className="min-w-0 break-words">{body}</span>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-danger/30 bg-white px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

/** Shared success / error banner for mutation feedback. */
export function InlineFeedback({
  kind,
  children,
}: {
  kind: "ok" | "err" | "warn";
  children: ReactNode;
}) {
  return (
    <p
      role="status"
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        kind === "ok" && "border-emerald-200 bg-emerald-50 text-emerald-900",
        kind === "err" && "border-destructive/30 bg-destructive/10 text-destructive",
        kind === "warn" && "border-amber-200 bg-amber-50 text-amber-950",
      )}
    >
      {children}
    </p>
  );
}

export function PermissionDenied({
  body = "You do not have permission to view this data.",
}: {
  body?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm text-navy">
      <AlertTriangle className="h-4 w-4 text-warning" /> {body}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-10 rounded-md bg-muted motion-safe:animate-pulse motion-reduce:opacity-70"
        />
      ))}
    </div>
  );
}

/** Horizontal scroll container for tables on small screens — scroll inside, do not clip cells globally.
 * Pass thead/tbody (or rows) as children — do not nest another &lt;table&gt;. */
export function TableWrap({
  children,
  compact = false,
  className,
}: {
  children: ReactNode;
  /** Narrower min-width for simpler tables on phones. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("panel overflow-hidden", className)}>
      <div
        className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]"
        role="region"
        aria-label="Scrollable table"
        tabIndex={0}
      >
        <table
          className={cn(
            "w-full text-left text-sm",
            compact ? "min-w-[480px]" : "min-w-[640px] sm:min-w-[720px]",
            "[&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-border [&_th]:bg-muted/40 [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-[0.6875rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-muted-foreground sm:[&_th]:px-4",
            "[&_td]:border-t [&_td]:border-border/70 [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle sm:[&_td]:px-4 sm:[&_td]:py-3",
            "[&_tbody_tr]:gr-motion-fast [&_tbody_tr:hover]:bg-navy/[0.02]",
            "[&_a]:rounded-sm [&_a]:focus-visible:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-royal/40",
            "[&_button]:focus-visible:outline-none [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-royal/40",
            "[&_select]:focus-visible:outline-none [&_select]:focus-visible:ring-2 [&_select]:focus-visible:ring-royal/40",
          )}
        >
          {children}
        </table>
      </div>
    </div>
  );
}

export function Timeline({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="relative ml-2 border-l border-border">
      {items.map((it, i) => (
        <li key={i} className="mb-5 ml-5 last:mb-0">
          <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-royal" />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {new Date(it.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
          </p>
          <p className="text-sm font-semibold text-navy">{it.title}</p>
          {it.by && <p className="text-xs text-muted-foreground">by {it.by}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-royal",
        className,
      )}
    >
      {ini}
    </span>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="field-control min-w-[8.5rem] focus-visible:border-royal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      <option value="">{label}: All</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

/** Responsive KPI grid with optional entrance stagger. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
