import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { getViewerContextFromCookies } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/settings-store";
import { siteLogoPath } from "@/lib/site-config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: settings.siteName,
      template: `%s | ${settings.siteName}`,
    },
    description: `${settings.tagline} Official website for ${settings.siteName}.`,
    icons: {
      icon: [{ url: siteLogoPath, type: "image/png" }],
      apple: [{ url: siteLogoPath, type: "image/png" }],
      shortcut: siteLogoPath,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Maintenance gate: when enabled, everyone except admins sees the maintenance
  // screen in place of the page content. Admins are anyone who can manage
  // settings (or holds the webmaster/admin bypass).
  const settings = await getSiteSettings();
  let blocked = false;
  if (settings.maintenanceMode) {
    const ctx = await getViewerContextFromCookies();
    const isAdmin =
      !!ctx &&
      (ctx.isAdmin || ctx.isWebmaster || ctx.scopes.includes("settings.manage"));
    blocked = !isAdmin;
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="flex min-h-full flex-col overflow-x-hidden bg-background text-foreground"
        suppressHydrationWarning
      >
        <Header siteName={settings.siteName} discordInvite={settings.discordInvite} />
        <main className="flex-1 bg-background">
          {blocked ? (
            <MaintenanceScreen
              siteName={settings.siteName}
              discordInvite={settings.discordInvite}
            />
          ) : (
            children
          )}
        </main>
        <Footer siteName={settings.siteName} discordInvite={settings.discordInvite} />
      </body>
    </html>
  );
}
