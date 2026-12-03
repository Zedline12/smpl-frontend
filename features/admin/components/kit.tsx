import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { cardClass } from "./data-viz/palette";
import { type as t } from "./type";

/**
 * The admin design kit, taken from Analytics › Profit: 32px page titles, #131318 cards
 * with 16px titles, 22px stats, 11px uppercase labels, 24px between blocks. Admin only.
 */

/** A page: its header, then blocks 24px apart. */
export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-6", className)}>{children}</div>;
}

/** Title, one line saying what the page is for, and the page's actions on the right. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className={t.pageTitle}>{title}</h1>
        {subtitle && <p className={cn("mt-1 max-w-3xl", t.helper)}>{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A card: optional title, subtitle and action, then its content. */
export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  padded = true,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** False for content that runs edge to edge (a table). */
  padded?: boolean;
}) {
  return (
    <section className={cn(cardClass, "min-w-0", padded && "p-5", className)}>
      {(title || action) && (
        <div className={cn("flex items-start justify-between gap-3", !padded && "px-5 pt-5")}>
          <div className="min-w-0">
            {title && <p className={t.cardTitle}>{title}</p>}
            {subtitle && <p className={cn("mt-0.5", t.helper)}>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children && <div className={cn(title || action ? "mt-4" : "")}>{children}</div>}
    </section>
  );
}

/** A secondary stat: uppercase label, 22px value, one footnote. */
export function StatTile({ label, value, foot, className }: { label: ReactNode; value: ReactNode; foot?: ReactNode; className?: string }) {
  return (
    <div className={cn(cardClass, "min-w-0 px-5 py-4", className)}>
      <p className={cn("truncate", t.label)}>{label}</p>
      <p className={cn("mt-2 truncate", t.stat)}>{value}</p>
      {foot && <p className={cn("mt-1", t.foot)}>{foot}</p>}
    </div>
  );
}

/** A row of stat tiles: two per row on phones, four on wide screens. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 xl:grid-cols-4", className)}>{children}</div>;
}

/** Segmented tabs (as on Analytics). */
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#131318] p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          aria-pressed={tab.id === value}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors",
            tab.id === value ? "bg-white/[0.08] text-[#f4f4f6]" : "text-[#c9c9d4] hover:text-[#f4f4f6]",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** Table header cell and body cell classes. */
export const tableCls = {
  th: cn("px-4 py-3 text-left", t.label),
  td: cn("px-4 py-3", t.body),
  row: "border-t border-white/[0.05]",
};
