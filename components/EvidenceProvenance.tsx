import Link from "next/link";

type Lang = "fa" | "en";

const lanes = [
  {
    number: "01",
    en: { title: "Primary registry", source: "ClinicalTrials.gov", detail: "Structured study records, status, phases, outcomes and registry-reported changes.", boundary: "Registry metadata is not independent verification of efficacy or safety." },
    fa: { title: "رجیستری اولیه", source: "ClinicalTrials.gov", detail: "اطلاعات ساختاریافته مطالعات، وضعیت، فازها، پیامدها و تغییرات ثبت‌شده در رجیستری.", boundary: "فراداده رجیستری به‌تنهایی اثربخشی یا ایمنی را مستقلاً تأیید نمی‌کند." },
    kind: "registry",
  },
  {
    number: "02",
    en: { title: "Bibliographic index", source: "PubMed · Europe PMC · Crossref", detail: "Publication metadata and abstracts that help researchers locate the original scientific work.", boundary: "An indexed paper or abstract is not a critical appraisal of the study." },
    fa: { title: "نمایه کتاب‌شناختی", source: "PubMed · Europe PMC · Crossref", detail: "فراداده مقالات و چکیده‌ها برای یافتن متن و منبع علمی اصلی.", boundary: "نمایه‌شدن مقاله یا چکیده معادل ارزیابی انتقادی پژوهش نیست." },
    kind: "literature",
  },
  {
    number: "03",
    en: { title: "Discovery lead", source: "News · feeds · industry signals", detail: "Emerging company, funding, partnership and research signals preserved with source links.", boundary: "A discovery lead needs confirmation against an official primary disclosure." },
    fa: { title: "سرنخ اکتشافی", source: "خبر · فیدها · سیگنال‌های صنعتی", detail: "سیگنال‌های نوظهور شرکت‌ها، تأمین مالی، همکاری‌ها و پژوهش‌ها همراه با پیوند منبع.", boundary: "هر سرنخ باید با اطلاعیه یا سند رسمی منبع اولیه تطبیق داده شود." },
    kind: "lead",
  },
  {
    number: "04",
    en: { title: "Catalogued source", source: "Regulators · registries · institutions", detail: "Official destinations tracked as research sources, with access and integration status kept explicit.", boundary: "A catalogue entry does not mean an automated data connection is active." },
    fa: { title: "منبع فهرست‌شده", source: "نهادهای ناظر · رجیستری‌ها · مؤسسات", detail: "منابع رسمی پژوهشی با وضعیت دسترسی و یکپارچه‌سازی مشخص.", boundary: "وجود یک منبع در فهرست به معنی فعال‌بودن اتصال خودکار داده نیست." },
    kind: "catalogued",
  },
] as const;

export default function EvidenceProvenance({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  return (
    <section className="evidence-provenance" aria-labelledby="evidence-provenance-title">
      <div className="evidence-provenance-heading">
        <div>
          <span className="section-overline">{fa ? "شفافیت شواهد و منشأ داده" : "EVIDENCE TRANSPARENCY"}</span>
          <h2 id="evidence-provenance-title">{fa ? "هر داده، با منشأ و محدودیت خودش" : "Every signal, with its source and limits"}</h2>
          <p>{fa ? "PCELL میان داده رجیستری، نمایه مقاله، سرنخ خبری و منبع صرفاً فهرست‌شده تفاوت می‌گذارد؛ تا مسیر بررسی علمی روشن بماند." : "PCELL distinguishes registry records, indexed literature, discovery leads and sources that are only catalogued—so the path to scientific verification stays clear."}</p>
        </div>
        <Link href={`/${lang}/sources`} className="evidence-provenance-link">{fa ? "وضعیت منابع" : "Source status"} ↗</Link>
      </div>
      <div className="evidence-provenance-grid">
        {lanes.map((lane) => {
          const copy = fa ? lane.fa : lane.en;
          return (
            <article className={`evidence-lane evidence-lane-${lane.kind}`} key={lane.number}>
              <div className="evidence-lane-top"><span>{lane.number}</span><i aria-hidden="true" /></div>
              <h3>{copy.title}</h3>
              <strong>{copy.source}</strong>
              <p>{copy.detail}</p>
              <div className="evidence-boundary"><b>{fa ? "مرز تفسیر" : "Interpretation boundary"}</b><span>{copy.boundary}</span></div>
            </article>
          );
        })}
      </div>
      <p className="evidence-provenance-footnote">{fa ? "این طبقه‌بندی، راهنمای منشأ و نوع داده است؛ رتبه‌بندی کیفیت شواهد بالینی یا توصیه درمانی محسوب نمی‌شود." : "These categories describe data provenance and type; they are not a clinical evidence-grade ranking or treatment recommendation."} <Link href={`/${lang}/evidence`}>{fa ? "کاوش نقشه شواهد" : "Explore the evidence map"} ↗</Link></p>
    </section>
  );
}
