import { neon } from "@neondatabase/serverless";

const sql = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
};

export type CompanyProfile = {
  company: string;
  total_signals: number;
  trials: number;
  regulatory: number;
  news: number;
  latest_at: string | null;
  latest_title: string | null;
};

export type PipelineStudy = {
  id: number;
  title_en: string;
  summary_en: string | null;
  original_url: string;
  company: string | null;
  trial_phase: string | null;
  published_at: string | null;
};

export async function getCompanyProfiles(): Promise<CompanyProfile[]> {
  try {
    const q = sql();
    const rows = await q`
      SELECT company,
        COUNT(*)::int AS total_signals,
        COUNT(*) FILTER (WHERE source_type='clinical_trial')::int AS trials,
        COUNT(*) FILTER (WHERE tags && ARRAY['regulatory','fda','licensed-product'])::int AS regulatory,
        COUNT(*) FILTER (WHERE source_type IN ('company','news'))::int AS news,
        MAX(published_at) AS latest_at,
        (ARRAY_AGG(title_en ORDER BY published_at DESC NULLS LAST))[1] AS latest_title
      FROM news_items
      WHERE status='published' AND company IS NOT NULL AND btrim(company) <> ''
      GROUP BY company
      ORDER BY COUNT(*) DESC, MAX(published_at) DESC NULLS LAST
      LIMIT 100
    `;
    return rows as CompanyProfile[];
  } catch {
    return [];
  }
}

export async function getCompanySignals(company: string): Promise<PipelineStudy[]> {
  try {
    const q = sql();
    const rows = await q`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at
      FROM news_items
      WHERE status='published' AND lower(company)=lower(${company})
      ORDER BY published_at DESC NULLS LAST
      LIMIT 100
    `;
    return rows as PipelineStudy[];
  } catch {
    return [];
  }
}

export async function getPipelineStudies(): Promise<PipelineStudy[]> {
  try {
    const q = sql();
    const rows = await q`
      SELECT id, title_en, summary_en, original_url, company, trial_phase, published_at
      FROM news_items
      WHERE status='published' AND source_type='clinical_trial'
      ORDER BY published_at DESC NULLS LAST
      LIMIT 100
    `;
    return rows as PipelineStudy[];
  } catch {
    return [];
  }
}

export function companySlug(name: string) {
  return encodeURIComponent(name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
}
