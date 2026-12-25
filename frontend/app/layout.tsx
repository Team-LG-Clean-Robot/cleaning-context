import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./site.css";
import "./house.css";
import { SHARE, SITE } from "@/lib/site";

const sans = localFont({
  src: "./fonts/lumos-sans.woff2",
  weight: "300 700",
  display: "swap",
  fallback: ["Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "system-ui", "sans-serif"],
});

const TITLE = "Lumos | 생활 맥락 로봇청소기";
const DESCRIPTION = "집 안 센서로 지금 상황을 읽고, 어디부터 청소할지 정하고, 왜 그런지 말해 주는 로봇청소기 시뮬레이터입니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: "%s | Lumos" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { ...SHARE, images: [...SHARE.images], title: TITLE, description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#474360" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={sans.className}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
