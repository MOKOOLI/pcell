import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

type Organization = {
  rorId: string; name: string; names: Array<{ value?: string; types?: string[] }>;
  types: string[]; status: string; country: string | null; city: string | null;
  websites: string[]; domains: string[]; established: number | null;
  relationships: Array<{ type?: string; label?: string; id?: string }>;
};

function relationshipSlug(id?: string) {
  if (!id) return null;
  const match = /^https:\/\/ror\.org\/([0-9a-z]{9})\/?$/.exec(id);
  return match?.[1] || null;
}

async function getOrganization(id: string): Promise<Organization | null> {
  if (!/^[0-9a-z]{9}$/.test(id)) return null;
  try {
    const response = await fetch(`https://api.ror.org/v2/organizations/${id}`, {
      headers: { Accept: "application/json", "User-Agent": "PCELL-Global-Intelligence/1.0" },
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    const item = await response.json();
    const location = item.locations?.[0]?.geonames_details;
    return {
      rorId: item.id,
      name: item.names?.find((n: any) => n.types?.includes("ror_display"))?.value || item.name,
      names: item.names || [], types: item.types || [], status: item.status,
      country: location?.country_name || null, city: location?.name || null,
      websites: (item.links || []).filter((url: unknown) => typeof url === "string" && url.startsWith("https://")),
      domains: item.domains || [], established: item.established || null,
      relationships: (item.relationships || []).slice(0, 40),
    };
  } catch { return null; }
}

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, id } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const org = await getOrganization(id);
  if (!org) return { title: "Organization not found | PCELL", robots: { index: false, follow: true } };
  const fa = lang === "fa";
  return {
    title: `${org.name} | PCELL Organization Intelligence`,
    description: fa ? `اطلاعات ثبتی ${org.name} بر اساس رجیستری عمومی ROR.` : `Public registry identity and organization details for ${org.name} from ROR.`,
    alternates: { canonical: `/${lang}/organizations/${id}`, languages: { fa: `/fa/organizations/${id}`, en: `/en/organizations/${id}` } },
  };
}

export default async function OrganizationProfile({ params }: Props) {
  const { lang, id } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const org = await getOrganization(id);
  if (!org) notFound();
  const fa = lang === "fa";
  const relationLabels: Record<string, string> = fa
    ? { parent: "سازمان مادر", child: "زیرمجموعه", related: "سازمان مرتبط", predecessor: "سازمان پیشین", successor: "سازمان جانشین" }
    : { parent: "Parent organization", child: "Child organization", related: "Related organization", predecessor: "Predecessor", successor: "Successor" };
  const relationships = org.relationships
    .map((relation) => ({ ...relation, slug: relationshipSlug(relation.id) }))
    .filter((relation) => relation.slug && relation.label && relation.type && relationLabels[relation.type]);

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div>
      <Link className="back-link" href={`/${lang}/organizations`}>← {fa ? "بازگشت به اطلس سازمان‌ها" : "Back to organization atlas"}</Link>
      <p className="eyebrow">PCELL / ROR ORGANIZATION PROFILE</p>
      <h1>{org.name}</h1>
      <p className="intel-sub">{[org.city, org.country].filter(Boolean).join(" · ")}</p>
    </div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/organizations/${id}`}>{fa ? "English" : "فارسی"}</Link></header>
    <section className="intel-record" style={{marginBottom:16}}><h2>{fa ? "آیا این مرکز در سلول‌درمانی یا ژن‌درمانی فعالیت دارد؟" : "Does this center work in cell or gene therapy?"}</h2><p>{fa ? "اگر شواهد و پیشنهاد همکاری مشخصی دارید، می‌توانید آن را برای بررسی PCELL ارسال کنید. ثبت در ROR به‌تنهایی ارتباط تخصصی مرکز را تأیید نمی‌کند." : "If you have direct evidence and a concrete collaboration proposal, submit it for PCELL review. A ROR listing alone does not qualify this organization as a CGT center."}</p><Link href={`/${lang}/opportunities?type=partnership&organization=${encodeURIComponent(org.name)}#submit-opportunity`}>{fa ? "ارسال شواهد و پیشنهاد همکاری" : "Submit evidence and a partnership proposal"} →</Link></section>
    <article className="intel-record">
      <div className="intel-record-meta"><span>{fa ? "وضعیت رکورد" : "Registry status"}: {org.status}</span><span>ROR ID: {id}</span></div>
      <h2>{fa ? "هویت سازمانی" : "Organization identity"}</h2>
      <div className="pipeline-meta">{org.types.map(type => <span key={type}>{type}</span>)}{org.established && <span>{fa ? "سال تأسیس" : "Established"}: {org.established}</span>}</div>
      {org.names.length > 1 && <><h2>{fa ? "نام‌های ثبت‌شده" : "Recorded names"}</h2><ul>{org.names.slice(0, 12).map((name, i) => <li key={i}>{name.value} {name.types?.length ? <span className="feed-source">({name.types.join(", ")})</span> : null}</li>)}</ul></>}
      {org.websites.length > 0 && <><h2>{fa ? "وب‌سایت‌های رسمی ثبت‌شده" : "Registered websites"}</h2><div className="event-profile-links">{org.websites.map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} ↗</a>)}</div></>}
      {org.domains.length > 0 && <><h2>{fa ? "دامنه‌ها" : "Domains"}</h2><p>{org.domains.join(" · ")}</p></>}
      {relationships.length > 0 && <>
        <h2>{fa ? "ارتباطات سازمانی ثبت‌شده" : "Registered organizational relationships"}</h2>
        <p className="feed-source">{fa ? "این ارتباطات مستقیماً از رکوردهای ROR گرفته شده‌اند و به معنی تأیید همکاری علمی یا تجاری توسط PCELL نیستند." : "These relationships come directly from ROR records and do not represent PCELL verification of scientific or commercial collaboration."}</p>
        <div className="trial-intel-grid">{relationships.map((relation) => <article className="intel-record" key={relation.slug}>
          <div className="intel-record-meta"><span>{relationLabels[relation.type!]}</span><span>ROR</span></div>
          <h3><Link href={`/${lang}/organizations/${relation.slug}`}>{relation.label}</Link></h3>
          <span className="feed-source">{relation.slug}</span>
        </article>)}</div>
      </>}
      <p className="event-profile-links"><a href={org.rorId} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد اصلی در ROR" : "Open canonical ROR record"} ↗</a></p>
    </article>
    <p className="intel-disclaimer">{fa
      ? "این صفحه فقط هویت ثبتی سازمان را از ROR نمایش می‌دهد و به‌خودی‌خود نمایه تخصصی PCELL نیست. نوع سازمان، نام یا دامنه به‌تنهایی ارتباط با سلول‌درمانی یا ژن‌درمانی، مجوز درمانی، محصول تأییدشده یا همکاری با PCELL را اثبات نمی‌کند."
      : "This page presents registry identity from ROR only and is not a qualified PCELL profile. Organization type, name or domain alone does not establish cell- or gene-therapy activity, clinical authorization, a validated product or affiliation with PCELL."}</p>
  </main>;
}
