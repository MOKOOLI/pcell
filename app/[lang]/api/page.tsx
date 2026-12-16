import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "مرکز توسعه‌دهندگان و API | PCELL" : "Developer Hub & Public API | PCELL";
  const description = fa
    ? "مستندات مسیرهای عمومی و فقط‌خواندنی API پلتفرم هوشمندی سلول‌درمانی و ژن‌درمانی PCELL."
    : "Documentation for PCELL's public, read-only cell and gene therapy intelligence API endpoints.";
  return { title, description, alternates: { canonical: `/${lang}/api`, languages: { fa: "/fa/api", en: "/en/api" } } };
}

const endpoints = [
  { method: "GET", path: "/api/trials?q=CAR-T", fa: "جست‌وجوی هوشمندی کارآزمایی‌ها", en: "Search clinical trial intelligence", faDesc: "جست‌وجو با عبارت آزاد یا شناسه NCT؛ حداکثر ۴۰ نتیجه.", enDesc: "Search by free text or an NCT identifier; up to 40 results." },
  { method: "GET", path: "/api/literature?q=mesenchymal%20stem%20cells&limit=10", fa: "جست‌وجوی مقالات علمی", en: "Search scientific literature", faDesc: "جست‌وجوی منابع علمی با پارامتر q و limit بین ۱ تا ۲۵.", enDesc: "Search scientific sources with q and a limit between 1 and 25." },
  { method: "GET", path: "/api/genes/CD19", fa: "اطلاعات ژن از NCBI Gene", en: "Gene record from NCBI Gene", faDesc: "بازیابی رکورد ژن انسانی و پیوند به منبع اصلی NCBI.", enDesc: "Retrieve a human gene record and its primary NCBI source link." },
  { method: "GET", path: "/api/targets/ENSG00000177455", fa: "هوشمندی هدف مولکولی", en: "Molecular target intelligence", faDesc: "بازیابی اطلاعات هدف با شناسه Ensembl از Open Targets.", enDesc: "Retrieve target information by Ensembl ID from Open Targets." },
  { method: "GET", path: "/api/pathways/CD19", fa: "مسیرهای زیستی مرتبط با ژن", en: "Gene-associated biological pathways", faDesc: "نگاشت پروتئین UniProt به مسیرهای Reactome برای انسان.", enDesc: "Map a UniProt protein entry to human Reactome pathways." },
  { method: "GET", path: "/api/grants?q=cell%20therapy&status=all", fa: "فرصت‌های گرنت", en: "Grant opportunities", faDesc: "جست‌وجوی فراخوان‌ها؛ status برابر all، posted یا forecasted.", enDesc: "Search opportunities; status can be all, posted or forecasted." },
  { method: "GET", path: "/api/funding?q=gene%20therapy&status=all", fa: "هوشمندی تأمین مالی", en: "Funding intelligence", faDesc: "جست‌وجوی داده‌های تأمین مالی با فیلتر وضعیت.", enDesc: "Search funding intelligence with a status filter." },
  { method: "GET", path: "/api/scientists", fa: "فهرست پژوهشگران تأییدشده", en: "Verified scientist directory", faDesc: "دریافت پروفایل‌های عمومی تأییدشده؛ اطلاعات خصوصی برگردانده نمی‌شود.", enDesc: "Retrieve verified public profiles; private contact details are not returned." },
  { method: "GET", path: "/api/opportunities?type=job", fa: "فرصت‌های شغلی و تحصیلی", en: "CGT careers and academic opportunities", faDesc: "فهرست فرصت‌های منتشرشده و بررسی‌شده؛ دسته‌ها شامل شغل، دکتری، پسادکتری، بورسیه، گرنت، همکاری و طرح سرمایه‌پذیر است.", enDesc: "Retrieve reviewed published opportunities: jobs, PhD, postdocs, scholarships, grants, partnerships and investment-ready projects." },
  { method: "POST", path: "/api/opportunities", fa: "ثبت فرصت برای بررسی", en: "Submit an opportunity for review", faDesc: "ثبت فرصت شغلی، تحصیلی، گرنت، همکاری یا طرح سرمایه‌پذیر؛ انتشار فقط پس از بررسی تحریریه.", enDesc: "Submit a job, academic, grant, partnership or investable project proposal; publication requires editorial review." },
];

