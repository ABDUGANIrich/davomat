import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

function loadEnvFile(fileName: string) {
  const filePath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function seed() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL .env yoki .env.local faylida topilmadi.");
  }

  const adminUsername = (process.env.ADMIN_USERNAME || "admin")
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  const adminFullName = (
    process.env.ADMIN_FULL_NAME || "Tizim administratori"
  ).trim();

  if (!adminPassword) {
    throw new Error(
      "ADMIN_PASSWORD muhit o'zgaruvchisi kiritilmagan. Xavfsizlik uchun parolni .env.local da belgilang.",
    );
  }

  const officeName = (process.env.OFFICE_NAME || "Asosiy bino").trim();
  const officeLat = Number(process.env.OFFICE_LATITUDE || "41.2995");
  const officeLng = Number(process.env.OFFICE_LONGITUDE || "69.2401");
  const officeRadius = Number(process.env.OFFICE_RADIUS_METERS || "100");

  const useSsl =
    process.env.DATABASE_SSL === "true" ||
    (process.env.DATABASE_SSL !== "false" &&
      connectionString.includes("supabase"));

  const pool = new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });

  try {
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    const adminResult = await pool.query(
      `INSERT INTO admins (username, password_hash, full_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (username) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             full_name = EXCLUDED.full_name
       RETURNING id, username, full_name`,
      [adminUsername, passwordHash, adminFullName],
    );

    console.log(
      `Administrator tayyor: ${adminResult.rows[0].username} (${adminResult.rows[0].full_name})`,
    );

    const officeCheck = await pool.query(
      "SELECT id, name FROM office_locations ORDER BY created_at ASC LIMIT 1",
    );

    if (officeCheck.rowCount === 0) {
      const officeInsert = await pool.query(
        `INSERT INTO office_locations (name, latitude, longitude, radius_meters)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, latitude, longitude, radius_meters`,
        [officeName, officeLat, officeLng, officeRadius],
      );
      console.log(
        `Boshlang'ich ofis joylashuvi yaratildi: ${officeInsert.rows[0].name} (${officeLat}, ${officeLng}, r=${officeRadius}m)`,
      );
    } else {
      console.log(
        `Mavjud ofis joylashuvi saqlandi: ${officeCheck.rows[0].name}`,
      );
    }
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed xatosi:", err);
  process.exit(1);
});
