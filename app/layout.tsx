import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import ChatWidget from "@/components/chat-widget";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://runsomewear-store.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RUNsomeWEAR — Streetwear untuk yang lari",
    template: "%s | RUNsomeWEAR",
  },
  description:
    "RUNsomeWEAR: kaos lari, celana pendek, windbreaker, hoodie, dan aksesori streetwear. Checkout via WhatsApp, Shopee, Tokopedia, atau TikTok Shop.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: "RUNsomeWEAR",
    title: "RUNsomeWEAR — Streetwear untuk yang lari",
    description:
      "Kaos lari, celana pendek, windbreaker, hoodie, dan aksesori streetwear. Checkout via WhatsApp, Shopee, Tokopedia, atau TikTok Shop.",
    images: [`${siteUrl}/brand/lockup-light.png`],
  },
  twitter: {
    card: "summary_large_image",
    title: "RUNsomeWEAR — Streetwear untuk yang lari",
    description:
      "Kaos lari, celana pendek, windbreaker, hoodie, dan aksesori streetwear. Checkout via WhatsApp, Shopee, Tokopedia, atau TikTok Shop.",
    images: [`${siteUrl}/brand/lockup-light.png`],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-bone text-obsidian">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ChatWidget />
      </body>
    </html>
  );
}
