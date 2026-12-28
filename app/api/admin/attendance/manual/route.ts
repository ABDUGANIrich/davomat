import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatTashkentTime, getWorkDate } from "@/lib/time";

const manualSchema = z.object({
  employee_id: z.string().uuid("Xodim identifikatori noto'g'ri."),
});

export async function POST(req: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = manualSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Xodim ma'lumoti noto'g'ri yuborildi." },
        { status: 400 },
      );
    }

    const { employee_id } = parsed.data;
    const workDate = getWorkDate();

    const empRes = await query<{ id: string; full_name: string }>(
      `SELECT id, full_name FROM employees WHERE id = $1 LIMIT 1`,
      [employee_id],
    );
    if (empRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Xodim topilmadi." },
        { status: 404 },
      );
    }

    const existing = await query<{ check_in_at: string }>(
      `SELECT check_in_at
       FROM attendance_logs
       WHERE employee_id = $1 AND work_date = $2
       LIMIT 1`,
      [employee_id, workDate],
    );

    if (existing.rows.length > 0) {
      const timeStr = formatTashkentTime(existing.rows[0].check_in_at);
      return NextResponse.json(
        {
          error: `${empRes.rows[0].full_name} allaqachon keldi deb belgilangan (${timeStr}).`,
        },
        { status: 409 },
      );
    }

    const officeRes = await query<{
      id: string;
      latitude: number;
      longitude: number;
    }>(
      `SELECT id, latitude, longitude
       FROM office_locations
       ORDER BY created_at ASC
       LIMIT 1`,
    );

    if (officeRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Avval ofis joylashuvini sozlang." },
        { status: 400 },
      );
    }

    const office = officeRes.rows[0];

    const insertRes = await query<{ check_in_at: string }>(
      `INSERT INTO attendance_logs
         (employee_id, office_id, work_date, check_in_at, lat, lng, distance_meters)
       VALUES ($1, $2, $3, NOW(), $4, $5, 0)
       RETURNING check_in_at`,
      [employee_id, office.id, workDate, office.latitude, office.longitude],
    );

    const checkInTime = formatTashkentTime(insertRes.rows[0].check_in_at);

    return NextResponse.json({
      ok: true,
      message: `${empRes.rows[0].full_name} keldi deb belgilandi (${checkInTime}).`,
      checkInAt: insertRes.rows[0].check_in_at,
      checkInTime,
    });
  } catch (err) {
    console.error("Manual attendance error:", err);
    return NextResponse.json(
      { error: "Belgilashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
