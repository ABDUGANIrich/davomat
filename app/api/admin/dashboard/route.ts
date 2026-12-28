import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDateUz, formatTashkentTime, getWorkDate } from "@/lib/time";

interface DashboardDbRow {
  employee_id: string;
  full_name: string;
  department: string;
  username: string;
  is_active: boolean;
  check_in_at: string | null;
  check_out_at: string | null;
  distance_meters: number | null;
}

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const workDate = getWorkDate();

    const result = await query<DashboardDbRow>(
      `SELECT
         e.id AS employee_id,
         e.full_name,
         e.department,
         e.username,
         e.is_active,
         a.check_in_at,
         a.check_out_at,
         a.distance_meters
       FROM employees e
       LEFT JOIN attendance_logs a
         ON a.employee_id = e.id
        AND a.work_date = $1
       WHERE e.is_active = TRUE
       ORDER BY (a.check_in_at IS NULL) ASC, e.full_name ASC`,
      [workDate],
    );

    const employees = result.rows.map((row) => ({
      employee_id: row.employee_id,
      full_name: row.full_name,
      department: row.department,
      username: row.username,
      is_active: row.is_active,
      status: row.check_in_at ? ("Kelgan" as const) : ("Kelmagan" as const),
      check_in_at: row.check_in_at,
      check_out_at: row.check_out_at,
      check_in_time: formatTashkentTime(row.check_in_at),
      check_out_time: formatTashkentTime(row.check_out_at),
      distance_meters: row.distance_meters,
    }));

    const total = employees.length;
    const present = employees.filter((e) => e.status === "Kelgan").length;
    const absent = total - present;

    return NextResponse.json({
      workDate,
      workDateUz: formatDateUz(workDate),
      summary: {
        total,
        present,
        absent,
      },
      employees,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json(
      { error: "Ma'lumotlarni yuklashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
