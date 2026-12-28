import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { generateSixDigitPin } from "@/lib/credentials";
import { query } from "@/lib/db";
import type { EmployeeRow } from "@/lib/types";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) {
      return NextResponse.json(
        { error: "Xodim identifikatori noto'g'ri." },
        { status: 400 },
      );
    }

    const newPin = generateSixDigitPin();
    const passwordHash = await hashPassword(newPin);

    const res = await query<EmployeeRow>(
      `UPDATE employees
       SET password_hash = $1
       WHERE id = $2
       RETURNING id, full_name, department, username, phone, desk_code, is_active, created_at`,
      [passwordHash, id],
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Xodim topilmadi." }, { status: 404 });
    }

    return NextResponse.json({
      employee: res.rows[0],
      pin: newPin,
    });
  } catch (err) {
    console.error("Reset PIN error:", err);
    return NextResponse.json(
      { error: "PIN-kodni tiklashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
