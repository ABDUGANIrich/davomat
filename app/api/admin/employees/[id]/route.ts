import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import type { EmployeeRow } from "@/lib/types";

const patchEmployeeSchema = z.object({
  is_active: z.boolean().optional(),
  full_name: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(120).optional(),
});

export async function PATCH(
  req: Request,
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

    const body = await req.json().catch(() => null);
    const parsed = patchEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Kiritilgan ma'lumotlar noto'g'ri." },
        { status: 400 },
      );
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (typeof parsed.data.is_active === "boolean") {
      values.push(parsed.data.is_active);
      updates.push(`is_active = $${values.length}`);
    }
    if (typeof parsed.data.full_name === "string") {
      values.push(parsed.data.full_name);
      updates.push(`full_name = $${values.length}`);
    }
    if (typeof parsed.data.department === "string") {
      values.push(parsed.data.department);
      updates.push(`department = $${values.length}`);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "Yangilash uchun maydon berilmadi." },
        { status: 400 },
      );
    }

    values.push(id);

    const res = await query<EmployeeRow>(
      `UPDATE employees
       SET ${updates.join(", ")}
       WHERE id = $${values.length}
       RETURNING id, full_name, department, username, desk_code, is_active, created_at`,
      values,
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Xodim topilmadi." }, { status: 404 });
    }

    return NextResponse.json({ employee: res.rows[0] });
  } catch (err) {
    console.error("Patch employee error:", err);
    return NextResponse.json(
      { error: "Xodim ma'lumotlarini yangilashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
