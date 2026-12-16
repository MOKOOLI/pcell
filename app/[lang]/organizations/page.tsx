import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import OrganizationDiscoverySearch from "@/components/OrganizationDiscoverySearch";

export function generateStaticParams() { return langs.map(lang => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "اطلس سازمان‌ها و مراکز پژوهشی | PCELL" : "Global Research Organization Atlas | PCELL";
  const description = fa
    ? "جست‌وجوی دانشگاه‌ها، بیمارستان‌ها، مراکز پژوهشی و شرکت‌های زیست‌فناوری با شناسه‌های رجیستری ROR."
    : "Discover universities, hospitals, research institutes and biotechnology organizations using the public ROR registry.";
  return { title, description, alternates: { canonical: `/${lang}/organizations`, languages: { fa: "/fa/organizations", en: "/en/organizations" } } };
}

export default async function Organizations({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div>
      <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
      <p className="eyebrow">PCELL / GLOBAL ORGANIZATION ATLAS</p>
      <h1>{fa ? "اطلس جهانی دانشگاه‌ها و مراکز پژوهشی" : "Global Organization Atlas"}</h1>
      <p className="intel-sub">{fa
        ? "کشف سازمان‌های علمی و صنعتی برای شناخت زیست‌بوم جهانی سلول‌درمانی و ژن‌درمانی؛ با تکیه بر رجیستری عمومی ROR."
        : "Discover scientific and industry organizations across the global cell and gene therapy ecosystem, using the public ROR registry."}</p>
    </div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/organizations`}>{fa ? "English" : "فارسی"}</Link></header>
    <section className="intel-stats">
      <div><span>{fa ? "منبع داده" : "Data source"}</span><strong>ROR</strong></div>
      <div><span>{fa ? "هزینه دسترسی" : "Access cost"}</span><strong>{fa ? "رایگان" : "Free"}</strong></div>
      <div><span>{fa ? "نوع داده" : "Record type"}</span><strong>{fa ? "رجیستری سازمانی" : "Registry"}</strong></div>
    </section>
    <OrganizationDiscoverySearch fa={fa}/>
    <section className="intel-record" style={{marginTop:24}}>
      <h2>{fa ? "اتصال به شبکه علمی PCELL" : "Connect with the PCELL scientific network"}</h2>
      <p>{fa ? "برای کشف پژوهشگران وابسته به مراکز علمی به شبکه پژوهشگران بروید؛ پروفایل‌های عمومی PCELL تنها پس از تأیید منتشر می‌شوند." : "Explore researchers associated with scientific institutions. PCELL public profiles are published only after editorial verification."}</p>
      <Link href={`/${lang}/scientists`}>{fa ? "مشاهده شبکه پژوهشگران" : "Explore scientist network"} →</Link>
    </section>
    <p className="intel-disclaimer">{fa
      ? "جست‌وجو در ROR یک ابزار کشف سازمان است، نه رتبه‌بندی مراکز یا تأیید صلاحیت بالینی و صنعتی آن‌ها."
      : "ROR search is an organization discovery tool, not an institutional ranking or validation of clinical or industrial capabilities."}</p>
  </main>;
}
