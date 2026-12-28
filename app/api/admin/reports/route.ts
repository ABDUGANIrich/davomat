import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAttendanceReportRows } from "@/lib/reports";
import { getWorkDate, isValidIsoDate } from "@/lib/time";

export async function GET(req: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: "Faqat administratorlar uchun ruxsat etilgan." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(req.url);
    const today = getWorkDate();
    const start = searchParams.get("start") || today;
    const end = searchParams.get("end") || today;

    if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
      return NextResponse.json(
        { error: "Sana formati noto'g'ri." },
        { status: 400 },
      );
    }

    if (start > end) {
      return NextResponse.json(
        {
          error:
            "Boshlanish sanasi tugash sanasidan katta bo'lishi mumkin emas.",
        },
        { status: 400 },
      );
    }

    const rows = await getAttendanceReportRows(start, end);

    return NextResponse.json({
      start,
      end,
      rows,
    });
  } catch (err) {
    console.error("Reports error:", err);
    return NextResponse.json(
      { error: "Hisobotni shakllantirishda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
