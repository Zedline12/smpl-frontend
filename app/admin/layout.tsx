import { AdminBodyFont } from "./AdminBodyFont";

/**
 * Inter comes straight from Google Fonts in the browser (next/font/google fetched it at
 * build time, which broke the build when that fetch failed). `--font-inter` is set in
 * `.admin-ui` (globals.css).
 */
const FONT = "admin-ui";

/** Every admin page: Inter, with numbers that line up (see `.admin-ui` in globals.css). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={FONT}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" />
      <AdminBodyFont className={FONT} />
      {children}
    </div>
  );
}
