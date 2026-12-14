import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "LinkPocket — keep the good links", description: "A tidy home for links worth keeping." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
