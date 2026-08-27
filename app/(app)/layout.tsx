import { requireUser } from "@/lib/auth";
import { getStats, getTags } from "@/lib/data";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const [stats, tags] = await Promise.all([getStats(user.id), getTags(user.id)]);

  return (
    <AppShell user={user} stats={stats} tags={tags}>
      {children}
    </AppShell>
  );
}
