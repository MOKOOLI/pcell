type MatrixRow = {
  id: string;
  regionFa: string; regionEn: string;
  trialFa: string; trialEn: string;
  gmpFa: string; gmpEn: string;
  marketFa: string; marketEn: string;
  caveatFa: string; caveatEn: string;
  refs: [string, string][];
};

const rows: MatrixRow[] = [
  {
    id: "eu", regionFa: "اتحادیه اروپا", regionEn: "European Union",
    trialFa: "درخواست کارآزمایی از مسیر CTIS طبق CTR و نظر اخلاق؛ مجوز مطالعه مستقل از مجوز عرضه است.",
    trialEn: "Clinical-trial application through CTIS under the CTR, with ethics review; trial authorisation is separate from product approval.",
    gmpFa: "الزامات GMP اختصاصی ATMP در EudraLex Volume 4, Part IV؛ دامنه مجوز تولید و گواهی سایت جداگانه بررسی شود.",
    gmpEn: "Dedicated ATMP GMP in EudraLex Volume 4, Part IV; verify the manufacturing authorisation and site scope separately.",
    marketFa: "برای ATMPهای مشمول، مسیر متمرکز مجوز بازاریابی اتحادیه اروپا از طریق EMA/کمیسیون اروپا.",
    marketEn: "Centralised EU marketing-authorisation route for ATMPs within scope, via EMA/European Commission.",
    caveatFa: "معافیت بیمارستانی محدود و ملی است؛ ثبت در CTIS اثربخشی یا مجوز عرضه را ثابت نمی‌کند.",
    caveatEn: "Hospital exemption is limited and national; a CTIS record proves neither efficacy nor marketing authorisation.",
    refs: [["EU ATMP overview", "https://health.ec.europa.eu/medicinal-products/product-types/advanced-therapies_en"], ["EudraLex Volume 4", "https://health.ec.europa.eu/medicinal-products/eudralex/eudralex-volume-4_en"], ["EMA pre-authorisation guidance", "https://www.ema.europa.eu/en/human-regulatory-overview/marketing-authorisation/pre-authorisation-guidance"]]
  },
  {
    id: "uk", regionFa: "بریتانیا", regionEn: "United Kingdom",
    trialFa: "تأیید مشترک کارآزمایی شامل مجوز MHRA و نظر موافق کمیته اخلاق پیش از شروع.",
    trialEn: "Joint clinical-trial approval requires MHRA authorisation and a favourable ethics opinion before the trial starts.",
    gmpFa: "مجوز تولیدکننده MHRA و الزامات GMP متناسب با فعالیت؛ معافیت بیمارستانی به معنی حذف مجوز تولید نیست.",
    gmpEn: "MHRA manufacturer’s licence and applicable GMP; hospital exemption does not remove the manufacturing-licence requirement.",
    marketFa: "ATMP برای عرضه در بریتانیا به مجوز بازاریابی نیاز دارد؛ MHRA مرجع ارزیابی است.",
    marketEn: "ATMPs placed on the UK market require a marketing authorisation assessed by the MHRA.",
    caveatFa: "استثنای بیمارستانی فقط برای تولید غیرروتین در بیمارستان و بیمار مشخص، با شرایط قانونی محدود است.",
    caveatEn: "Hospital exemption is limited to non-routine hospital preparation for an individual patient under statutory conditions.",
    refs: [["MHRA — ATMP regulation and licensing (updated Sep 2026)", "https://www.gov.uk/guidance/advanced-therapy-medicinal-products-regulation-and-licensing-in-uk"], ["MHRA — clinical-trial approval", "https://www.gov.uk/guidance/clinical-trials-for-medicines-apply-for-approval-in-the-uk"]]
  },
  {
    id: "us", regionFa: "ایالات متحده", regionEn: "United States",
    trialFa: "IND و بررسی IRB طبق نوع مطالعه و محصول؛ IND اجازه تحقیق است، نه مجوز بازاریابی.",
    trialEn: "IND and IRB review as applicable; an IND permits investigation, not marketing.",
    gmpFa: "CGMP و الزامات HCT/P در 21 CFR Parts 210/211 و 1271 بر اساس طبقه‌بندی و مسیر قانونی.",
    gmpEn: "CGMP and HCT/P requirements under 21 CFR Parts 210/211 and 1271, as determined by product classification and pathway.",
    marketFa: "برای محصولات بیولوژیک مشمول مسیر 351، درخواست BLA و تأیید FDA لازم است.",
    marketEn: "Biological products following the section 351 pathway require a BLA and FDA approval.",
    caveatFa: "مسیر 361 فقط در صورت احراز تمام معیارهای قانونی قابل استفاده است؛ صرف اتولوگ‌بودن یا پردازش در بیمارستان کافی نیست.",
    caveatEn: "The section 361 route applies only when all statutory criteria are met; autologous status or hospital processing alone is insufficient.",
    refs: [["FDA — IND applications", "https://www.fda.gov/vaccines-blood-biologics/development-approval-process-cber/investigational-new-drug-applications-inds-cber-regulated-products"], ["21 CFR Part 1271", "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-L/part-1271"], ["FDA — CGT CMC guidance (May 2026)", "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/chemistry-manufacturing-and-controls-flexibilities-developing-human-cellular-and-gene-therapy"]]
  },
  {
    id: "canada", regionFa: "کانادا", regionEn: "Canada",
    trialFa: "CTA طبق Division 5 از Food and Drug Regulations برای محصولات تحقیقاتی مشمول.",
    trialEn: "CTA under Division 5 of the Food and Drug Regulations for investigational products within scope.",
    gmpFa: "GMP طبق Division 2 و Establishment Licence طبق Division 1A، متناسب با نقش و فعالیت.",
    gmpEn: "GMP under Division 2 and an Establishment Licence under Division 1A, according to the activity and role.",
    marketFa: "برای داروی جدید مشمول، New Drug Submission و مجوز بازار Health Canada لازم است.",
    marketEn: "A New Drug Submission and Health Canada market authorisation are required for new drugs within scope.",
    caveatFa: "سیاست اتولوگ استثناهای محدود دارد؛ مجوز دستگاه تولیدی به معنی تأیید محصول سلولی خروجی نیست.",
    caveatEn: "The autologous policy contains narrow exceptions; a licence for processing equipment does not approve the resulting cell product.",
    refs: [["Health Canada — cell therapy CTA guidance", "https://www.canada.ca/en/health-canada/services/drugs-health-products/drug-products/applications-submissions/guidance-documents/clinical-trials/guidance-document-preparation-clinical-trial-applications-use-cell-therapy-products-humans.html"], ["Health Canada — autologous cell therapy policy", "https://www.canada.ca/en/health-canada/services/drugs-health-products/biologics-radiopharmaceuticals-genetic-therapies/applications-submissions/guidance-documents/cell-therapy-policy.html"]]
  },
  {
    id: "japan", regionFa: "ژاپن", regionEn: "Japan",
    trialFa: "مطالعه محصول تحت PMD Act و ارائه درمان در مرکز تحت ASRM دو مسیر متمایزند؛ الزامات مطالعه باید بر اساس مسیر تعیین شود.",
    trialEn: "Product trials under the PMD Act and provision at a medical institution under ASRM are distinct routes; determine study requirements accordingly.",
    gmpFa: "مجوز/اعتبارسنجی محل تولید و الزامات کیفیت و GMP برای محصول بازساختی، جدا از مجوز ارائه درمان در مرکز.",
    gmpEn: "Manufacturing-site permission/accreditation and product GMP/quality requirements are distinct from a medical institution’s authority to provide treatment.",
    marketFa: "مجوز عرضه محصول پزشکی بازساختی تحت PMD Act از مسیر MHLW/PMDA.",
    marketEn: "Marketing authorisation for regenerative medical products follows the PMD Act route through MHLW/PMDA.",
    caveatFa: "ASRM مجوز بازاریابی محصول نیست؛ اصلاحات قانون و اسناد اجرایی جاری باید کنترل شوند.",
    caveatEn: "ASRM is not product marketing authorisation; check current statutory amendments and implementing notices.",
    refs: [["PMDA — regenerative medical products", "https://www.pmda.go.jp/english/review-services/reviews/0003.html"], ["MHLW — regenerative medicine", "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/saisei_iryou/index.html"]]
  },
  {
    id: "australia", regionFa: "استرالیا", regionEn: "Australia",
    trialFa: "CTN یا CTA همراه بررسی کمیته اخلاق؛ برای برخی محصولات پرخطر CTA و ارزیابی TGA لازم است.",
    trialEn: "CTN or CTA with ethics review; some higher-risk products require CTA and TGA evaluation.",
    gmpFa: "مجوز تولید و GMP با توجه به کلاس محصول، مرحله مطالعه و معافیت‌های مشخص؛ هر مرحله تولید باید ارزیابی شود.",
    gmpEn: "Manufacturing licence and GMP depend on product class, trial stage and defined exemptions; assess every manufacturing step.",
    marketFa: "درج در ARTG یا مسیر قانونی مجاز/معافیت متناسب با نوع فرآورده.",
    marketEn: "ARTG inclusion or an applicable lawful exemption/pathway, depending on product type.",
    caveatFa: "ژن‌درمانی یا سلول‌های دستکاری‌شده ژنتیکی ممکن است علاوه بر TGA مشمول OGTR باشند.",
    caveatEn: "Gene therapies or genetically modified cells may also engage OGTR requirements in addition to TGA.",
    refs: [["TGA — advanced therapies", "https://www.tga.gov.au/products/biologicals/human-cell-and-tissue-products/overview/regulation-advanced-therapies"], ["TGA — when GMP is required (2026)", "https://www.tga.gov.au/sites/default/files/2026-09/presentation-when-gmp-required-australia-clinical-trials-biologicals.PDF"], ["OGTR", "https://www.ogtr.gov.au/"]]
  },
  {
    id: "singapore", regionFa: "سنگاپور", regionEn: "Singapore",
    trialFa: "برای Class 2 معمولاً CTA یا CTN پیش از شروع؛ Class 1 در مسیر پژوهش زیست‌پزشکی انسانی و مقررات مربوط بررسی می‌شود.",
    trialEn: "Class 2 generally requires CTA or CTN before trial start; Class 1 research follows the applicable human biomedical research route.",
    gmpFa: "برای تولید CTGTP غیرحداقل‌دستکاری‌شده، مجوز تولیدکننده و انطباق با GMP اختصاصی HSA لازم است.",
    gmpEn: "Manufacture of non-minimally manipulated CTGTP requires a manufacturer’s licence and compliance with HSA-specific GMP.",
    marketFa: "Class 1: اعلان محصول و پذیرش HSA؛ Class 2: ثبت محصول پیش از عرضه.",
    marketEn: "Class 1: product notification accepted by HSA; Class 2: product registration before supply.",
    caveatFa: "طبقه‌بندی Class 1/2 بر اساس دستکاری، کاربرد همولوگ و ترکیب با دستگاه/محصول درمانی است.",
    caveatEn: "Class 1/2 classification depends on manipulation, homologous use and combination with devices or therapeutic products.",
    refs: [["HSA — CTGTP regulatory overview (updated Oct 2026)", "https://www.hsa.gov.sg/ctgtp/overview/regulatory-overview/"], ["HSA — CTA/CTN", "https://www.hsa.gov.sg/other-regulations/clinical-trials/application/apply-cta-ctn/"], ["HSA — manufacturer licensing and GMP", "https://www.hsa.gov.sg/ctgtp/manufacturing-import-wholesale/dealers-licence/overview/"]]
  },
  {
    id: "china", regionFa: "چین", regionEn: "China",
    trialFa: "Drug Clinical Trial Application نزد CDE/NMPA؛ طبق مقررات، تصمیم در بازه ۶۰ روز و در نبود اعلام مخالفت، deemed approved با شرایط قانونی.",
    trialEn: "Drug Clinical Trial Application to CDE/NMPA; regulations provide a 60-day decision window and deemed approval absent notice, subject to statutory conditions.",
    gmpFa: "GMP از طریق بازرسی و نظارت بر انطباق تولیدکننده؛ NMPA از ۲۰۱۹ گواهی GMP دارویی صادر نمی‌کند.",
    gmpEn: "GMP compliance is overseen through inspections and supervision; NMPA no longer issues drug GMP certificates since 2019.",
    marketFa: "ثبت دارو و مجوز بازاریابی از مسیر NMPA پس از ارزیابی کیفیت، ایمنی و اثربخشی.",
    marketEn: "Drug registration and NMPA marketing authorisation after quality, safety and efficacy review.",
    caveatFa: "ثبت کارآزمایی، تأیید ضمنی درخواست مطالعه و مجوز عرضه سه وضعیت متفاوت‌اند.",
    caveatEn: "Trial registration, deemed approval of a trial application and marketing authorisation are three different states.",
    refs: [["NMPA — Provisions for Drug Registration", "https://english.nmpa.gov.cn/2022-06/30/c_785628_3.htm"], ["NMPA — GMP certificate explanatory note (2026)", "https://english.nmpa.gov.cn/2026-07/31/c_1201479.htm"]]
  },
  {
    id: "iran", regionFa: "ایران", regionEn: "Iran",
    trialFa: "مجوز اخلاق و مجوز اجرای کارآزمایی از مراجع ذی‌صلاح باید جداگانه احراز شود؛ ثبت در IRCT به‌تنهایی مجوز اجرا نیست.",
    trialEn: "Ethics approval and permission to conduct the trial must be verified separately; IRCT registration alone is not trial authorisation.",
    gmpFa: "مجوزهای مرکز/تولید، دامنه GMP و الزامات واردات و ساخت باید مستقیماً از IFDA استعلام و با سند جاری تطبیق داده شوند.",
    gmpEn: "Facility/manufacturing licences, GMP scope and import/manufacturing requirements must be confirmed directly with IFDA against current documents.",
    marketFa: "ثبت فرآورده و مجوز عرضه باید برای محصول و کاربرد مشخص از IFDA احراز شود.",
    marketEn: "Product registration and market-supply authorisation must be verified with IFDA for the specific product and intended use.",
    caveatFa: "متن تجمیعی و نسخه جاری مسیرهای اختصاصی CGT در منابع عمومی این مدخل به‌طور کامل راستی‌آزمایی نشده؛ وضعیت را قطعی فرض نکنید.",
    caveatEn: "A complete current consolidated CGT pathway was not independently verified in public sources for this entry; do not treat the pathway as confirmed.",
    refs: [["IFDA official portal", "https://www.fda.gov.ir/"], ["IFDA official announcement (Apr 2024)", "https://t.me/IFDAnews/9068"]]
  }
];

