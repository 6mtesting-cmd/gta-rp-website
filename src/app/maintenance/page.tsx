import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { getSiteSettings } from "@/lib/settings-store";

export const metadata = {
  title: "Maintenance",
};

export default async function MaintenancePage() {
  const settings = await getSiteSettings();

  return (
    <MaintenanceScreen
      siteName={settings.siteName}
      discordInvite={settings.discordInvite}
    />
  );
}
