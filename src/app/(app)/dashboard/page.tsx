import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/viewer";
import { StudentDashboard } from "@/components/dashboard/StudentDashboard";
import { AdvisorDashboard } from "@/components/dashboard/AdvisorDashboard";
import { EmptyState, Page } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Inicio" };

export default async function DashboardPage() {
  const viewer = await getViewer();
  if (viewer.isAdmin) redirect("/admin/payments");
  if (viewer.role === "advisor") return <AdvisorDashboard viewer={viewer} />;
  if (viewer.role === "student") return <StudentDashboard viewer={viewer} />;

  return (
    <Page>
      <EmptyState
        title="No encontramos el tipo de tu cuenta."
        text="Tu perfil no tiene un rol asignado. Escríbenos por WhatsApp desde Ayuda y soporte para revisarlo."
      />
    </Page>
  );
}
