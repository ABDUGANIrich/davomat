import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import AdminShell from "@/components/AdminShell";
import { getAdminSession, getEmployeeSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const adminSession = await getAdminSession();
  if (!adminSession) {
    const employeeSession = await getEmployeeSession();
    if (employeeSession) {
      redirect("/");
    }
    redirect("/login");
  }

  return (
    <AdminShell adminName={adminSession.fullName}>{children}</AdminShell>
  );
}
