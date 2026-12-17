import { neon } from "@neondatabase/serverless";
import { isCgtRelevantProfile } from "@/lib/cgt-relevance.mjs";

/**
 * Only publicly visible, editorially verified, explicitly CGT-relevant profiles
 * are eligible for search-engine discovery.
 */
export async function getVerifiedPublicScientistSlugs(): Promise<string[]> {
  if (!process.env.DATABASE_URL) return [];

  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT public_slug, headline, bio, expertise
      FROM pcell_scientist_profiles
      WHERE visibility = 'public'
        AND verification_status = 'verified'
        AND public_slug IS NOT NULL
        AND btrim(public_slug) <> ''
      ORDER BY public_slug
      LIMIT 1000
    `;

    return rows
      .filter((row) => isCgtRelevantProfile(row))
      .map((row) => String(row.public_slug || "").trim())
      .filter((slug) => /^[\\p{L}\\p{N}][\\p{L}\\p{N}_-]{0,119}$/u.test(slug));
  } catch (error) {
    console.error(
      "[PCELL] Verified CGT scientist sitemap lookup unavailable",
      error instanceof Error ? error.name : "UnknownError",
    );
    return [];
  }
}
