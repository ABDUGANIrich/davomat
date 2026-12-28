import { NextResponse } from "next/server";
import { getEmployeeSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatTashkentTime, getWorkDate } from "@/lib/time";

interface AttendanceRow {
  check_in_at: string;
  check_out_at: string | null;
  distance_meters: number;
}

export async function GET() {
  try {
    const session = await getEmployeeSession();
    if (!session) {
      return NextResponse.json(
        { error: "Iltimos, avval tizimga kiring." },
        { status: 401 },
      );
    }

    const workDate = getWorkDate();

    const empRes = await query<{
      full_name: string;
      department: string;
      is_active: boolean;
    }>(
      `SELECT full_name, department, is_active
       FROM employees
       WHERE id = $1
       LIMIT 1`,
      [session.sub],
    );

    if (empRes.rows.length === 0 || !empRes.rows[0].is_active) {
      return NextResponse.json(
        { error: "Xodim akkaunti faol emas." },
        { status: 403 },
      );
    }

    const logRes = await query<AttendanceRow>(
      `SELECT check_in_at, check_out_at, distance_meters
       FROM attendance_logs
       WHERE employee_id = $1 AND work_date = $2
       LIMIT 1`,
      [session.sub, workDate],
    );

    const log = logRes.rows[0] || null;

    return NextResponse.json({
      workDate,
      employee: {
        id: session.sub,
        username: session.username,
        fullName: empRes.rows[0].full_name,
        department: empRes.rows[0].department,
      },
      status: log ? "Kelgan" : "Kelmagan",
      checkInAt: log ? log.check_in_at : null,
      checkOutAt: log ? log.check_out_at : null,
      checkInTime: log ? formatTashkentTime(log.check_in_at) : null,
      checkOutTime: log?.check_out_at
        ? formatTashkentTime(log.check_out_at)
        : null,
    });
  } catch (err) {
    console.error("Status error:", err);
    return NextResponse.json(
      { error: "Ma'lumotlarni yuklashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
