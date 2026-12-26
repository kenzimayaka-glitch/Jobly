import type { adminClient } from "./server-auth";

type Database = ReturnType<typeof adminClient>;

export const publicationHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

// Keep PostgREST URLs bounded even on the legacy 200-profile and 250-profile views.
export async function loadInBatches<T>(
  ids: string[],
  fetchRows: (batch: string[]) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const batches: PromiseLike<{ data: T[] | null; error: unknown }>[] = [];
  for (let i = 0; i < ids.length; i += 50) batches.push(fetchRows(ids.slice(i, i + 50)));
  return (await Promise.all(batches)).flatMap(({ data, error }) => {
    if (error || !data) throw new Error("Lecture des profils impossible.");
    return data;
  });
}

// A candidate can withdraw consent while the server retrieves the related rows.
// Do not return the original snapshot if the last visibility read fails.
export async function stillDiscoverable(db: Database, ids: string[]) {
  const rows = await loadInBatches<{ userId: string }>(ids, batch =>
    db.from("Profile").select("userId").in("userId", batch).eq("publicDiscoverable", true)
  );
  return new Set(rows.map(row => row.userId));
}

export function shareAvailable(row: { revokedAt?: string | null; expiresAt?: string | null } | null) {
  return !!row && row.revokedAt === null &&
    (row.expiresAt === null || (typeof row.expiresAt === "string" && Date.parse(row.expiresAt) > Date.now()));
}
