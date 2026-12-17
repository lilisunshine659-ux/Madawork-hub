import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "./globals.css";
import { AuthCarrier } from "@/components/AuthCarrier";
import { SITE_NAME, dicts } from "@/lib/dict";
import { getLocale } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = dicts[await getLocale()];
  return {
    title: { default: `${SITE_NAME} · ${t.tagline}`, template: `%s · ${SITE_NAME}` },
    description: t.metaDesc,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f1f4ef",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-screen antialiased">
        <AuthCarrier />
        {children}
      </body>
    </html>
  );
}
