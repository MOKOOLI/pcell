import { NextResponse } from "next/server";

export const revalidate = 900;

const RELEVANT_FORMS = new Set(["10-K", "10-Q", "8-K", "20-F", "6-K", "S-1", "S-3", "DEF 14A"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ cik: string }> },
) {
  const { cik: rawCik } = await params;
  const cik = rawCik.replace(/^CIK/i, "").trim();
  if (!/^\d{1,10}$/.test(cik)) {
    return NextResponse.json({ error: "CIK must contain 1–10 digits." }, { status: 400 });
  }

  const userAgent = process.env.SEC_EDGAR_USER_AGENT?.trim();
  if (!userAgent || !/\S+\s+\S+@\S+\.\S+/.test(userAgent)) {
    return NextResponse.json({
      error: "SEC EDGAR access is not configured. Set SEC_EDGAR_USER_AGENT to an application name and monitored contact email.",
      requiredEnvironment: "SEC_EDGAR_USER_AGENT",
      setup: "Configure this variable in the Vercel project environment; do not expose it to the browser.",
    }, { status: 503 });
  }

  const paddedCik = cik.padStart(10, "0");
  try {
    const response = await fetch(`https://data.sec.gov/submissions/CIK${paddedCik}.json`, {
      headers: { Accept: "application/json", "User-Agent": userAgent },
      signal: AbortSignal.timeout(15000),
      next: { revalidate: 900 },
    });
    if (response.status === 404) {
      return NextResponse.json({ error: "No SEC EDGAR filer was found for this CIK." }, { status: 404 });
    }
    if (!response.ok) {
      return NextResponse.json(
        { error: "SEC EDGAR submissions service is temporarily unavailable.", providerStatus: response.status },
        { status: 502 },
      );
    }

    const payload = await response.json();
    const recent = payload.filings?.recent || {};
    const filings = (recent.accessionNumber || [])
      .map((accessionNumber: string, index: number) => ({
        accessionNumber,
        filingDate: recent.filingDate?.[index] || null,
        reportDate: recent.reportDate?.[index] || null,
        form: recent.form?.[index] || null,
        primaryDocument: recent.primaryDocument?.[index] || null,
        primaryDocumentDescription: recent.primaryDocDescription?.[index] || null,
        filingUrl: `https://www.sec.gov/Archives/edgar/data/${Number(paddedCik)}/${accessionNumber.replace(/-/g, "")}/${recent.primaryDocument?.[index] || ""}`,
      }))
      .filter((filing: { form: string | null }) => filing.form && RELEVANT_FORMS.has(filing.form))
      .slice(0, 100);

    return NextResponse.json({
      source: "U.S. SEC EDGAR Submissions API",
      sourceUrl: `https://www.sec.gov/edgar/browse/?CIK=${Number(paddedCik)}`,
      retrievedAt: new Date().toISOString(),
      company: {
        cik: paddedCik,
        name: payload.name || null,
        tickers: payload.tickers || [],
        exchanges: payload.exchanges || [],
        sic: payload.sic || null,
        sicDescription: payload.sicDescription || null,
        fiscalYearEnd: payload.fiscalYearEnd || null,
      },
      filingCount: filings.length,
      filings,
      evidenceNote: "SEC filings are issuer disclosures, not independently verified clinical or regulatory conclusions. SEC EDGAR covers SEC filers and does not represent private-company coverage.",
    }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach SEC EDGAR submissions API." }, { status: 502 });
  }
}
