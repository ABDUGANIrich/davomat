import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import type { OfficeLocationRow } from "@/lib/types";

const officeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ofis nomini kiriting.")
    .max(120, "Ofis nomi juda uzun."),
  latitude: z
    .number()
    .finite("Kenglik (latitude) noto'g'ri.")
    .min(-90, "Kenglik -90 dan 90 gacha bo'lishi kerak.")
    .max(90, "Kenglik -90 dan 90 gacha bo'lishi kerak."),
  longitude: z
    .number()
    .finite("Uzunlik (longitude) noto'g'ri.")
    .min(-180, "Uzunlik -180 dan 180 gacha bo'lishi kerak.")
    .max(180, "Uzunlik -180 dan 180 gacha bo'lishi kerak."),
  radius_meters: z
    .number()
    .int("Radius butun son bo'lishi kerak.")
    .min(10, "Radius kamida 10 metr bo'lishi kerak.")
    .max(5000, "Radius 5000 metrdan oshmasligi kerak."),
});

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const res = await query<OfficeLocationRow>(
      `SELECT id, name, latitude, longitude, radius_meters, created_at
       FROM office_locations
       ORDER BY created_at ASC
       LIMIT 1`,
    );

    return NextResponse.json({ office: res.rows[0] || null });
  } catch (err) {
    console.error("Get office error:", err);
    return NextResponse.json(
      { error: "Ofis sozlamalarini yuklashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = officeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ofis koordinatalarini tekshiring.",
        },
        { status: 400 },
      );
    }

    const { name, latitude, longitude, radius_meters } = parsed.data;

    const existing = await query<{ id: string }>(
      `SELECT id FROM office_locations ORDER BY created_at ASC LIMIT 1`,
    );

    let result: OfficeLocationRow;
    if (existing.rows.length > 0) {
      const updated = await query<OfficeLocationRow>(
        `UPDATE office_locations
         SET name = $1, latitude = $2, longitude = $3, radius_meters = $4
         WHERE id = $5
         RETURNING id, name, latitude, longitude, radius_meters, created_at`,
        [name, latitude, longitude, radius_meters, existing.rows[0].id],
      );
      result = updated.rows[0];
    } else {
      const inserted = await query<OfficeLocationRow>(
        `INSERT INTO office_locations (name, latitude, longitude, radius_meters)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, latitude, longitude, radius_meters, created_at`,
        [name, latitude, longitude, radius_meters],
      );
      result = inserted.rows[0];
    }

    return NextResponse.json({
      ok: true,
      message: "Ofis joylashuvi muvaffaqiyatli saqlandi.",
      office: result,
    });
  } catch (err) {
    console.error("Update office error:", err);
    return NextResponse.json(
      { error: "Ofis sozlamalarini saqlashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
