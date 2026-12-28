import { query } from "@/lib/db";
import { formatDateUz, formatTashkentTime, normalizeDbDate } from "@/lib/time";

export interface GeneratedReportRow {
  employee_id: string;
  full_name: string;
  department: string;
  work_date: string;
  work_date_uz: string;
  status: "Kelgan" | "Kelmagan";
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_time: string;
  check_out_time: string;
}

interface RawReportDbRow {
  employee_id: string;
  full_name: string;
  department: string;
  work_date: string | Date;
  check_in_at: string | null;
  check_out_at: string | null;
}

/**
 * Berilgan sanalar oralig'i bo'yicha (YYYY-MM-DD) barcha faol xodimlar
 * (va ushbu oraliqda yozuvi mavjud nofaol xodimlar) uchun to'liq hisobot qatorlarini qaytaradi.
 */
export async function getAttendanceReportRows(
  startDate: string,
  endDate: string,
): Promise<GeneratedReportRow[]> {
  const result = await query<RawReportDbRow>(
    `SELECT
       e.id AS employee_id,
       e.full_name,
       e.department,
       d.day::date AS work_date,
       a.check_in_at,
       a.check_out_at
     FROM generate_series($1::date, $2::date, interval '1 day') AS d(day)
     CROSS JOIN employees e
     LEFT JOIN attendance_logs a
       ON a.employee_id = e.id
      AND a.work_date = d.day::date
     WHERE e.is_active = TRUE OR a.id IS NOT NULL
     ORDER BY d.day::date DESC, e.full_name ASC`,
    [startDate, endDate],
  );

  return result.rows.map((row) => {
    const isoDate = normalizeDbDate(row.work_date);
    return {
      employee_id: row.employee_id,
      full_name: row.full_name,
      department: row.department,
      work_date: isoDate,
      work_date_uz: formatDateUz(isoDate),
      status: row.check_in_at ? "Kelgan" : "Kelmagan",
      check_in_at: row.check_in_at,
      check_out_at: row.check_out_at,
      check_in_time: formatTashkentTime(row.check_in_at),
      check_out_time: formatTashkentTime(row.check_out_at),
    };
  });
}
