import { Mail } from "lucide-react";
import { inboxFor } from "../inbox";

/** After a code is sent: "Check inbox" opens the spam folder, where codes often land. */
export function CheckInbox({ email }: { email: string }) {
  const links = inboxFor(email);
  return (
    <>
      {links && (
        <a
          href={links.spam}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.07] text-[15px] font-semibold text-white transition-colors hover:bg-white/[0.11]"
        >
          <Mail className="size-[18px] text-[#EA4335]" />
          Check inbox
        </a>
      )}
      <p className={`${links ? "mt-2.5" : "mt-6"} text-center text-xs text-white/45`}>
        Can&apos;t see the email? Check your <span className="font-semibold text-white/70">spam</span> folder
        {links && links.inbox !== links.spam && (
          <>
            {" "}
            or{" "}
            <a href={links.inbox} target="_blank" rel="noopener noreferrer" className="underline hover:text-white/70">
              open your inbox
            </a>
          </>
        )}
        .
      </p>
    </>
  );
}
