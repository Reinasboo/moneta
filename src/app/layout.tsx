import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { MonetaAuthProvider } from "@/lib/auth/moneta-auth";

const manrope = localFont({ src: "../../public/fonts/manrope-variable.ttf", variable: "--font-manrope", display: "swap", weight: "200 800" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://127.0.0.1:3000"),
  applicationName: "Moneta",
  manifest: "/manifest.webmanifest",
  title: "Moneta — Your wallets, in one place",
  description:
    "Track your wallets, understand your transactions, and follow the market. For you and your business.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>
        <MonetaAuthProvider>{children}</MonetaAuthProvider>
      </body>
    </html>
  );
}
