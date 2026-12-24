import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "생활 맥락 로봇청소기 시뮬레이터 | 럭키 금성",
  description: "집 안 상황을 보고 어디부터 청소할지 정하고, 그 이유를 말해 주는 시뮬레이터입니다.",
  metadataBase: new URL("https://robot-cleaner.askewly.com"),
  openGraph: {
    title: "생활 맥락 로봇청소기 시뮬레이터",
    description: "집 안 상황을 보고 어디부터 청소할지 정하고, 그 이유를 말해 주는 시뮬레이터입니다.",
    url: "https://robot-cleaner.askewly.com",
    siteName: "럭키 금성",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
    locale: "ko_KR",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&display=swap"
        />
      </head>
      <body className="bg-surface-base text-text-default font-sans antialiased min-h-screen">
        {children}
        <footer className="py-4 text-center text-sm text-text-default">
          <a href="https://askewly.com/">← Askewly</a>
        </footer>
      </body>
    </html>
  );
}
