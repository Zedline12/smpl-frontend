import {
  CircleHelp,
  Globe,
  Monitor,
  MousePointer2,
  Smartphone,
  Sparkles,
  Tablet,
  type LucideIcon,
} from "lucide-react";
import type { BreakdownKey } from "./types";
import { SIMPLE_ICONS } from "./simple-icons";

/** Brands simple-icons doesn't carry (Microsoft, LinkedIn, Yahoo, Samsung): a plain mark or monogram. */
const CUSTOM: Record<string, { title: string; path?: string; text?: string }> =
  {
    windows: {
      title: "Windows",
      path: "M0 3.45 9.75 2.1v9.45H0zM10.95 1.95 24 0v11.4H10.95zM0 12.6h9.75v9.45L0 20.55zM10.95 12.6H24V24l-13.05-1.8z",
    },
    bing: { title: "Bing", text: "b" },
    edge: { title: "Microsoft Edge", text: "e" },
    linkedin: { title: "LinkedIn", text: "in" },
    yahoo: { title: "Yahoo", text: "Y!" },
    samsung: { title: "Samsung Internet", text: "S" },
  };

type Icon =
  | { kind: "brand"; slug: string }
  | { kind: "custom"; slug: string }
  | { kind: "lucide"; icon: LucideIcon; title: string };

const brand = (slug: string): Icon =>
  SIMPLE_ICONS[slug] ? { kind: "brand", slug } : { kind: "custom", slug };

/** Hostname → brand; first match wins, so the specific ones (gemini, gmail) sit before google. */
const REFERRERS: [RegExp, Icon][] = [
  [/(^|\.)gemini\.google\./, brand("googlegemini")],
  [/(^|\.)mail\.google\.|gmail/, brand("gmail")],
  [/youtube\.|youtu\.be/, brand("youtube")],
  [/(^|\.)google\.|googlequicksearchbox|com\.google\./, brand("google")],
  [/(^|\.)bing\.com/, brand("bing")],
  [
    /chatgpt\.com|openai\.com/,
    { kind: "lucide", icon: Sparkles, title: "ChatGPT" },
  ],
  [/perplexity\./, brand("perplexity")],
  [/(^|\.)claude\.ai/, brand("claude")],
  [/facebook\.|(^|\.)fb\.(com|me)/, brand("facebook")],
  [/instagram\./, brand("instagram")],
  [/threads\.(net|com)/, brand("threads")],
  [/tiktok\./, brand("tiktok")],
  [/(^|\.)t\.co$|twitter\.|(^|\.)x\.com/, brand("x")],
  [/reddit\./, brand("reddit")],
  [/linkedin\.|lnkd\.in/, brand("linkedin")],
  [/pinterest\.|pin\.it/, brand("pinterest")],
  [/duckduckgo\./, brand("duckduckgo")],
  [/yahoo\./, brand("yahoo")],
  [/baidu\./, brand("baidu")],
  [/snapchat\./, brand("snapchat")],
  [/whatsapp\.|wa\.me/, brand("whatsapp")],
  [/telegram\.|(^|\.)t\.me$/, brand("telegram")],
  [/discord\.(com|gg)/, brand("discord")],
  [/github\./, brand("github")],
  [/producthunt\./, brand("producthunt")],
  [/quora\./, brand("quora")],
  [/vimeo\./, brand("vimeo")],
  [/twitch\./, brand("twitch")],
  [/medium\.com/, brand("medium")],
  [/substack\./, brand("substack")],
];

const BROWSERS: [RegExp, Icon][] = [
  [/edge/i, brand("edge")],
  [/samsung/i, brand("samsung")],
  [/opera/i, brand("opera")],
  [/brave/i, brand("brave")],
  [/firefox/i, brand("firefoxbrowser")],
  [/instagram/i, brand("instagram")],
  [/facebook/i, brand("facebook")],
  [/tiktok/i, brand("tiktok")],
  [/chrom/i, brand("googlechrome")],
  [/safari/i, brand("safari")],
];

const SYSTEMS: [RegExp, Icon][] = [
  [/ios|ipados|mac/i, brand("apple")],
  [/windows/i, brand("windows")],
  [/android/i, brand("android")],
  [/ubuntu/i, brand("ubuntu")],
  [/chrome ?os/i, brand("googlechrome")],
  [/linux/i, brand("linux")],
];

const DEVICES: Record<string, LucideIcon> = {
  mobile: Smartphone,
  desktop: Monitor,
  tablet: Tablet,
};

function find(list: [RegExp, Icon][], value: string): Icon | null {
  return list.find(([re]) => re.test(value))?.[1] ?? null;
}

function iconFor(panel: BreakdownKey, key: string): Icon {
  const k = key.trim();
  if (panel === "referrers") {
    if (/^direct$/i.test(k))
      return { kind: "lucide", icon: MousePointer2, title: "Direct" };
    const host = k
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    return find(REFERRERS, host) ?? { kind: "lucide", icon: Globe, title: k };
  }
  if (panel === "browsers")
    return find(BROWSERS, k) ?? { kind: "lucide", icon: Globe, title: k };
  if (panel === "os")
    return find(SYSTEMS, k) ?? { kind: "lucide", icon: CircleHelp, title: k };
  if (panel === "devices")
    return {
      kind: "lucide",
      icon: DEVICES[k.toLowerCase()] ?? CircleHelp,
      title: k,
    };
  return { kind: "lucide", icon: Globe, title: k };
}

/** The brand or kind mark for one breakdown row, in text ink (identity stays with the slice swatch). */
export function RowIcon({
  panel,
  value,
  className = "size-4",
}: {
  panel: BreakdownKey;
  value: string;
  className?: string;
}) {
  const icon = iconFor(panel, value);
  if (icon.kind === "lucide") {
    const I = icon.icon;
    return <I aria-hidden="true" className={className} strokeWidth={1.8} />;
  }
  if (icon.kind === "brand") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={className}
        fill="currentColor"
      >
        <path d={SIMPLE_ICONS[icon.slug].path} />
      </svg>
    );
  }
  const c = CUSTOM[icon.slug];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
    >
      {c.path ? (
        <path d={c.path} />
      ) : (
        <>
          <rect
            x="1"
            y="1"
            width="22"
            height="22"
            rx="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fontSize={c.text!.length > 1 ? 11 : 14}
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            {c.text}
          </text>
        </>
      )}
    </svg>
  );
}
