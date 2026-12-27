import type { Metadata } from "next";
import "./globals.css";
import { StudioTheme } from "@/components/studio/theme";
export const metadata: Metadata = {
  title: "(omo) hajin tech blog",
  description: "오모시로이 블로그 | 이하진의 기술 블로그",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch{}',
          }}
        />
      </head>
      <body>
        <StudioTheme>{children}</StudioTheme>
      </body>
    </html>
  );
}