const labels = {
  region: ["حوزه قضایی", "Jurisdiction"],
  trial: ["کارآزمایی و مجوز مطالعه", "Clinical trial / CTA"],
  gmp: ["تولید و GMP", "Manufacturing / GMP"],
  market: ["عرضه و مجوز محصول", "Marketing / product authorisation"],
  caveat: ["نکته و محدودیت مهم", "Key caveat"]
};

export default function RegulatoryPathwayMatrix({ lang }: { lang: string }) {
  const fa = lang === "fa";
  const t = (key: keyof typeof labels) => labels[key][fa ? 0 : 1];
  return (
    <section className="intel-record" aria-labelledby="regulatory-matrix-title" style={{ marginBottom: 24 }}>
      <p className="eyebrow">GLOBAL REGULATORY COMPARISON · EDITORIAL SNAPSHOT 26 DEC 2026</p>
      <h2 id="regulatory-matrix-title">{fa ? "ماتریس مقایسه مسیرهای نظارتی کشورها" : "Comparative matrix of national regulatory pathways"}</h2>
      <p>{fa ? "این ماتریس نقشه راه اولیه برای مقایسه است، نه تصمیم حقوقی یا تأیید صلاحیت محصول. مسیر دقیق با طبقه‌بندی محصول، نوع سلول/وکتور، میزان دستکاری، کاربرد، مرحله توسعه و محل ساخت تغییر می‌کند. برای تصمیم عملیاتی، سند جاری مرجع را باز کنید و دامنه آن را بررسی کنید." : "This matrix is an initial comparison map, not a legal determination or product qualification. The exact route depends on product classification, cell/vector type, degree of manipulation, intended use, development stage and manufacturing location. For operational decisions, open the current regulator document and verify its scope."}</p>
      <div style={{ overflowX: "auto", marginTop: 16, WebkitOverflowScrolling: "touch" }}>
        <table style={{ width: "100%", minWidth: 1050, borderCollapse: "collapse", fontSize: 13, textAlign: fa ? "right" : "left" }}>
          <thead>
            <tr>{(["region", "trial", "gmp", "market", "caveat"] as const).map((key) => <th key={key} scope="col" style={{ padding: 12, borderBottom: "2px solid var(--intel-border, #d8dee8)", background: "var(--intel-card, #fff)", verticalAlign: "top" }}>{t(key)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => <tr key={row.id}>
              <th scope="row" style={{ padding: 12, borderBottom: "1px solid var(--intel-border, #d8dee8)", verticalAlign: "top", whiteSpace: "nowrap" }}>{fa ? row.regionFa : row.regionEn}</th>
              <td style={{ padding: 12, borderBottom: "1px solid var(--intel-border, #d8dee8)", verticalAlign: "top", minWidth: 220 }}>{fa ? row.trialFa : row.trialEn}</td>
              <td style={{ padding: 12, borderBottom: "1px solid var(--intel-border, #d8dee8)", verticalAlign: "top", minWidth: 220 }}>{fa ? row.gmpFa : row.gmpEn}</td>
              <td style={{ padding: 12, borderBottom: "1px solid var(--intel-border, #d8dee8)", verticalAlign: "top", minWidth: 220 }}>{fa ? row.marketFa : row.marketEn}</td>
              <td style={{ padding: 12, borderBottom: "1px solid var(--intel-border, #d8dee8)", verticalAlign: "top", minWidth: 230 }}>{fa ? row.caveatFa : row.caveatEn}<ul style={{ margin: "8px 0 0", paddingInlineStart: 18 }}>{row.refs.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a></li>)}</ul></td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <p className="intel-disclaimer" style={{ marginTop: 12 }}>{fa ? "تاریخ بازبینی تحریریه: ۲۶ دسامبر ۲۰۲۶. تاریخ آخرین اصلاح هر سند در صفحه مرجع کنترل شود. «نامشخص/نیازمند استعلام» به معنی نبود الزام نیست." : "Editorial review date: 26 December 2026. Check each source page for its latest revision date. “Unverified / confirm with regulator” does not mean no requirement exists."}</p>
    </section>
  );
}
