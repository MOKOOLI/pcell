import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

type Organization = {
  rorId: string; name: string; names: Array<{ value?: string; types?: string[] }>;
  types: string[]; status: string; country: string | null; city: string | null;
  websites: string[]; domains: string[]; established: number | null;
  relationships: Array<{ type?: string; label?: string; id?: string }>;
};

async function getOrganization(id: string): Promise<Organization | null> {
  if (!/^[0-9a-z]{9}$/.test(id)) return null;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || "https://gcelltherapy.ir"}/api/organizations/${id}`, { next: { revalidate: 3600 } });
    if (!response.ok) return null;
    const data = await response.json();
    return data.organization || null;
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
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div>
      <Link className="back-link" href={`/${lang}/organizations`}>← {fa ? "بازگشت به اطلس سازمان‌ها" : "Back to organization atlas"}</Link>
      <p className="eyebrow">PCELL / ROR ORGANIZATION PROFILE</p>
      <h1>{org.name}</h1>
      <p className="intel-sub">{[org.city, org.country].filter(Boolean).join(" · ")}</p>
    </div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/organizations/${id}`}>{fa ? "English" : "فارسی"}</Link></header>
    <article className="intel-record">
      <div className="intel-record-meta"><span>{fa ? "وضعیت رکورد" : "Registry status"}: {org.status}</span><span>ROR ID: {id}</span></div>
      <h2>{fa ? "هویت سازمانی" : "Organization identity"}</h2>
      <div className="pipeline-meta">{org.types.map(type => <span key={type}>{type}</span>)}{org.established && <span>{fa ? "سال تأسیس" : "Established"}: {org.established}</span>}</div>
      {org.names.length > 1 && <><h2>{fa ? "نام‌های ثبت‌شده" : "Recorded names"}</h2><ul>{org.names.slice(0, 12).map((name, i) => <li key={i}>{name.value} {name.types?.length ? <span className="feed-source">({name.types.join(", ")})</span> : null}</li>)}</ul></>}
      {org.websites.length > 0 && <><h2>{fa ? "وب‌سایت‌های رسمی ثبت‌شده" : "Registered websites"}</h2><div className="event-profile-links">{org.websites.map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} ↗</a>)}</div></>}
      {org.domains.length > 0 && <><h2>{fa ? "دامنه‌ها" : "Domains"}</h2><p>{org.domains.join(" · ")}</p></>}
      <p className="event-profile-links"><a href={org.rorId} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد اصلی در ROR" : "Open canonical ROR record"} ↗</a></p>
    </article>
    <p className="intel-disclaimer">{fa
      ? "این صفحه فقط هویت ثبتی سازمان را از ROR نمایش می‌دهد. نوع سازمان، نام یا دامنه به‌تنهایی اثبات‌کننده فعالیت در سلول‌درمانی، کیفیت علمی، مجوز درمانی، محصول تأییدشده یا همکاری با PCELL نیست."
      : "This page presents organization identity from ROR only. Organization type, name or domain alone does not establish cell-therapy activity, scientific quality, clinical approval, validated products or affiliation with PCELL."}</p>
  </main>;
}