export default async function ApiDeveloperHub({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const l = lang as Lang;
  return <main className="home-shell" dir={fa ? "rtl" : "ltr"} lang={l}>
    <header className="home-topbar">
      <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark cell-brand-mark"><img src="/pcell-mark.svg" alt="" width="30" height="30" /></span><span><b>PCELL</b><small>GLOBAL CELL & GENE THERAPY INTELLIGENCE</small></span></Link>
      <SiteNav lang={l} />
      <Link className="language-pill" href={`/${fa ? "en" : "fa"}/api`}>{fa ? "EN" : "فارسی"}</Link>
    </header>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">PCELL / DEVELOPER HUB</span><h1>{fa ? "مرکز توسعه‌دهندگان" : "Developer Hub"}</h1><p>{fa ? "به داده‌های عمومی و قابل‌دسترسی PCELL از طریق مسیرهای API مستندشده متصل شوید." : "Connect to PCELL's publicly accessible intelligence through documented API endpoints."}</p></div><span className="section-index">READ-ONLY API</span></div>
      <div className="notice-panel" role="note"><strong>{fa ? "وضعیت دسترسی" : "Access model"}</strong><p>{fa ? "مسیرهای GET فهرست‌شده عمومی و فقط‌خواندنی هستند؛ مسیر ثبت فرصت نیز درخواست POST می‌پذیرد و پیشنهادها را برای بررسی تحریریه صف می‌کند. در حال حاضر کلید API لازم نیست. این مستندات قرارداد نسخه‌بندی‌شده یا تضمین سطح خدمت ایجاد نمی‌کند؛ محدودیت منبع بالادستی، اختلال دیتابیس یا نبود پیکربندی ممکن است پاسخ ۴۰۰، ۴۰۴، ۵۰۲ یا ۵۰۳ ایجاد کند." : "The listed GET routes are public and read-only; the opportunity submission route also accepts POST and queues submissions for editorial review. No API key is currently required. This documentation does not establish a versioned contract or service-level guarantee; upstream limits, database outages or missing configuration may produce 400, 404, 502 or 503 responses."}</p></div>
      <div className="module-grid">{endpoints.map((item) => <article className="module-card" key={item.path}><div className="module-card-top"><span className="module-icon">{item.method}</span><span className="module-number">PUBLIC</span></div><h2>{fa ? item.fa : item.en}</h2><p>{fa ? item.faDesc : item.enDesc}</p><code className="api-endpoint">{item.path}</code>{item.method === "GET" ? <p><a href={item.path} target="_blank" rel="noopener noreferrer">{fa ? "آزمودن مسیر ↗" : "Try endpoint ↗"}</a></p> : <p><Link href={`/${l}/opportunities#submit-opportunity`}>{fa ? "باز کردن فرم ثبت فرصت ↗" : "Open submission form ↗"}</Link></p> }</article>)}</div>
    </section>
    <section className="module-section">
      <div className="section-heading"><div><span className="section-overline">QUICK START</span><h2>{fa ? "شروع سریع" : "Quick start"}</h2><p>{fa ? "نمونه درخواست با curl و JavaScript" : "Example requests with curl and JavaScript."}</p></div></div>
      <article className="module-card"><h3>cURL</h3><pre className="api-code"><code>{'curl "https://gcelltherapy.ir/api/trials?q=CAR-T" -H "Accept: application/json"'}</code></pre><h3>JavaScript</h3><pre className="api-code"><code>{'const response = await fetch("https://gcelltherapy.ir/api/literature?q=CAR-T&limit=10");\nif (!response.ok) throw new Error(`PCELL API: ${response.status}`);\nconst data = await response.json();\nconsole.log(data);'}</code></pre></article>
      <div className="notice-panel" role="note"><strong>{fa ? "راهنمای استفاده مسئولانه" : "Responsible use"}</strong><p>{fa ? "درخواست‌ها را با فاصله منطقی ارسال کنید، پاسخ خطا را مدیریت کنید و برای استناد علمی به source یا sourceUrl و منبع اصلی مراجعه کنید. نتایج مولکولی، ارتباطات پایگاه داده یا رکوردهای رجیستری به‌تنهایی اثربخشی بالینی یا تأیید رگولاتوری را ثابت نمی‌کنند." : "Use reasonable request intervals, handle error responses, and follow source or sourceUrl links to primary records when citing results. Molecular associations, database links or registry records alone do not establish clinical efficacy or regulatory approval."}</p></div>
    </section>
    <footer className="site-footer"><Link href={`/${l}`}>{fa ? "بازگشت به خانه" : "Back to home"}</Link><span>PCELL · {fa ? "مستندات API عمومی" : "Public API documentation"}</span></footer>
  </main>;
}
