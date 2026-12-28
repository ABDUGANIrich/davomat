import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, hashPassword } from "@/lib/auth";
import {
  generateDeskCode,
  generateSixDigitPin,
  normalizeFullNameToUsername,
  normalizePhoneNumber,
} from "@/lib/credentials";
import { query } from "@/lib/db";
import type { EmployeeRow } from "@/lib/types";

const createEmployeeSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "F.I.Sh. kamida 2 ta belgidan iborat bo'lishi kerak.")
    .max(120, "F.I.Sh. juda uzun."),
  department: z
    .string()
    .trim()
    .min(2, "Bo'lim nomini kiriting.")
    .max(120, "Bo'lim nomi juda uzun."),
  phone: z
    .string()
    .trim()
    .min(9, "Telefon raqamni kiriting (masalan: +998901234567)."),
  password: z
    .string()
    .trim()
    .max(64, "Parol juda uzun.")
    .optional(),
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

    const result = await query<EmployeeRow>(
      `SELECT id, full_name, department, username, phone, desk_code, is_active, created_at
       FROM employees
       ORDER BY is_active DESC, full_name ASC`,
    );

    return NextResponse.json({ employees: result.rows });
  } catch (err) {
    console.error("List employees error:", err);
    return NextResponse.json(
      { error: "Xodimlar ro'yxatini yuklashda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}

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
    const parsed = createEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Kiritilgan ma'lumotlarni tekshiring.",
        },
        { status: 400 },
      );
    }

    const { full_name, department, phone: rawPhone, password: manualPassword } =
      parsed.data;

    const normalizedPhone = normalizePhoneNumber(rawPhone);
    if (!normalizedPhone) {
      return NextResponse.json(
        {
          error:
            "Telefon raqam noto'g'ri. Masalan: +998 90 123 45 67 yoki 901234567.",
        },
        { status: 400 },
      );
    }

    const phoneExists = await query(
      `SELECT 1 FROM employees WHERE phone = $1 LIMIT 1`,
      [normalizedPhone],
    );
    if ((phoneExists.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { error: "Bu telefon raqam boshqa xodimga biriktirilgan." },
        { status: 409 },
      );
    }

    if (manualPassword && manualPassword.length < 4) {
      return NextResponse.json(
        { error: "Qo'lda kiritilgan parol kamida 4 ta belgidan iborat bo'lishi kerak." },
        { status: 400 },
      );
    }

    const baseUsername = normalizeFullNameToUsername(full_name);

    // Noyob username tanlash (bir xil ism bo'lsa raqam qo'shiladi)
    let username = baseUsername;
    let suffix = 1;
    while (true) {
      const existsInEmployees = await query(
        `SELECT 1 FROM employees WHERE LOWER(username) = $1 LIMIT 1`,
        [username],
      );
      const existsInAdmins = await query(
        `SELECT 1 FROM admins WHERE LOWER(username) = $1 LIMIT 1`,
        [username],
      );
      if (existsInEmployees.rowCount === 0 && existsInAdmins.rowCount === 0) {
        break;
      }
      suffix += 1;
      username = `${baseUsername}${suffix}`;
    }

    const pin =
      manualPassword && manualPassword.length > 0
        ? manualPassword
        : generateSixDigitPin();
    const passwordHash = await hashPassword(pin);
    const deskCode = generateDeskCode();

    const insertRes = await query<EmployeeRow>(
      `INSERT INTO employees (full_name, department, username, phone, password_hash, desk_code, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING id, full_name, department, username, phone, desk_code, is_active, created_at`,
      [full_name, department, username, normalizedPhone, passwordHash, deskCode],
    );

    return NextResponse.json(
      {
        employee: insertRes.rows[0],
        // Ochiq PIN faqat yaratilganda bir marta qaytariladi
        pin,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Create employee error:", err);
    return NextResponse.json(
      { error: "Yangi xodim qo'shishda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
