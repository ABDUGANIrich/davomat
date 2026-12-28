import AdminReportsClient from "@/components/AdminReportsClient";
import { getWorkDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default function AdminReportsPage() {
  const today = getWorkDate();
  return <AdminReportsClient defaultDate={today} />;
}
