import { Inter } from "next/font/google";
import { AdminBodyFont } from "./AdminBodyFont";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const FONT = `${inter.variable} admin-ui`;

/** Every admin page: Inter, with numbers that line up (see `.admin-ui` in globals.css). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={FONT}>
      <AdminBodyFont className={FONT} />
      {children}
    </div>
  );
}
