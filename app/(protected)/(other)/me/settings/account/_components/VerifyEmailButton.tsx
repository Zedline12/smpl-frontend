"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VerifyEmailStep } from "@/features/auth/components/VerifyEmailStep";

/** Settings → Account: verify an unverified email. */
export function VerifyEmailButton({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const verified = (credits: number) => {
    setOpen(false);
    toast.success(
      credits ? `Email verified. +${credits.toLocaleString("en-US")} credits added.` : "Email verified.",
    );
    void queryClient.invalidateQueries({ queryKey: ["current-user"] });
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-primary hover:bg-primary/90 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors"
      >
        Verify email
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-3xl border border-white/[0.08] bg-[#141416] px-6 pt-12 pb-6 sm:px-8">
          <DialogTitle className="sr-only">Verify your email</DialogTitle>
          <DialogDescription className="sr-only">Confirm your email with a 6-digit code.</DialogDescription>
          {open && <VerifyEmailStep email={email} onSkip={() => setOpen(false)} onVerified={verified} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
