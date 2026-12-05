import { createElement } from "react";
import { toast } from "sonner";
import { FinishedToast } from "./FinishedToast";
import {
  installAudioUnlock,
  playNotificationSound,
} from "@/features/admin/notifications/sound";
import {
  readPrefs,
  systemNotificationsSupported,
  writePrefs,
} from "./settings";
import { LiveItem, liveItemLabel, liveItemLink } from "./types";

const CLAIM_PREFIX = "smpl:notified:";
const CLAIM_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Only one tab notifies about a job: the first to write the claim wins. Without
 * storage (private mode) every tab notifies, which is still fine.
 */
function claim(item: LiveItem): boolean {
  const key = `${CLAIM_PREFIX}${item.kind}:${item.id}:${item.status}`;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

/**
 * Asks the backend whether this is the first time the user is told about it, on any
 * device. If it can't answer (offline, older backend), say yes: better twice than never.
 */
async function claimEverywhere(item: LiveItem): Promise<boolean> {
  try {
    const res = await fetch("/api/live/notified", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: item.kind, id: item.id, status: item.status }),
    });
    if (!res.ok) return true;
    const json = await res.json().catch(() => null);
    const first = (json?.data ?? json)?.first;
    return first !== false;
  } catch {
    return true;
  }
}

/** Drops old claims so storage doesn't grow forever. */
export function pruneClaims() {
  try {
    const now = Date.now();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (
        key?.startsWith(CLAIM_PREFIX) &&
        now - Number(localStorage.getItem(key)) > CLAIM_TTL_MS
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}

export function prepareSound() {
  installAudioUnlock();
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Toast + sound, and a system notification when the tab is in the background. Once per item. */
export async function notifyFinished(
  item: LiveItem,
  navigate: (href: string) => void,
) {
  // Clipping is tracked by its project, not its internal job row.
  if (item.kind === "job" && item.domain === "clipping-studio") return;
  // Already shown on some device (the backend remembers), or in this browser.
  if (item.notified) return;
  if (!claim(item)) return;
  if (!(await claimEverywhere(item))) return;

  const prefs = readPrefs();
  const what = liveItemLabel(item);
  const href = liveItemLink(item);
  const ok = item.status === "success";
  const title = ok
    ? item.kind === "clipping"
      ? "Your clips are ready"
      : `Your ${what} is ready`
    : item.failedTitle
      ? `${capitalize(what)} failed: ${item.failedTitle}`
      : `${capitalize(what)} failed`;
  const body = ok
    ? (item.title ?? undefined)
    : item.failedMessage || undefined;

  const duration = ok ? 8000 : 12000;
  toast.custom(
    (id) =>
      createElement(FinishedToast, {
        item,
        title,
        body,
        durationMs: duration,
        onView: () => {
          toast.dismiss(id);
          navigate(href);
        },
        onClose: () => toast.dismiss(id),
      }),
    { duration },
  );

  if (prefs.sound) playNotificationSound(ok ? "important" : "ordinary");

  if (
    prefs.system &&
    systemNotificationsSupported() &&
    Notification.permission === "granted" &&
    document.visibilityState === "hidden"
  ) {
    try {
      const n = new Notification(title, {
        body,
        tag: `${item.kind}:${item.id}`,
        icon: "/logo.png",
      });
      n.onclick = () => {
        window.focus();
        navigate(href);
        n.close();
      };
    } catch {
      // some browsers only allow notifications from a service worker
    }
  }
}

/**
 * After the user's first job, offer system notifications once (never on page load).
 */
export function maybeAskForPermission() {
  if (!systemNotificationsSupported() || Notification.permission !== "default")
    return;
  const prefs = readPrefs();
  if (prefs.promptDismissed || !prefs.system) return;
  writePrefs({ promptDismissed: true });
  toast("Get notified when it's done?", {
    description: "We'll let you know even when you're in another tab.",
    duration: 15000,
    action: {
      label: "Turn on",
      onClick: () => {
        void Notification.requestPermission();
      },
    },
  });
}
