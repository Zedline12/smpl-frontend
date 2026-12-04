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
        <Toaster />
      </body>
    </html>
  );
}
