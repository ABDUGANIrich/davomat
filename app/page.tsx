import { redirect } from "next/navigation";
import EmployeeHomeClient from "@/components/EmployeeHomeClient";
import { getAdminSession, getEmployeeSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDateUz, formatTashkentTime, getWorkDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const employeeSession = await getEmployeeSession();
  if (!employeeSession) {
    const adminSession = await getAdminSession();
    if (adminSession) {
      redirect("/admin");
    }
    redirect("/login");
  }

  const workDate = getWorkDate();

  const empRes = await query<{
    full_name: string;
    department: string;
    username: string;
    is_active: boolean;
  }>(
    `SELECT full_name, department, username, is_active
     FROM employees
     WHERE id = $1
     LIMIT 1`,
    [employeeSession.sub],
  );

  if (empRes.rows.length === 0 || !empRes.rows[0].is_active) {
    redirect("/login");
  }

  const emp = empRes.rows[0];

  const logRes = await query<{
    check_in_at: string;
    check_out_at: string | null;
  }>(
    `SELECT check_in_at, check_out_at
     FROM attendance_logs
     WHERE employee_id = $1 AND work_date = $2
     LIMIT 1`,
    [employeeSession.sub, workDate],
  );

  const log = logRes.rows[0] || null;

  return (
    <EmployeeHomeClient
      initialWorkDateUz={formatDateUz(workDate)}
      employee={{
        fullName: emp.full_name,
        department: emp.department,
        username: emp.username,
      }}
      initialStatus={log ? "Kelgan" : "Kelmagan"}
      initialCheckInTime={log ? formatTashkentTime(log.check_in_at) : null}
      initialCheckOutTime={
        log?.check_out_at ? formatTashkentTime(log.check_out_at) : null
      }
    />
  );
}
