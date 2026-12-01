/** The readable message of a backend error body ({ message }, or field errors). */
export function apiMessage(json: unknown, fallback: string): string {
  const body = json as { message?: unknown; error?: { errors?: { message?: string }[] } } | null;
  const field = Array.isArray(body?.error?.errors) ? body.error.errors[0]?.message : undefined;
  const message = Array.isArray(body?.message) ? body.message[0] : body?.message;
  if (message === "Validation Failed" && field) return field;
  return typeof message === "string" && message ? message : fallback;
}
