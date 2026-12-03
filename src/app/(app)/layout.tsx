import { getViewer } from "@/lib/viewer";
import { getShellData } from "@/lib/dashboard/notifications";
import { AppShell } from "@/components/shell/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // getViewer redirige a /login si no hay sesión (igual que antes).
  const viewer = await getViewer();
  const data = viewer.isAdmin
    ? { notifications: [], attention: [], badges: {} }
    : await getShellData(viewer);

  return (
    <AppShell
      user={{
        name: viewer.fullName,
        email: viewer.email,
        role: viewer.isAdmin ? "admin" : viewer.role,
      }}
      data={data}
    >
      {children}
    </AppShell>
  );
}
