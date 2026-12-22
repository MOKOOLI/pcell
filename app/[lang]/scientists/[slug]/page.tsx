import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import { getOrcidPublications, OrcidPublication } from "@/lib/orcid-publications";
import { isCgtRelevantProfile, isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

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
type Appearance = { event_id:number; title:string; description:string; modalities:string[]; start_at:string; timezone:string; organizer:string; speaker_role:string|null; talk_title:string|null };

const getScientist = cache(async (slug: string): Promise<Scientist | null> => {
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
    const person = (rows[0] as unknown as Scientist) || null;
    return person && isCgtRelevantProfile(person) ? person : null;
  } catch (error) {
    console.error("[PCELL] Public scientist profile unavailable", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
});

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang, slug } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const person = await getScientist(slug);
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
  const person = await getScientist(slug);
  if (!person) notFound();
  let appearances: Appearance[] = [];
  if (process.env.DATABASE_URL) {
    try {
      const sql = neon(process.env.DATABASE_URL);
      const rows = await sql`
        SELECT e.id AS event_id,e.title,e.description,e.modalities,e.start_at,e.timezone,e.organizer,s.speaker_role,s.talk_title
        FROM pcell_event_speakers s
        JOIN pcell_events e ON e.id=s.event_id
        JOIN pcell_scientist_profiles p ON p.id=s.profile_id
        WHERE p.public_slug=${slug} AND p.visibility='public' AND p.verification_status='verified'
          AND e.status='published'
        ORDER BY e.start_at DESC LIMIT 30
      `;
      appearances = (rows as unknown as Appearance[]).filter(isCgtRelevantEvent);
    } catch (error) {
      console.error("[PCELL] Scientist event appearances unavailable", error instanceof Error ? error.name : "UnknownError");
    }
  }
  const publicationResult = person.orcid ? await getOrcidPublications(person.orcid) : { status: "not_found" as const, works: [] as OrcidPublication[] };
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
      <section className="intel-record" style={{marginTop:20}}>
        <p className="eyebrow">PCELL SCIENTIFIC CONTRIBUTIONS</p>
        <h2>{fa ? "سخنرانی‌ها و مشارکت‌های علمی" : "Scientific talks & event contributions"}</h2>
        {appearances.length ? <div className="trial-intel-grid">{appearances.map(item => (
          <article className="intel-record" key={item.event_id}>
            <div className="intel-record-meta"><span>{fa ? "رویداد منتشرشده" : "Published event"}</span><time>{new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US",{dateStyle:"long",timeZone:item.timezone || "UTC"}).format(new Date(item.start_at))}</time></div>
            <h3><Link href={`/${lang}/events/${item.event_id}`}>{item.title}</Link></h3>
            <p className="feed-source">{item.organizer}</p>
            {item.speaker_role && <p>{fa ? "نقش" : "Role"}: {item.speaker_role}</p>}
            {item.talk_title && <p>{fa ? "عنوان ارائه" : "Talk title"}: {item.talk_title}</p>}
          </article>
        ))}</div> : <p className="intel-empty">{fa ? "هنوز مشارکت یا سخنرانی منتشرشده‌ای در رویدادهای جامعه PCELL برای این پژوهشگر ثبت نشده است." : "No published PCELL community event appearances are currently linked to this researcher."}</p>}
      </section>
      <section className="intel-record" style={{marginTop:20}}>
        <p className="eyebrow">ORCID / OPENALEX PUBLICATIONS</p>
        <h2>{fa ? "مقالات و آثار علمی مرتبط با ORCID" : "Research publications linked by ORCID"}</h2>
        {publicationResult.status === "available" && publicationResult.works.length > 0 ? (
          <div className="trial-intel-grid">
            {publicationResult.works.map((work) => (
              <article className="intel-record" key={work.id}>
                <div className="intel-record-meta"><span>{fa ? "نمایه‌شده در OpenAlex" : "Indexed in OpenAlex"}</span>{work.year && <time>{work.year}</time>}</div>
                <h3><a href={work.url} target="_blank" rel="noopener noreferrer">{work.title} ↗</a></h3>
                {work.journal && <p className="feed-source">{work.journal}</p>}
                <div className="pipeline-meta">{work.doi && <span>DOI: {work.doi}</span>}{work.citedByCount !== null && <span>{fa ? "استنادها" : "Citations"}: {work.citedByCount}</span>}</div>
              </article>
            ))}
          </div>
        ) : publicationResult.status === "unavailable" ? (
          <p className="intel-empty">{fa ? "سرویس نمایه‌سازی مقالات موقتاً در دسترس نیست؛ بعداً دوباره تلاش کنید." : "The publication index is temporarily unavailable. Please try again later."}</p>
        ) : (
          <p className="intel-empty">{fa ? "فعلاً مقاله‌ای با تطبیق دقیق شناسه ORCID در نمایه OpenAlex پیدا نشد." : "No publications with an exact ORCID match were found in the OpenAlex index."}</p>
        )}
        <p className="intel-disclaimer">{fa ? "این فهرست از OpenAlex و بر اساس تطبیق دقیق ORCID بازیابی می‌شود؛ ممکن است کامل یا کاملاً به‌روز نباشد." : "Works are retrieved from OpenAlex using an exact ORCID match; the list may be incomplete or not fully up to date."}</p>
      </section>
      <p className="intel-disclaimer">
        {fa
          ? "این پروفایل فقط پس از تأیید تحریریه و با تنظیم نمایش عمومی منتشر شده است. PCELL وابستگی یا تأیید سازمانی را فراتر از اطلاعات ارائه‌شده تضمین نمی‌کند."
          : "This profile is displayed only after editorial verification and public-visibility approval. PCELL does not independently warrant affiliations beyond the information supplied and reviewed."}
      </p>
    </main>
  );
}
