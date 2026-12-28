import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __davomatPgPool: Pool | undefined;
}

function getPool(): Pool {
  if (!global.__davomatPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL muhit o'zgaruvchisi sozlanmagan. .env.local faylini tekshiring.",
      );
    }

    const useSsl =
      process.env.DATABASE_SSL === "true" ||
      (process.env.DATABASE_SSL !== "false" &&
        connectionString.includes("supabase"));

    global.__davomatPgPool = new Pool({
      connectionString,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }

  return global.__davomatPgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  const pool = getPool();
  return pool.query<T>(text, params);
}
