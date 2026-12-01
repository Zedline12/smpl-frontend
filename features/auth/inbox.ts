export interface InboxLinks {
  spam: string;
  inbox: string;
}

/**
 * Where an address's spam folder and inbox open in the browser; null for providers we
 * don't know (a company's own domain can be hosted anywhere).
 */
export function inboxFor(email: string): InboxLinks | null {
  const domain = email.split("@")[1]?.trim().toLowerCase() ?? "";
  if (domain === "gmail.com" || domain === "googlemail.com") {
    // authuser: the right account when several are signed in.
    const base = `https://mail.google.com/mail/?authuser=${encodeURIComponent(email.trim())}`;
    return { spam: `${base}#spam`, inbox: `${base}#inbox` };
  }
  if (/^(outlook|hotmail|live|msn)\./.test(domain))
    return { spam: "https://outlook.live.com/mail/0/junkemail", inbox: "https://outlook.live.com/mail/0/inbox" };
  if (/^(yahoo|ymail|rocketmail)\./.test(domain))
    return { spam: "https://mail.yahoo.com/d/folders/6", inbox: "https://mail.yahoo.com/d/folders/1" };
  // iCloud has no link to a folder.
  if (domain === "icloud.com" || domain === "me.com" || domain === "mac.com")
    return { spam: "https://www.icloud.com/mail/", inbox: "https://www.icloud.com/mail/" };
  if (domain === "proton.me" || domain === "protonmail.com")
    return { spam: "https://mail.proton.me/u/0/spam", inbox: "https://mail.proton.me/u/0/inbox" };
  return null;
}
