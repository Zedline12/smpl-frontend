import type { Metadata } from "next";
import { Geist, DM_Mono, Archivo_Black } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { Providers } from "@/providers/providers";
import { MediaFixHost } from "@/features/generation/components/MediaFixDialog";
import { GlobalLoginModal } from "@/features/auth/components/GlobalLoginModal";
import { ApiRedirectWatcher } from "@/components/ApiRedirectWatcher";
import { BillingResultWatcher } from "@/features/billing-result/BillingResultWatcher";
import { CookieNotice } from "@/features/legal/CookieNotice";
import { VercelAnalytics } from "@/components/VercelAnalytics";
import { SignedInAsBar } from "@/components/SignedInAsBar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const archivoblack = Archivo_Black({
  variable: "--font-archivo-black",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "SMPL",
  description: "SMPL",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${dmMono.variable} ${archivoblack.variable} antialiased bg-background`}
      >
        <Providers>
          {children}
          <GlobalLoginModal />
          <ApiRedirectWatcher />
          <BillingResultWatcher />
          {/* The popup for a picked file a model can't take (upscale or choose another). */}
          <MediaFixHost />
          {/* Cookie choices (essential only today; non-essential waits for consent). */}
          <CookieNotice />
        </Providers>
        {/* Dark cards like the jobs menu and the bell (the ready/failed toast is its own card). */}
        <Toaster
          theme="dark"
          position="bottom-right"
          style={
            {
              "--normal-bg": "#141518",
              "--normal-border": "rgba(255,255,255,0.1)",
              "--normal-text": "#ffffff",
              "--border-radius": "16px",
            } as React.CSSProperties
          }
          toastOptions={{
            classNames: {
              toast: "!shadow-[0_12px_40px_rgba(0,0,0,0.55)] !text-[13px]",
              description: "!text-white/55 !text-[12px]",
              actionButton: "!bg-primary !text-white !rounded-full !font-semibold",
              cancelButton: "!bg-white/[0.06] !text-white/80 !rounded-full",
            },
          }}
        />
        <VercelAnalytics />
        <SignedInAsBar />
      </body>
    </html>
  );
}
