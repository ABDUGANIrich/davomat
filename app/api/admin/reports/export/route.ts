import ExcelJS from "exceljs";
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

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Davomat";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Davomat hisoboti");

    sheet.columns = [
      { header: "F.I.Sh.", key: "full_name", width: 32 },
      { header: "Bo'lim", key: "department", width: 26 },
      { header: "Sana", key: "work_date_uz", width: 15 },
      { header: "Holat", key: "status", width: 14 },
      { header: "Kirish vaqti", key: "check_in_time", width: 16 },
      { header: "Chiqish vaqti", key: "check_out_time", width: 16 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1565C0" },
    };
    headerRow.alignment = { vertical: "middle", horizontal: "center" };
    headerRow.height = 24;

    for (const row of rows) {
      const added = sheet.addRow({
        full_name: row.full_name,
        department: row.department,
        work_date_uz: row.work_date_uz,
        status: row.status,
        check_in_time: row.check_in_time,
        check_out_time: row.check_out_time,
      });

      const statusCell = added.getCell("status");
      statusCell.alignment = { horizontal: "center" };
      if (row.status === "Kelgan") {
        statusCell.font = { color: { argb: "FF1B5E20" }, bold: true };
      } else {
        statusCell.font = { color: { argb: "FFB71C1C" }, bold: true };
      }

      added.getCell("work_date_uz").alignment = { horizontal: "center" };
      added.getCell("check_in_time").alignment = { horizontal: "center" };
      added.getCell("check_out_time").alignment = { horizontal: "center" };
    }

    sheet.autoFilter = {
      from: "A1",
      to: "F1",
    };

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `davomat-hisobot-${start}_${end}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Export Excel error:", err);
    return NextResponse.json(
      { error: "Excel faylini yaratishda xatolik yuz berdi." },
      { status: 500 },
    );
  }
}
