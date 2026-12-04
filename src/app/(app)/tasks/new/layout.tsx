import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Publicar solicitud" };

// Solo los estudiantes publican solicitudes. La RLS (0011) también lo exige.
export default async function NewTaskLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (viewer.role !== "student") redirect("/dashboard");
  return children;
}
