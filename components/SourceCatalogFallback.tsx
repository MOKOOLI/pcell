type SourceEntry = { name: string; categoryFa: string; categoryEn: string; region: string; url: string };

const SOURCES: SourceEntry[] = [
  { name: "ClinicalTrials.gov", categoryFa: "کارآزمایی‌های بالینی", categoryEn: "Clinical trials", region: "United States / Global", url: "https://clinicaltrials.gov/" },
  { name: "PubMed", categoryFa: "ادبیات علمی", categoryEn: "Scientific literature", region: "United States / Global", url: "https://pubmed.ncbi.nlm.nih.gov/" },
  { name: "Europe PMC", categoryFa: "ادبیات علمی", categoryEn: "Scientific literature", region: "Europe / Global", url: "https://europepmc.org/" },
  { name: "Crossref", categoryFa: "فراداده انتشارات", categoryEn: "Publication metadata", region: "Global", url: "https://www.crossref.org/" },
  { name: "FDA · CBER", categoryFa: "رگولاتوری", categoryEn: "Regulatory", region: "United States", url: "https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products" },
  { name: "EMA · ATMP", categoryFa: "رگولاتوری", categoryEn: "Regulatory", region: "European Union", url: "https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview" },
  { name: "Health Canada", categoryFa: "رگولاتوری", categoryEn: "Regulatory", region: "Canada", url: "https://www.canada.ca/en/health-canada/services/drugs-health-products/biologics-radiopharmaceuticals-genetic-therapies/applications-submissions/guidance-documents/cell-therapy-policy.html" },
  { name: "PMDA", categoryFa: "رگولاتوری", categoryEn: "Regulatory", region: "Japan", url: "https://www.pmda.go.jp/english/review-services/reviews/0003.html" },
  { name: "EPO · OPS", categoryFa: "پتنت‌ها", categoryEn: "Patents", region: "Europe / Global", url: "https://www.epo.org/en/searching-for-patents/technical/ops" },
  { name: "USPTO · Open Data", categoryFa: "پتنت‌ها", categoryEn: "Patents", region: "United States", url: "https://developer.uspto.gov/" },
  { name: "CORDIS", categoryFa: "گرنت و پروژه‌های پژوهشی", categoryEn: "Research grants & projects", region: "European Union", url: "https://cordis.europa.eu/" },
  { name: "Grants.gov", categoryFa: "گرنت و فرصت‌های پژوهشی", categoryEn: "Research grants", region: "United States", url: "https://www.grants.gov/" },
];

export default function SourceCatalogFallback({ lang }: { lang: string }) {
  const fa = lang === "fa";
  return (
    <section aria-labelledby="source-catalog-fallback-title" style={{ marginTop: 18, padding: 18, border: "1px solid var(--intel-border, #d8dee8)", borderRadius: 14, background: "var(--intel-card, #fff)" }}>
      <p className="eyebrow">PCELL · CURATED SOURCE DIRECTORY</p>
      <h2 id="source-catalog-fallback-title" style={{ marginTop: 4 }}>{fa ? "فهرست منابع رسمی PCELL" : "PCELL official source directory"}</h2>
      <p className="intel-disclaimer">
        {fa
          ? "این فهرست ثابت برای حفظ دسترسی به مراجع اصلی در زمان اختلال پایگاه داده نمایش داده می‌شود. پیوندها به وب‌سایت رسمی منابع می‌روند؛ وضعیت اتصال، تازگی داده و اجرای جمع‌آوری‌کننده‌ها در حال حاضر قابل تأیید نیست."
          : "This static directory keeps primary references accessible during a database outage. Links lead to official source websites; connection status, data freshness and collector execution cannot currently be verified."}
      </p>
      <p className="intel-disclaimer" style={{ fontWeight: 600 }}>
        {fa
          ? "توجه: نبود آمار در این وضعیت به معنی صفر بودن تعداد منابع یا داده‌ها نیست."
          : "Important: unavailable metrics do not mean the number of sources or records is zero."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginTop: 14 }}>
        {SOURCES.map((source) => (
          <article key={source.name} style={{ minWidth: 0, padding: 12, border: "1px solid var(--intel-border, #d8dee8)", borderRadius: 10 }}>
            <strong dir="ltr" style={{ display: "block", textAlign: "left", unicodeBidi: "isolate" }}>{source.name}</strong>
            <div style={{ marginTop: 4, color: "var(--mut, #5d6b78)", fontSize: ".78rem" }}>
              <span dir={fa ? "rtl" : "ltr"}>{fa ? source.categoryFa : source.categoryEn}</span>
              {" · "}
              <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{source.region}</span>
            </div>
            <a href={source.url} target="_blank" rel="noopener noreferrer" dir={fa ? "rtl" : "ltr"} style={{ display: "inline-block", marginTop: 8, overflowWrap: "anywhere" }}>
              {fa ? "وب‌سایت رسمی منبع ↗" : "Official source website ↗"}
            </a>
            <div style={{ marginTop: 5, color: "var(--mut, #5d6b78)", fontSize: ".78rem" }}>{fa ? "وضعیت زنده: تأییدنشده" : "Live status: unverified"}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
