import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type RegistrySource = {
  source_key: string; name: string; country: string | null; source_kind: string;
  access_mode: string; connection_status: string; last_checked_at: string | null;
  last_success_at: string | null; http_status: number | null; entries_seen: number | null;
  last_error: string | null;
};

async function getRegistrySources(): Promise<{ available: boolean; rows: RegistrySource[] }> {
  if (!process.env.DATABASE_URL) return { available: false, rows: [] };
  try {
    const sql = neon(process.env.DATABASE_URL);
    const exists = await sql`SELECT to_regclass('public.intelligence_sources') IS NOT NULL AS available`;
    if (!(exists[0] as { available: boolean })?.available) return { available: false, rows: [] };
    const rows = await sql`
      SELECT source_key,name,country,source_kind,access_mode,connection_status,
        last_checked_at,last_success_at,http_status,entries_seen,last_error
      FROM intelligence_sources
      WHERE source_key ILIKE '%clinical%'
        OR source_key ILIKE '%trial%'
        OR source_key ILIKE '%registry%'
        OR name ILIKE '%clinical trial%'
        OR name ILIKE '%trial registry%'
        OR name ILIKE '%registry%'
        OR source_kind ILIKE '%trial%'
        OR source_kind ILIKE '%registry%'
      ORDER BY CASE connection_status
        WHEN 'unreachable' THEN 0
        WHEN 'catalogued' THEN 1
        WHEN 'reachable_empty' THEN 2
        WHEN 'reachable' THEN 3
        WHEN 'connected' THEN 4
        ELSE 5 END, name
    `;
    return { available: true, rows: rows as unknown as RegistrySource[] };
  } catch {
    return { available: false, rows: [] };
  }
}

function statusLabel(status: string, fa: boolean) {
  const labels: Record<string, { fa: string; en: string }> = {
    connected: { fa: "متصل", en: "Connected" },
    reachable: { fa: "Endpoint پاسخ‌گو", en: "Endpoint reachable" },
    reachable_empty: { fa: "پاسخ‌گو بدون رکورد", en: "Reachable, no entries" },
    catalogued: { fa: "فقط ثبت‌شده", en: "Catalogued only" },
    unreachable: { fa: "غیرقابل دسترس", en: "Unreachable" },
  };
  return labels[status]?.[fa ? "fa" : "en"] || status || (fa ? "نامشخص" : "Unknown");
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/registries", titleFa: "رجیستری‌های کارآزمایی بالینی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Clinical Trial Registries | PCELL", descriptionFa: "منابع رسمی ثبت کارآزمایی‌های بالینی و پوشش رجیستری‌های بین‌المللی مرتبط با درمان‌های سلولی و ژنی.", descriptionEn: "Explore official clinical-trial registries and international registry coverage relevant to cell and gene therapy." });
}

