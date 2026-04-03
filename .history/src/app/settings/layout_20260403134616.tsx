import { AppShellProvider } from "@/components/app-shell";
import { SettingsShell } from "@/components/settings/settings-nav";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShellProvider>
      <SettingsShell>{children}</SettingsShell>
    </AppShellProvider>
  );
}