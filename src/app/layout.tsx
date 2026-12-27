import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/schibsted-grotesk";
import { accountsOn } from "@/lib/supabase/settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interior Designer AI",
  description: "Upload a photo of your room, see it redesigned with the same layout, and get a price built from real UK products.",
};

export const viewport: Viewport = { themeColor: "#d9d9d9" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <header className="top">
          <Link href="/">Interior Designer AI</Link>
          <nav>
            {accountsOn && <Link href="/designs">Saved rooms</Link>}
            <Link href="/studio">Design a room</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
