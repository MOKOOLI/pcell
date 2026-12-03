import type { PipelineStudy } from "@/lib/intelligence";

type Props = { studies: PipelineStudy[]; fa: boolean };

export default function IranOpportunityRadar({ studies, fa }: Props) {
  const active = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]);
  const activeStudies = studies.filter((s) => s.trial_status && active.has(s.trial_status.toUpperCase())).length;
  const sponsorCount = new Set(studies.map((s) => s.company?.trim()).filter(Boolean)).size;
  const cards = [
    {
      id: "gmp",
      tier: "evidence",
      titleFa: "توسعه و برون‌سپاری ظرفیت GMP / CDMO",
      titleEn: "GMP manufacturing & CDMO partnerships",
      signalFa: "انتشار علمی، وجود چهار محصول سلولی تاریخی منتسب به یک تولیدکننده ایرانی را گزارش کرده است؛ این سابقه وجود تجربه محصولی را نشان می‌دهد، نه ظرفیت آزاد یا کمبود قطعی بازار.",
      signalEn: "A peer-reviewed paper reports four historical cell products associated with an Iranian manufacturer. This demonstrates product-development precedent, not available spare capacity or a proven market shortage.",
      implicationFa: "فرصت قابل بررسی: تولید قراردادی، انتقال فناوری، توسعه فرایند، مقیاس‌پذیری و مستندسازی کیفیت برای توسعه‌دهندگان فاقد زیرساخت کامل.",
      implicationEn: "Explore contract manufacturing, technology transfer, process development, scale-up and quality documentation for developers without end-to-end facilities.",
      diligenceFa: "استعلام ظرفیت واقعی، وضعیت جاری مجوز و GMP، دامنه محصولات، ظرفیت بچ، هزینه تمام‌شده و امکان پذیرش پروژه شخص ثالث.",
      diligenceEn: "Verify current licenses/GMP scope, available capacity, batch size, unit economics and third-party project acceptance.",
      source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10105295/",
      sourceLabel: "2023 peer-reviewed product evidence",
    },
    {
      id: "clinical",
      tier: "signal",
      titleFa: "خدمات توسعه بالینی و مدیریت کارآزمایی",
      titleEn: "Clinical development & trial operations",
      signalFa: `در مجموعه فعلی PCELL، ${studies.length} رکورد با محل اجرای ایران و ${activeStudies} رکورد با وضعیت فعال/در حال جذب دیده می‌شود؛ پوشش محدود به رکوردهای شناسایی‌شده در ClinicalTrials.gov است.`,
      signalEn: `${studies.length} Iran-site records and ${activeStudies} active/recruiting records appear in the current PCELL subset; coverage is limited to identified ClinicalTrials.gov records.`,
      implicationFa: "فرصت قابل بررسی: خدمات طراحی پروتکل، مدیریت سایت، پایش، داده‌مدیریت، ثبت نتایج و آمادگی بازرسی؛ تقاضای واقعی باید با مراکز و حامیان تأیید شود.",
      implicationEn: "Explore protocol operations, site management, monitoring, data management, results reporting and inspection readiness; validate demand directly with sites and sponsors.",
      diligenceFa: "اعتبارسنجی هر مطالعه در منبع اصلی، مصاحبه با حامیان و مراکز، بررسی وضعیت جذب و بودجه هر پروژه.",
      diligenceEn: "Verify each registry record, interview sponsors/sites, and validate recruitment status and project budgets.",
      source: "https://clinicaltrials.gov/search?locStr=Iran&aggFilters=studyType:INT",
      sourceLabel: "ClinicalTrials.gov Iran registry search",
    },
    {
      id: "quality",
      tier: "hypothesis",
      titleFa: "آزمایش‌های تخصصی QC و آزمون‌های رهایش",
      titleEn: "Specialist QC & lot-release analytics",
      signalFa: "توسعه محصولات سلولی و مسیرهای کارآزمایی، نیاز فنی به کنترل هویت، خلوص، قدرت زیستی، استریلیتی و ایمنی را مطرح می‌کند؛ داده فعلی PCELL کمبود عرضه‌کننده این خدمات را اثبات نمی‌کند.",
      signalEn: "Cell-product development and clinical programs imply technical needs around identity, purity, potency, sterility and safety; current PCELL data do not prove a shortage of providers.",
      implicationFa: "فرضیه تجاری: آزمایشگاه تخصصی یا شبکه آزمایشگاهی برای آزمون‌های معتبر، توسعه روش و آزمون‌های مقایسه‌پذیری.",
      implicationEn: "Business hypothesis: a specialist lab or partner network for qualified assays, method development and comparability testing.",
      diligenceFa: "نقشه‌برداری از آزمایشگاه‌های موجود، دامنه اعتباربخشی، روش‌های معتبر، زمان پاسخ، قیمت و نیازهای برون‌سپاری.",
      diligenceEn: "Map existing labs, accreditation scope, validated methods, turnaround times, pricing and outsourcing demand.",
      source: "https://pubmed.ncbi.nlm.nih.gov/28846019/",
      sourceLabel: "Cell therapy manufacturing / QC guideline paper (2017)",
    },
    {
      id: "supply",
      tier: "hypothesis",
      titleFa: "زنجیره تأمین مواد، محیط کشت و کرایو",
      titleEn: "Media, reagents & cryopreservation supply",
      signalFa: "تولید و نگهداری محصولات سلولی به مواد اولیه حساس، محیط کشت، معرف‌ها، ظروف و زنجیره سرد وابسته است؛ در حال حاضر داده مستقیمی از کسری عرضه یا واردات این اقلام در این داشبورد وجود ندارد.",
      signalEn: "Cell-product workflows depend on controlled media, reagents, consumables and cold-chain handling; this dashboard currently has no direct evidence of supply shortages or import dependence.",
      implicationFa: "فرضیه تجاری: توزیع تخصصی، تأمین پایدار، بسته‌های اعتبارسنجی‌شده و خدمات لجستیک دمای کنترل‌شده.",
      implicationEn: "Business hypothesis: specialist distribution, resilient sourcing, qualified kits and temperature-controlled logistics.",
      diligenceFa: "مصاحبه خرید با مراکز، فهرست مواد مصرفی، وابستگی وارداتی، شرایط نگهداری، مجوز واردات و هزینه لجستیک.",
      diligenceEn: "Interview procurement teams; map consumables, import dependence, storage requirements, import rules and logistics costs.",
      source: "https://pubmed.ncbi.nlm.nih.gov/28846019/",
      sourceLabel: "Manufacturing and handling guidance context",
    },
    {
      id: "equipment",
      tier: "hypothesis",
      titleFa: "تجهیزات پردازش بسته و اتوماسیون",
      titleEn: "Closed-system processing & automation",
      signalFa: "شواهد فعلی وجود فعالیت پژوهشی و محصولات سلولی را نشان می‌دهد، اما داده‌ای از میزان استفاده، فرسودگی یا کمبود تجهیزات پردازش بسته و بیورآکتورها در دست نیست.",
      signalEn: "Available evidence shows research activity and historical cell products, but does not quantify installed equipment, utilization, obsolescence or shortages in closed processing and bioreactors.",
      implicationFa: "فرضیه تجاری: فروش، اجاره، خدمات فنی و اعتبارسنجی تجهیزات؛ مناسب بررسی با مدل مشارکت یا پرداخت به‌ازای استفاده.",
      implicationEn: "Business hypothesis: equipment sales, leasing, service and qualification, potentially through partnership or pay-per-use models.",
      diligenceFa: "ممیزی تجهیزات مراکز، نرخ بهره‌برداری، نیاز به سرویس، الزامات اعتبارسنجی و توان خرید.",
      diligenceEn: "Audit installed equipment, utilization, service needs, qualification requirements and purchasing power.",
      source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/",
      sourceLabel: "Iran tissue-engineering ecosystem review",
    },
  ];

  const labels = fa
    ? { title: "نقشه فرصت‌های تجاری؛ از سیگنال تا اعتبارسنجی", sub: "این کارت‌ها سرنخ‌های قابل بررسی‌اند، نه اعلام وجود خلأ بازار یا پیش‌بینی درآمد.", evidence: "سیگنال دارای پشتوانه", signal: "سیگنال از داده فعلی", hypothesis: "فرضیه راهبردی", implication: "کاربرد تجاری قابل بررسی", diligence: "گام اعتبارسنجی بازار", source: "مبنای شواهد" }
    : { title: "Commercial opportunity radar: signals to validation", sub: "These are diligence leads, not declarations of market gaps or revenue forecasts.", evidence: "Evidence-backed signal", signal: "Current dataset signal", hypothesis: "Strategic hypothesis", implication: "Potential commercial application", diligence: "Market-validation steps", source: "Evidence basis" };

  return <section style={{ margin: "30px 0", border: "1px solid rgba(88,224,194,.22)", borderRadius: 18, padding: "clamp(14px,2.5vw,24px)", background: "linear-gradient(145deg,rgba(12,35,47,.88),rgba(7,18,29,.92))" }}>
    <div className="intel-section-head" style={{ marginBottom: 8 }}>
      <div><p className="eyebrow">IRAN COMMERCIAL OPPORTUNITY RADAR</p><h2>{labels.title}</h2></div>
      <span>{fa ? `${sponsorCount.toLocaleString("fa-IR")} حامی نام‌گذاری‌شده در داده فعلی` : `${sponsorCount.toLocaleString("en-US")} named sponsors in current subset`}</span>
    </div>
    <p style={{ color: "#91a8b5", fontSize: ".76rem", lineHeight: 1.8, margin: "0 0 16px" }}>{labels.sub}</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,270px),1fr))", gap: 11 }}>
      {cards.map((card) => {
        const tier = card.tier === "evidence" ? labels.evidence : card.tier === "signal" ? labels.signal : labels.hypothesis;
        const color = card.tier === "evidence" ? "#58e0c2" : card.tier === "signal" ? "#8cc9f2" : "#e5bd78";
        return <article key={card.id} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 13, padding: 14, background: "rgba(5,17,27,.56)", display: "flex", flexDirection: "column", gap: 9 }}>
          <span style={{ color, fontSize: ".63rem", letterSpacing: ".04em", fontWeight: 700 }}>{tier.toUpperCase()}</span>
          <h3 style={{ margin: 0, color: "#e5f1f4", fontSize: ".92rem", lineHeight: 1.6 }}>{fa ? card.titleFa : card.titleEn}</h3>
          <p style={{ margin: 0, color: "#aebfc8", fontSize: ".72rem", lineHeight: 1.8 }}>{fa ? card.signalFa : card.signalEn}</p>
          <div style={{ borderTop: "1px solid rgba(153,183,197,.12)", paddingTop: 8 }}>
            <strong style={{ color: "#78d8c6", fontSize: ".68rem" }}>{labels.implication}</strong>
            <p style={{ margin: "4px 0 0", color: "#c5d5da", fontSize: ".7rem", lineHeight: 1.8 }}>{fa ? card.implicationFa : card.implicationEn}</p>
          </div>
          <details>
            <summary style={{ cursor: "pointer", color: "#e5bd78", fontSize: ".68rem" }}>{labels.diligence}</summary>
            <p style={{ color: "#aebfc8", fontSize: ".69rem", lineHeight: 1.8, margin: "7px 0" }}>{fa ? card.diligenceFa : card.diligenceEn}</p>
          </details>
          <a href={card.source} target="_blank" rel="noopener noreferrer" style={{ color: "#78d8c6", fontSize: ".66rem", marginTop: "auto", width: "fit-content" }}>{labels.source}: {card.sourceLabel} ↗</a>
        </article>;
      })}
    </div>
  </section>;
}
