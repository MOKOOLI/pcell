import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Scientist = {
  display_name: string;
  headline: string | null;
  institution: string | null;
  country: string | null;
  bio: string;
  expertise: string[];
  orcid: string | null;
  website_url: string | null;
  scholar_url: string | null;
  linkedin_url: string | null;
  public_slug: string;
};

async function getScientist(slug: string): Promise<Scientist | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT display_name, headline, institution, country, bio, expertise,
        orcid, website_url, scholar_url, linkedin_url, public_slug
      FROM pcell_scientist_profiles
      WHERE visibility='public' AND verification_status='verified'
        AND public_slug=${slug}
      LIMIT 1
    `;
    return (rows[0] as unknown as Scientist) || null;
  } catch (error) {
    console.error("[PCELL] Public scientist profile unavailable", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
}

const loadScientist = cache(async (slug: string) => getScientist(slug));

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const person = await loadScientist(slug);
  if (!person) return { title: "Scientist profile unavailable | PCELL", robots: { index: false, follow: true } };
  const fa = lang === "fa";
  const title = `${person.display_name} | Cell & Gene Therapy Scientist | PCELL`;
  const description = (person.headline || person.bio || title).replace(/\s+/g, " ").slice(0, 280);
  const canonical = `/${lang}/scientists/${encodeURIComponent(person.public_slug)}`;
  return {
    title,
    description: fa ? `پروفایل عمومی تأییدشده ${person.display_name} در شبکه پژوهشگران PCELL.` : description,
    alternates: {
      canonical,
      languages: {
        fa: `/fa/scientists/${encodeURIComponent(person.public_slug)}`,
        en: `/en/scientists/${encodeURIComponent(person.public_slug)}`,
      },
    },
    openGraph: {
      type: "profile",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
    },
  };
}

export default async function ScientistProfilePage({ params }: PageProps) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const person = await loadScientist(slug);
  if (!person) notFound();
  const fa = lang === "fa";
  return (
    <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
      <header className="intel-header">
        <div>
          <Link className="back-link" href={`/${lang}/scientists`}>← {fa ? "بازگشت به شبکه پژوهشگران" : "Back to scientist network"}</Link>
          <p className="eyebrow">PCELL / VERIFIED SCIENTIST PROFILE</p>
          <h1>{person.display_name}</h1>
          {person.headline && <p className="intel-sub">{person.headline}</p>}
        </div>
        <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/scientists/${encodeURIComponent(person.public_slug)}`}>{fa ? "English" : "فارسی"}</Link>
      </header>
      <article className="intel-record">
        <div className="intel-record-meta">
          <span>{fa ? "پروفایل عمومی تأییدشده" : "Verified public profile"}</span>
          {person.country && <span>{person.country}</span>}
        </div>
        {person.institution && <p><strong>{fa ? "وابستگی سازمانی" : "Institution"}:</strong> {person.institution}</p>}
        <h2>{fa ? "زندگی‌نامه علمی" : "Scientific biography"}</h2>
        <p style={{ whiteSpace: "pre-line", lineHeight: 1.9 }}>{person.bio}</p>
        {person.expertise?.length > 0 && <>
          <h2>{fa ? "حوزه‌های تخصصی" : "Areas of expertise"}</h2>
          <div className="pipeline-meta">{person.expertise.map(item => <span key={item}>{item}</span>)}</div>
        </>}
        <h2>{fa ? "شناسه‌ها و پیوندهای حرفه‌ای" : "Research identifiers & professional links"}</h2>
        <div className="event-profile-links">
          {person.orcid && <a href={`https://orcid.org/${person.orcid.replace(/^https?:\/\/orcid\.org\//, "")}`} target="_blank" rel="noopener noreferrer">ORCID ↗</a>}
          {person.website_url && <a href={person.website_url} target="_blank" rel="noopener noreferrer">{fa ? "وب‌سایت" : "Website"} ↗</a>}
          {person.scholar_url && <a href={person.scholar_url} target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>}
          {person.linkedin_url && <a href={person.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}
        </div>
      </article>
      <p className="intel-disclaimer">
        {fa
          ? "این پروفایل فقط پس از تأیید تحریریه و با تنظیم نمایش عمومی منتشر شده است. PCELL وابستگی یا تأیید سازمانی را فراتر از اطلاعات ارائه‌شده تضمین نمی‌کند."
          : "This profile is displayed only after editorial verification and public-visibility approval. PCELL does not independently warrant affiliations beyond the information supplied and reviewed."}
      </p>
    </main>
  );
}
