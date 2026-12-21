import { redirect } from "next/navigation";

import { getValidatedSession } from "@/auth";
import AppShell from "@/components/layout/AppShell/AppShell";
import QueryProvider from "@/components/providers/QueryProvider/QueryProvider";

type AppLayoutProps = {
  children: React.ReactNode;
};

export default async function AppLayout({ children }: AppLayoutProps) {
  const session = await getValidatedSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <QueryProvider key={`${session.user.id}:${session.user.workspaceId}:${session.user.role}`}>
      <AppShell
        user={{
          name: session.user.name ?? "Dashboard User",
          email: session.user.email ?? "",
          role: session.user.role,
        }}
      >
        {children}
      </AppShell>
    </QueryProvider>
  );
}
