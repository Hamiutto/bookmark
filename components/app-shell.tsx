import type { User } from "@supabase/supabase-js";
import { AppSidebar } from "@/components/app-sidebar";
import { AppTopbar } from "@/components/app-topbar";
import type { StatsData, TagData } from "@/lib/data";

export function AppShell({
  user,
  stats,
  tags,
  children,
}: {
  user: User;
  stats: StatsData;
  tags: TagData[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh bg-background">
      <AppSidebar stats={stats} topics={stats.topics} tags={tags} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar user={user} />
        <main className="flex-1 overflow-x-hidden px-4 py-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
