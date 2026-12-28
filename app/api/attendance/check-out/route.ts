import { NextResponse } from "next/server";
import { z } from "zod";
import { getEmployeeSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { haversineDistanceMeters } from "@/lib/geo";
import { formatTashkentTime, getWorkDate } from "@/lib/time";

const checkOutSchema = z.object({
  desk_code: z.string().trim().min(1, "QR-kod ma'lumoti bo'sh."),
  lat: z
    .number()
    .finite("GPS koordinatalari noto'g'ri.")
    .min(-90)
    .max(90),
  lng: z
    .number()
    .finite("GPS koordinatalari noto'g'ri.")
    .min(-180)
    .max(180),
});

interface OfficeRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
}

export async function POST(req: Request) {
  try {
    const session = await getEmployeeSession();
    if (!session) {
      return NextResponse.json(
        { error: "Iltimos, avval tizimga kiring." },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = checkOutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "QR-kod yoki GPS joylashuv ma'lumotlari to'liq olinmadi. GPS yoqilganligini tekshiring.",
        },
        { status: 400 },
      );
    }

    const { desk_code, lat, lng } = parsed.data;

    // 1. Stol egaligini tekshirish
    const empRes = await query<{
      id: string;
      desk_code: string;
      is_active: boolean;
    }>(
      `SELECT id, desk_code, is_active
       FROM employees
       WHERE id = $1
       LIMIT 1`,
      [session.sub],
    );

    if (empRes.rows.length === 0 || !empRes.rows[0].is_active) {
      return NextResponse.json(
        { error: "Xodim akkaunti topilmadi yoki faol emas." },
        { status: 403 },
      );
    }

    if (empRes.rows[0].desk_code.toLowerCase() !== desk_code.toLowerCase()) {
      return NextResponse.json(
        { error: "Bu sizning stolingizdagi QR-kod emas." },
        { status: 403 },
      );
    }

    // 2. Geofencing (Haversine formula)
    const officesRes = await query<OfficeRow>(
      `SELECT id, name, latitude, longitude, radius_meters
       FROM office_locations
       ORDER BY created_at ASC`,
    );

    if (officesRes.rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Ofis joylashuvi sozlanmagan. Administratorga murojaat qiling.",
        },
        { status: 500 },
      );
    }

    let matchedOffice: OfficeRow | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const office of officesRes.rows) {
      const dist = haversineDistanceMeters(
        lat,
        lng,
        office.latitude,
        office.longitude,
      );
      if (dist < minDistance) {
        minDistance = dist;
      }
      if (dist <= office.radius_meters) {
        matchedOffice = office;
        minDistance = dist;
        break;
      }
    }

    if (!matchedOffice) {
      return NextResponse.json(
        {
          error: `Siz ofis hududidan tashqaridasiz (masofa: ${minDistance} metr). Iltimos, ish joyingizga yaqinroq kelib qayta urinib ko'ring.`,
        },
        { status: 403 },
      );
    }

    // 3. Kirish/Chiqish holatini tekshirish
    const workDate = getWorkDate();
    const existingRes = await query<{
      id: string;
      check_in_at: string;
      check_out_at: string | null;
    }>(
      `SELECT id, check_in_at, check_out_at
       FROM attendance_logs
       WHERE employee_id = $1 AND work_date = $2
       LIMIT 1`,
      [session.sub, workDate],
    );

    if (existingRes.rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Siz hali bugun kirishni belgilamagansiz. Avval yashil «Kirish» tugmasini bosing.",
        },
        { status: 409 },
      );
    }

    if (existingRes.rows[0].check_out_at) {
      const outTime = formatTashkentTime(existingRes.rows[0].check_out_at);
      return NextResponse.json(
        {
          error: `Siz allaqachon chiqishni belgilagansiz (${outTime}).`,
          checkOutTime: outTime,
        },
        { status: 409 },
      );
    }

    const updateRes = await query<{ check_out_at: string }>(
      `UPDATE attendance_logs
       SET check_out_at = NOW()
       WHERE id = $1
       RETURNING check_out_at`,
      [existingRes.rows[0].id],
    );

    const checkOutTime = formatTashkentTime(updateRes.rows[0].check_out_at);

    return NextResponse.json({
      ok: true,
      message: `Chiqish muvaffaqiyatli belgilandi (${checkOutTime}). Yaxshi dam oling!`,
      workDate,
      checkOutAt: updateRes.rows[0].check_out_at,
      checkOutTime,
      distanceMeters: minDistance,
    });
  } catch (err) {
    console.error("Check-out error:", err);
    return NextResponse.json(
      { error: "Chiqishni belgilashda server xatosi yuz berdi." },
      { status: 500 },
    );
  }
}
