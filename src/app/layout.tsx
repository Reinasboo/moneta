import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moneta — Onchain financial intelligence",
  description:
    "Understand your onchain financial life with clear, evidence-led portfolio intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