export default async function RegistryCoverage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const { available, rows } = await getRegistrySources();
  const count = (status: string) => rows.filter((row) => row.connection_status === status).length;
  const date = (value: string | null) => value
    ? new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(value))
    : "—";
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/cgt`}>← {fa ? "مرکز هوشمندی CGT" : "CGT intelligence hub"}</Link>
        <p className="eyebrow">PCELL / INTERNATIONAL TRIAL REGISTRIES</p>
        <h1>{fa ? "پوشش رجیستری‌های بین‌المللی کارآزمایی" : "International Clinical Trial Registry Coverage"}</h1>
        <p className="intel-sub">{fa
          ? "نمای شفاف منابع رجیستری که در فهرست منابع PCELL شناسایی شده‌اند؛ وضعیت ثبت منبع، پاسخ‌گویی endpoint و اتصال واقعی از هم تفکیک می‌شوند."
          : "A transparent view of trial-registry sources found in the PCELL source catalog, separating catalog listing, endpoint reachability and confirmed connection."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/registries`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    {!available ? <div className="intel-empty">{fa ? "رجیستری منابع در پایگاه داده در دسترس نیست؛ هنوز نمی‌توان وضعیت اتصال منابع را گزارش کرد." : "The source registry is unavailable; source connection status cannot currently be reported."}</div> : <>
      <section className="intel-stats">
        <div><span>{fa ? "منابع رجیستری شناسایی‌شده" : "Registry sources identified"}</span><strong>{rows.length}</strong></div>
        <div><span>{fa ? "اتصال تأییدشده" : "Confirmed connected"}</span><strong>{count("connected")}</strong></div>
        <div><span>{fa ? "Endpoint پاسخ‌گو" : "Reachable endpoints"}</span><strong>{count("reachable") + count("reachable_empty")}</strong></div>
        <div><span>{fa ? "فقط ثبت‌شده" : "Catalogued only"}</span><strong>{count("catalogued")}</strong></div>
        <div><span>{fa ? "غیرقابل دسترس" : "Unreachable"}</span><strong>{count("unreachable")}</strong></div>
      </section>
      {rows.length ? <div className="intel-table-wrap" style={{ marginTop: 22 }}>
        <table className="intel-table">
          <thead><tr>
            <th>{fa ? "رجیستری / منبع" : "Registry / source"}</th>
            <th>{fa ? "کشور" : "Country"}</th>
            <th>{fa ? "نوع دسترسی" : "Access mode"}</th>
            <th>{fa ? "وضعیت اتصال" : "Connection status"}</th>
            <th>{fa ? "آخرین بررسی" : "Last checked"}</th>
            <th>{fa ? "آخرین موفقیت" : "Last success"}</th>
          </tr></thead>
          <tbody>{rows.map((row) => <tr key={row.source_key}>
            <td><strong>{row.name}</strong><small style={{ display: "block", opacity: .7 }}>{row.source_key} · {row.source_kind}</small></td>
            <td>{row.country || "—"}</td>
            <td>{row.access_mode || "—"}</td>
            <td><span className="pipeline-status">{statusLabel(row.connection_status, fa)}</span>{row.http_status ? <small style={{ display: "block" }}>HTTP {row.http_status}</small> : null}</td>
            <td>{date(row.last_checked_at)}</td>
            <td>{date(row.last_success_at)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <div className="intel-empty">{fa ? "در رجیستری منابع فعلی، منبعی با الگوی نام یا نوع رجیستری کارآزمایی پیدا نشد." : "No source-catalog entries matching trial-registry naming or type patterns were found."}</div>}
    </>}
    <section className="intel-record" style={{ marginTop: 22 }}>
      <h2>{fa ? "معنای وضعیت‌ها" : "How to interpret these statuses"}</h2>
      <ul>
        <li><strong>{fa ? "متصل:" : "Connected:"}</strong> {fa ? "اتصال منبع در رجیستری تأیید شده است؛ این وضعیت به‌تنهایی کامل بودن داده‌ها را ثابت نمی‌کند." : "The source registry marks the integration as connected; this alone does not prove complete data coverage."}</li>
        <li><strong>{fa ? "Endpoint پاسخ‌گو:" : "Endpoint reachable:"}</strong> {fa ? "نشانی منبع پاسخ داده، اما ورود موفق رکوردها باید جداگانه بررسی شود." : "The endpoint responded, but successful record ingestion must be checked separately."}</li>
        <li><strong>{fa ? "فقط ثبت‌شده:" : "Catalogued only:"}</strong> {fa ? "منبع در فهرست PCELL تعریف شده اما اتصال آن تأیید نشده است." : "The source is listed in PCELL but its connection has not been verified."}</li>
      </ul>
      <p><Link href={`/${lang}/sources`}>{fa ? "مشاهده پایش کامل سلامت منابع" : "Open full source health monitor"} →</Link></p>
    </section>
    <p className="intel-disclaimer">{fa
      ? "این صفحه فقط منابعی را نشان می‌دهد که در رجیستری داخلی PCELL ثبت شده و با الگوهای جست‌وجوی بالا شناسایی شده‌اند؛ فهرست حاضر سرشماری همه رجیستری‌های جهان نیست. اتصال یا پاسخ‌گویی به معنی واردسازی داده و پوشش کامل نیست."
      : "This page shows only source-catalog entries matched by the filters above; it is not a census of every global trial registry. A connected or reachable source does not prove ingestion or complete coverage."}</p>
  </main>;
}
