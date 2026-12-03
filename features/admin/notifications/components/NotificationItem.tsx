"use client";

import { format, formatDistanceToNow } from "date-fns";
import {
  Activity,
  AlertTriangle,
  Ban,
  Bug,
  Gavel,
  Hourglass,
  Layers,
  Rocket,
  Zap,
  CreditCard,
  Flag,
  LifeBuoy,
  RotateCcw,
  ShieldAlert,
  UserPlus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  LEVEL_STYLES,
  type AdminNotification,
  type NotificationKind,
} from "../api";

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  blocked_ip_attempt: Ban,
  threat_user: ShieldAlert,
  risky_user: AlertTriangle,
  new_subscriber: UserPlus,
  payment_received: CreditCard,
  subscription_canceled: XCircle,
  refund: RotateCcw,
  payment_disputed: AlertTriangle,
  fraud_warning: ShieldAlert,
  dispute_closed: Gavel,
  payment_failed: CreditCard,
  support_ticket: LifeBuoy,
  content_report: Flag,
  server_error: Bug,
  error_spike: Zap,
  stuck_jobs: Hourglass,
  queue_backlog: Layers,
  model_failing: Activity,
  deploy_failed: Rocket,
};

/** Icon colours, the same as each category's dot on the Notifications page. */
const KIND_TONES: Partial<Record<NotificationKind, string>> = {
  new_subscriber: "border-emerald-400/25 bg-emerald-400/10 text-emerald-400",
  payment_received: "border-blue-400/25 bg-blue-400/10 text-blue-400",
  refund: "border-amber-400/25 bg-amber-400/10 text-amber-400",
  subscription_canceled: "border-red-400/25 bg-red-400/10 text-red-400",
  payment_failed: "border-orange-400/25 bg-orange-400/10 text-orange-400",
  payment_disputed: "border-rose-500/25 bg-rose-500/10 text-rose-500",
  dispute_closed: "border-rose-500/25 bg-rose-500/10 text-rose-500",
  fraud_warning: "border-rose-500/25 bg-rose-500/10 text-rose-500",
  blocked_ip_attempt: "border-violet-400/25 bg-violet-400/10 text-violet-400",
  threat_user: "border-violet-400/25 bg-violet-400/10 text-violet-400",
  risky_user: "border-violet-400/25 bg-violet-400/10 text-violet-400",
  support_ticket: "border-sky-400/25 bg-sky-400/10 text-sky-400",
  content_report: "border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-400",
};

export function NotificationItem({
  notification: n,
  onClick,
  compact,
}: {
  notification: AdminNotification;
  onClick: () => void;
  compact?: boolean;
}) {
  const level = LEVEL_STYLES[n.level] ?? LEVEL_STYLES.ordinary;
  const Icon = KIND_ICONS[n.kind] ?? AlertTriangle;
  const unread = !n.readAt;
  const created = new Date(n.createdAt);

  if (!compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03] ${unread ? "bg-[#7c5cff]/[0.05]" : ""}`}
      >
        <span
          className={`flex size-9 flex-shrink-0 items-center justify-center rounded-xl border ${KIND_TONES[n.kind] ?? level.chip}`}
        >
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              className={`truncate text-[14px] ${unread ? "font-semibold text-[#f4f4f6]" : "font-medium text-[#c9c9d4]"}`}
            >
              {n.title}
            </span>
            {unread && (
              <span
                className={`size-1.5 flex-shrink-0 rounded-full ${level.dot}`}
              />
            )}
          </span>
          <span className="mt-0.5 block text-[13px] leading-snug text-[#c9c9d4]">
            {n.body}
          </span>
        </span>
        <span className="flex flex-shrink-0 flex-col items-end gap-1.5">
          <time
            dateTime={n.createdAt}
            title={format(created, "PPpp")}
            className="text-[12px] tabular-nums text-[#9a9aa8]"
          >
            {format(created, "p")}
          </time>
          <span
            className={`rounded-full border px-2 py-px text-[11px] font-semibold ${level.chip}`}
          >
            {level.label}
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
        unread
          ? `${level.ring} bg-white/[0.04] hover:bg-white/[0.07]`
          : "border-transparent hover:bg-white/[0.04]"
      }`}
    >
      <span
        className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border ${KIND_TONES[n.kind] ?? level.chip}`}
      >
        <Icon className="h-4 w-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span
            className={`truncate text-[13px] ${unread ? "font-semibold text-white" : "font-medium text-white/70"}`}
          >
            {n.title}
          </span>
          {unread && (
            <span
              className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${level.dot}`}
            />
          )}
        </span>
        <span
          className={`mt-0.5 block text-[12px] leading-snug text-white/50 ${compact ? "line-clamp-2" : ""}`}
        >
          {n.body}
        </span>
        <span className="mt-1 flex items-center gap-2 text-[11px] text-[#9a9aa8]">
          <span
            className={`rounded-full border px-1.5 py-px text-[11px] font-medium ${level.chip}`}
          >
            {level.label}
          </span>
          <time dateTime={n.createdAt} title={format(created, "PPpp")}>
            {compact
              ? formatDistanceToNow(created, { addSuffix: true })
              : format(created, "p")}
          </time>
        </span>
      </span>
    </button>
  );
}
