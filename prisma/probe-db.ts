import "dotenv/config";
import { Pool } from "pg";

const R2_PRIMARY_URL =
  "postgresql://hesperia2020:hesperia@127.0.0.1:5432/tuna?schema=public";

interface ProbeResult {
  ok: boolean;
  label: string;
  currentUser?: string;
  currentDatabase?: string;
  tableCount?: number;
  pgVersion?: string;
  error?: string;
}

async function probeConnection(
  label: string,
  connectionString: string
): Promise<ProbeResult> {
  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 3000,
  });

  try {
    const metaRes = await pool.query<{
      current_user: string;
      current_database: string;
      pg_version: string;
    }>(
      "SELECT current_user AS current_user, current_database() AS current_database, version() AS pg_version"
    );
    const tablesRes = await pool.query<{ table_count: number }>(
      "SELECT count(*)::int AS table_count FROM information_schema.tables WHERE table_schema = 'public'"
    );

    const row = metaRes.rows[0];
    return {
      ok: true,
      label,
      currentUser: row?.current_user,
      currentDatabase: row?.current_database,
      tableCount: tablesRes.rows[0]?.table_count ?? 0,
      pgVersion: row?.pg_version,
    };
  } catch (err) {
    return {
      ok: false,
      label,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    await pool.end().catch(() => undefined);
  }
}

async function main() {
  const r2Result = await probeConnection("r2_hesperia2020_tuna", R2_PRIMARY_URL);
  if (r2Result.ok) {
    console.log("[TUNA DB Probe] Connected (R2 primary):", {
      user: r2Result.currentUser,
      database: r2Result.currentDatabase,
      publicTables: r2Result.tableCount,
      version: r2Result.pgVersion,
    });
    return;
  }

  console.warn("[TUNA DB Probe] R2 primary (hesperia2020/hesperia -> tuna) failed:", r2Result.error);

  const envUrl = process.env.DATABASE_URL;
  if (envUrl && envUrl !== R2_PRIMARY_URL) {
    const envResult = await probeConnection("env_database_url", envUrl);
    if (envResult.ok) {
      console.log("[TUNA DB Probe] Connected via DATABASE_URL fallback:", {
        user: envResult.currentUser,
        database: envResult.currentDatabase,
        publicTables: envResult.tableCount,
        version: envResult.pgVersion,
      });
      return;
    }
    console.error("[TUNA DB Probe] DATABASE_URL fallback failed:", envResult.error);
  }

  console.error(
    "[TUNA DB Probe] No isolated 'tuna' PostgreSQL connection available. Provision an isolated 'tuna' database or isolated PG instance without altering pre-existing databases."
  );
  process.exit(1);
}

main().catch((err) => {
  console.error("[TUNA DB Probe] Unexpected error:", err);
  process.exit(1);
});
