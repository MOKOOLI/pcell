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
    ? "کشف هویت ثبتی سازمان‌ها در ROR؛ این اطلس عمومی، فهرست تأییدشده سازمان‌های سلول‌درمانی یا ژن‌درمانی نیست."
    : "Discover registry identities through ROR. This general atlas is not a verified directory of cell- or gene-therapy organizations.";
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
        ? "کشف هویت سازمان‌ها در رجیستری عمومی ROR؛ حضور در این اطلس به‌معنی ارتباط اثبات‌شده با سلول‌درمانی یا ژن‌درمانی نیست."
        : "Discover organization identities in the public ROR registry. Inclusion here does not establish cell- or gene-therapy relevance."}</p>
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
      ? "اطلس ROR فقط ابزار کشف هویت سازمانی است. سازمان‌ها تا زمان وجود شواهد صریح و قابل ردیابی از فعالیت در سلول‌درمانی یا ژن‌درمانی، عضو فهرست تخصصی PCELL محسوب نمی‌شوند."
      : "ROR is a registry-discovery tool, not a CGT qualification. Organizations enter PCELL's specialist cell- and gene-therapy directory only after explicit, traceable evidence is established."}</p>
  </main>;
}
