"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice, type UpgradeCurrency, type UpgradeSlide } from "./types";

interface Props {
  name: string;
  price: number;
  currency: UpgradeCurrency;
  slides: UpgradeSlide[];
  startAt?: number;
  onClose: () => void;
}

/** Full-screen slideshow of one upgrade: arrows or ←/→ to move, Esc to close. */
export function UpgradeSlideshow({ name, price, currency, slides, startAt = 0, onClose }: Props) {
  const count = slides.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(startAt, 0), Math.max(count - 1, 0)));
  const go = useCallback((dir: -1 | 1) => setIndex((i) => Math.min(Math.max(i + dir, 0), count - 1)), [count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [go, onClose]);

  const slide = slides[index];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} slides`}
      className="admin-ui fixed inset-0 z-[100] flex flex-col bg-[#0b0b0f] bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(139,108,255,0.14),transparent_70%)] text-[#f4f4f6]"
    >
      <header className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-3 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <p className="truncate text-[15px] font-semibold">{name}</p>
          <span className="shrink-0 rounded-full bg-[#8b6cff]/15 px-2.5 py-0.5 text-[13px] font-semibold text-[#c9bcff] tabular-nums">
            {formatPrice(price, currency)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="whitespace-nowrap text-[13px] text-[#9a9aa8] tabular-nums">
            {count ? index + 1 : 0} / {count}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close slides"
            className="rounded-lg p-2 text-white/70 transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-6 sm:px-16">
        {slide ? (
          <SlideView key={index} slide={slide} first={index === 0} price={formatPrice(price, currency)} />
        ) : (
          <p className="text-[15px] text-[#9a9aa8]">This upgrade has no slides yet.</p>
        )}

        <NavButton side="left" disabled={index === 0} onClick={() => go(-1)} />
        <NavButton side="right" disabled={index >= count - 1} onClick={() => go(1)} />
      </div>

      {count > 1 && (
        <nav aria-label="Slides" className="flex justify-center gap-1.5 pb-5">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}: ${s.title}`}
              aria-current={i === index}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === index ? "w-6 bg-[#8b6cff]" : "w-1.5 bg-white/20 hover:bg-white/40",
              )}
            />
          ))}
        </nav>
      )}
    </div>,
    document.body,
  );
}

function NavButton({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "Previous slide" : "Next slide"}
      className={cn(
        "absolute top-1/2 hidden -translate-y-1/2 rounded-full border border-white/10 bg-white/[0.04] p-2.5 text-white/80 transition-colors hover:bg-white/10 disabled:pointer-events-none disabled:opacity-0 sm:block",
        side === "left" ? "left-4" : "right-4",
      )}
    >
      <Icon className="size-5" />
    </button>
  );
}

/** One slide. With a picture: text above, picture below. Without: a centred statement with cards. */
export function SlideView({ slide, first, price }: { slide: UpgradeSlide; first?: boolean; price?: string }) {
  const bullets = (slide.bullets ?? []).filter(Boolean);
  const hasImage = Boolean(slide.imageUrl);

  return (
    <article className="animate-in fade-in slide-in-from-bottom-2 flex max-h-full w-full max-w-6xl flex-col gap-6 overflow-y-auto duration-300">
      <div className={cn("flex flex-col gap-3", !hasImage && "items-center text-center")}>
        <h2
          className={cn(
            "font-[700] tracking-[-0.02em] text-[#f4f4f6]",
            first && !hasImage ? "text-[36px] leading-[1.1] sm:text-[56px]" : "text-[28px] leading-[1.15] sm:text-[40px]",
          )}
        >
          {slide.title}
        </h2>
        {slide.body && (
          <p className={cn("max-w-3xl text-[15px] leading-[1.6] text-[#c9c9d4] sm:text-[17px]", !hasImage && "mx-auto")}>
            {slide.body}
          </p>
        )}
        {first && price && (
          <p className="mt-1 inline-flex w-fit items-center gap-2 rounded-full border border-[#8b6cff]/30 bg-[#8b6cff]/10 px-4 py-1.5 text-[15px] font-semibold text-[#d8cfff] tabular-nums">
            {price}
          </p>
        )}
      </div>

      {bullets.length > 0 &&
        (hasImage ? (
          <ul className="flex flex-wrap gap-2">
            {bullets.map((b, i) => (
              <li
                key={i}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-[#c9c9d4] sm:text-[14px]"
              >
                {b}
              </li>
            ))}
          </ul>
        ) : (
          <ul
            className={cn(
              "mx-auto grid w-full gap-3",
              bullets.length === 1 ? "max-w-xl" : "sm:grid-cols-2",
              bullets.length >= 5 && "lg:grid-cols-3",
            )}
          >
            {bullets.map((b, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-[#131318] px-4 py-3.5 text-left text-[14px] leading-[1.5] text-[#e4e4ea] sm:text-[15px]"
              >
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[#8b6cff]" />
                {b}
              </li>
            ))}
          </ul>
        ))}

      {hasImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={slide.imageUrl}
          alt={slide.title}
          className="max-h-[56vh] w-full rounded-2xl border border-white/[0.08] bg-black object-contain"
        />
      )}
    </article>
  );
}
