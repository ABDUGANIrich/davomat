import { NextResponse } from "next/server";
import { z } from "zod";
import {
  setAdminSessionCookie,
  setEmployeeSessionCookie,
  signAdminToken,
  signEmployeeToken,
  verifyPassword,
} from "@/lib/auth";
import { normalizePhoneNumber } from "@/lib/credentials";
import { query } from "@/lib/db";

const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Login yoki telefon raqamingizni kiriting."),
  password: z.string().min(1, "Parol yoki PIN-kodni kiriting."),
});

interface AdminDbRow {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
}

interface EmployeeDbRow {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  department: string;
  is_active: boolean;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Foydalanuvchi nomi va parolni kiriting.",
        },
        { status: 400 },
      );
    }

    const username = parsed.data.username.trim().toLowerCase();
    const password = parsed.data.password;

    // 1. Avval administratorlar jadvalidan tekshirish (qat'iy ajratilgan)
    const adminRes = await query<AdminDbRow>(
      `SELECT id, username, password_hash, full_name
       FROM admins
       WHERE LOWER(username) = $1
       LIMIT 1`,
      [username],
    );

    if (adminRes.rows.length > 0) {
      const admin = adminRes.rows[0];
      const valid = await verifyPassword(password, admin.password_hash);
      if (!valid) {
        return NextResponse.json(
          { error: "Foydalanuvchi nomi yoki parol noto'g'ri." },
          { status: 401 },
        );
      }

      const token = await signAdminToken({
        sub: admin.id,
        username: admin.username,
        fullName: admin.full_name,
      });

      const res = NextResponse.json({
        role: "admin",
        redirectTo: "/admin",
        user: {
          id: admin.id,
          username: admin.username,
          fullName: admin.full_name,
        },
      });
      setAdminSessionCookie(res, token);
      return res;
    }

    // 2. Xodimlar jadvalidan tekshirish (login yoki telefon raqam bo'yicha)
    const normalizedPhone = normalizePhoneNumber(parsed.data.username);
    const empRes = await query<EmployeeDbRow>(
      `SELECT id, username, password_hash, full_name, department, is_active
       FROM employees
       WHERE LOWER(username) = $1
          OR ($2::text IS NOT NULL AND phone = $2)
       LIMIT 1`,
      [username, normalizedPhone],
    );

    if (empRes.rows.length > 0) {
      const emp = empRes.rows[0];

      if (!emp.is_active) {
        return NextResponse.json(
          {
            error:
              "Sizning akkauntingiz faol emas. Administratorga murojaat qiling.",
          },
          { status: 403 },
        );
      }

      const valid = await verifyPassword(password, emp.password_hash);
      if (!valid) {
        return NextResponse.json(
          { error: "Foydalanuvchi nomi yoki PIN-kod noto'g'ri." },
          { status: 401 },
        );
      }

      const token = await signEmployeeToken({
        sub: emp.id,
        username: emp.username,
        fullName: emp.full_name,
        department: emp.department,
      });

      const res = NextResponse.json({
        role: "employee",
        redirectTo: "/",
        user: {
          id: emp.id,
          username: emp.username,
          fullName: emp.full_name,
          department: emp.department,
        },
      });
      setEmployeeSessionCookie(res, token);
      return res;
    }

    return NextResponse.json(
      { error: "Foydalanuvchi nomi yoki parol noto'g'ri." },
      { status: 401 },
    );
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring." },
      { status: 500 },
    );
  }
}
