/**
 * Failure popups are shown once: the job's readAt (on the backend) says the user saw it,
 * so it doesn't pop up again on any page, tab or device.
 */
export function markFailureSeen(id: string) {
  void fetch(`/api/media/me/queues/${encodeURIComponent(id)}/seen`, { method: "POST" }).catch(() => {
    // Not saved: it shows again on the next visit, which is harmless.
  });
}

/** A failed job whose popup the user hasn't seen yet. */
export function isUnseenFailure(q: { status?: string; readAt?: string | Date | null }): boolean {
  return q.status === "failure" && !q.readAt;
}
