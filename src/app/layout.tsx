import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { SiteAnnouncementBanner } from "@/components/SiteAnnouncementBanner";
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

function getMetadataBase(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured);
    } catch {
      // fall through
    }
  }

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) {
    return new URL(`https://${vercelProduction}`);
  }

  return new URL("https://leonidastate.vercel.app");
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    metadataBase: getMetadataBase(),
    title: {
      default: settings.siteName,
      template: `%s | ${settings.siteName}`,
    },
    description: `${settings.tagline} Official website for ${settings.siteName}.`,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: siteLogoPath, type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: siteLogoPath, type: "image/png", sizes: "180x180" }],
      shortcut: "/favicon.ico",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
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
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="darkreader-lock" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href={siteLogoPath} type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href={siteLogoPath} />
      </head>
      <body
        className="flex min-h-full flex-col overflow-x-hidden bg-background text-foreground"
        suppressHydrationWarning
      >
        <Header siteName={settings.siteName} discordInvite={settings.discordInvite} />
        <SiteAnnouncementBanner announcement={settings.announcement} />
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
