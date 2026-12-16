import { neon } from "@neondatabase/serverless";

/** Public slugs are included only after editorial verification and public-visibility approval. */
export async function getVerifiedPublicScientistSlugs(): Promise<string[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT public_slug
      FROM pcell_scientist_profiles
      WHERE visibility='public'
        AND verification_status='verified'
        AND public_slug IS NOT NULL
        AND btrim(public_slug) <> ''
      ORDER BY public_slug
      LIMIT 500
    `;
    return rows
      .map((row) => String(row.public_slug || "").trim())
      .filter((slug) => /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}$/.test(slug));
  } catch (error) {
    console.error("[PCELL] Verified scientist sitemap lookup unavailable", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}
