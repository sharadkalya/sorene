import type { Metadata } from "next";
import { Cormorant_Garamond, Hanken_Grotesk, Jost } from "next/font/google";
import { GoogleTagManager } from "@next/third-parties/google";
import "./globals.css";
import MediaPreconnect from "@/frontend/components/MediaPreconnect";
import ThemeProvider from "@/frontend/components/ThemeProvider";
import StoreProvider from "@/frontend/store/StoreProvider";
import { getTheme } from "@/backend/features/settings/settings.service";
import { getGtmId, getR2PublicOrigin } from "@/common/env";

// Force dynamic rendering to always fetch latest theme
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const cormorant = Cormorant_Garamond({
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-cormorant',
});

const jost = Jost({
  weight: ['300', '400', '500'],
  subsets: ['latin'],
  variable: '--font-jost',
});

const hanken = Hanken_Grotesk({
  weight: ['300', '400', '500'],
  subsets: ['latin'],
  variable: '--font-hanken',
});

export const metadata: Metadata = {
  title: "SORvÈNE - Quiet Luxury Handbags",
  description: "SORvÈNE is a contemporary handbag label with a quiet point of view.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = await getTheme();
  const gtmId = getGtmId();
  const mediaOrigin = getR2PublicOrigin();

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jost.variable} ${hanken.variable}`}
      data-theme={theme}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <MediaPreconnect origin={mediaOrigin} />
        {gtmId && <GoogleTagManager gtmId={gtmId} />}
        <StoreProvider>
          <ThemeProvider initialTheme={theme}>{children}</ThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
