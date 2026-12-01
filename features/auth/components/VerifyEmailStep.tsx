"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift, Loader2, MailCheck, RotateCcw } from "lucide-react";
import { CheckInbox } from "./CheckInbox";
import { OtpInput } from "./OtpInput";

/** The gift for verifying this account's email right now, or null. */
async function fetchMyGift(): Promise<{ credits: number } | null> {
  const res = await fetch("/api/gifts/mine");
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { gift?: { credits: number } | null } | null;
  return json?.gift ?? null;
}

async function post(path: "send" | "verify", body?: unknown) {
  const res = await fetch(`/api/auth/verification/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }).catch(() => null);
  const json = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(json?.message ?? "Something went wrong. Try again.");
  return json as { alreadyVerified?: boolean; resendInSeconds?: number; giftCredits?: number };
}

/**
 * The optional email verification, for the signed-in user: offer it (with the gift when
 * one is on), send a code, confirm it. Used after sign-up and in Settings → Account.
 */
export function VerifyEmailStep({
  email,
  onVerified,
  onSkip,
}: {
  email: string;
  onVerified: (giftCredits: number) => void;
  onSkip: () => void;
}) {
  const { data: gift, isPending } = useQuery({
    queryKey: ["my-gift", email],
    queryFn: fetchMyGift,
    staleTime: 0,
    retry: false,
  });
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const tried = useRef<string | null>(null);

  useEffect(() => {
    if (!sent || now >= resendAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sent, now, resendAt]);

  const send = async () => {
    setBusy("send");
    setError(null);
    try {
      const r = await post("send");
      if (r.alreadyVerified) return onVerified(0);
      setCode("");
      tried.current = null;
      setResendAt(Date.now() + (r.resendInSeconds ?? 30) * 1000);
      setNow(Date.now());
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const verify = async (value: string) => {
    if (value.length !== 6 || tried.current === value) return;
    tried.current = value;
    setBusy("verify");
    setError(null);
    try {
      const r = await post("verify", { code: value });
      onVerified(r.giftCredits ?? 0);
    } catch (e) {
      setError((e as Error).message);
      setCode("");
      tried.current = null;
    } finally {
      setBusy(null);
    }
  };

  const credits = gift?.credits.toLocaleString("en-US");
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  return (
    <div className="flex w-full flex-col">
      <span className="from-primary to-secondary mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br text-white">
        {gift && !sent ? <Gift className="size-7" /> : <MailCheck className="size-7" />}
      </span>
      <h2 className="text-center text-[26px] leading-tight font-bold tracking-tight text-white">
        {sent ? "Enter the code" : gift ? `Get +${credits} free credits` : "Verify your email"}
      </h2>
      <p className="mt-2 text-center text-sm break-words text-white/55">
        {sent ? (
          <>
            We sent a 6-digit code to <span className="font-semibold text-white/80">{email}</span>.
            {gift && ` Verify to get your +${credits} credits.`}
          </>
        ) : isPending ? (
          "Optional. You can do it later in Settings."
        ) : gift ? (
          "Verify your email and the gift is added to your account. It's optional."
        ) : (
          "It's optional. You can also do it later in Settings → Account."
        )}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {sent ? (
        <div className="mt-7">
          <div className={busy === "verify" ? "pointer-events-none opacity-50" : undefined}>
            <OtpInput
              value={code}
              onChange={(value) => {
                setCode(value);
                setError(null);
                void verify(value);
              }}
            />
          </div>
          <CheckInbox email={email} />
          <div className="mt-5 flex justify-center">
            {busy === "verify" ? (
              <p className="flex items-center gap-1.5 text-sm text-white/55">
                <Loader2 className="size-3.5 animate-spin" /> Confirming…
              </p>
            ) : resendIn > 0 ? (
              <p className="flex items-center gap-1.5 text-sm font-medium text-white/55">
                <RotateCcw className="size-3.5" />
                Resend code in 0:{String(resendIn).padStart(2, "0")}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                disabled={busy !== null}
                className="flex items-center gap-1.5 text-sm font-medium text-white disabled:opacity-40"
              >
                <RotateCcw className="size-3.5" /> Resend code
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void send()}
          disabled={busy !== null}
          className="bg-primary hover:bg-primary/90 mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-white transition-colors disabled:opacity-50"
        >
          {busy === "send" && <Loader2 className="size-4 animate-spin" />}
          Send code
        </button>
      )}

      <button
        type="button"
        onClick={onSkip}
        disabled={busy === "verify"}
        className="mt-4 h-10 text-sm font-medium text-white/55 transition-colors hover:text-white disabled:opacity-40"
      >
        Not now
      </button>
    </div>
  );
}
