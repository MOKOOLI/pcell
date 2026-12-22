import type { Metadata } from "next";

type Locale = "fa" | "en";
type Copy = { title: string; description: string };

const sections: Record<string, Record<Locale, Copy>> = {
  literature: {
    fa: { title: "پژوهش‌ها و مقالات سلول‌درمانی و ژن‌درمانی", description: "کاوش مقالات علمی، شواهد پژوهشی و منابع منتشرشده درباره سلول‌درمانی و ژن‌درمانی؛ با توجه به منشأ، تاریخ و محدودیت هر رکورد." },
    en: { title: "Cell & Gene Therapy Research Literature", description: "Explore scientific publications and research evidence across cell and gene therapy, with attention to source provenance, dates and record limitations." }
  },
  evidence: {
    fa: { title: "نقشه شواهد و هوشمندی شرکت‌های سلول‌درمانی", description: "پیوند میان شواهد علمی، کارآزمایی‌های بالینی و فعالیت شرکت‌های حوزه سلول‌درمانی و ژن‌درمانی را بررسی کنید." },
    en: { title: "Cell & Gene Therapy Evidence Map", description: "Explore connections between scientific evidence, clinical trials and company activity across cell and gene therapy." }
  },
  delivery: {
    fa: { title: "هوشمندی انتقال ژن و سامانه‌های رسانش", description: "مرور رویکردهای انتقال ژن، ناقل‌های ویروسی و غیرویروسی و سیگنال‌های پژوهشی مرتبط با درمان‌های سلولی و ژنی." },
    en: { title: "Gene Delivery & Vector Intelligence", description: "Review gene-delivery approaches, viral and non-viral vectors, and research signals relevant to cell and gene therapies." }
  },
  pipeline: {
    fa: { title: "خط توسعه بالینی سلول‌درمانی و ژن‌درمانی", description: "مرور کارآزمایی‌ها، فازهای توسعه، حامیان و وضعیت مطالعات بالینی سلول‌درمانی و ژن‌درمانی." },
    en: { title: "Cell & Gene Therapy Clinical Pipeline", description: "Explore clinical studies, development phases, sponsors and trial status across cell and gene therapy." }
  },
  registries: {
    fa: { title: "رجیستری‌ها و منابع کارآزمایی‌های بالینی", description: "فهرست منابع ثبت مطالعات بالینی و وضعیت دسترسی آن‌ها را با تفکیک منبع، نوع اتصال و محدودیت پوشش بررسی کنید." },
    en: { title: "Clinical Trial Registries & Source Coverage", description: "Review clinical study registries and source accessibility, distinguishing provider type, connection status and coverage limitations." }
  },
  alerts: {
    fa: { title: "پایش تغییرات کارآزمایی‌های بالینی", description: "تغییرات ثبت‌شده در مطالعات بالینی سلول‌درمانی و ژن‌درمانی را همراه با منشأ و زمان ثبت تغییر دنبال کنید." },
    en: { title: "Clinical Trial Change Monitor", description: "Follow recorded changes in cell and gene therapy clinical studies with source provenance and event timing." }
  },
  radar: {
    fa: { title: "رادار سیگنال‌های جهانی سلول‌درمانی", description: "سیگنال‌های پژوهشی، بالینی، صنعتی و رگولاتوری مرتبط با سلول‌درمانی و ژن‌درمانی را در یک نمای اکتشافی دنبال کنید." },
    en: { title: "Global Cell & Gene Therapy Signal Radar", description: "Explore research, clinical, industry and regulatory signals across the cell and gene therapy landscape." }
  },
  briefing: {
    fa: { title: "گزارش روزانه هوشمندی سلول‌درمانی", description: "مرور اولویت‌بندی‌شده تحولات پژوهشی، بالینی و صنعتی حوزه سلول‌درمانی و ژن‌درمانی با تفکیک تاریخ و منشأ." },
    en: { title: "Cell & Gene Therapy Intelligence Briefing", description: "Review prioritized research, clinical and industry developments across cell and gene therapy, with source and date context." }
  },
  companies: {
    fa: { title: "دایرکتوری شرکت‌های سلول‌درمانی و ژن‌درمانی", description: "بررسی شرکت‌ها، فناوری‌ها، محصولات و فعالیت‌های توسعه‌ای در اکوسیستم جهانی سلول‌درمانی و ژن‌درمانی." },
    en: { title: "Cell & Gene Therapy Company Directory", description: "Explore companies, technologies, products and development activity across the global cell and gene therapy ecosystem." }
  },
  funding: {
    fa: { title: "هوشمندی تأمین مالی و گرنت‌های سلول‌درمانی", description: "فراخوان‌های تأمین مالی، سوابق گرنت و سیگنال‌های سرمایه‌گذاری مرتبط با پژوهش و توسعه سلول‌درمانی و ژن‌درمانی را بررسی کنید." },
    en: { title: "Cell & Gene Therapy Funding Intelligence", description: "Explore funding calls, awarded-grant history and investment signals relevant to cell and gene therapy research and development." }
  },
  "competitive-intelligence": {
    fa: { title: "هوشمندی رقابتی و مقایسه خط توسعه", description: "فناوری‌ها، شرکت‌ها، مسیرهای درمانی و نقاط عطف توسعه بالینی را در حوزه سلول‌درمانی و ژن‌درمانی مقایسه کنید." },
    en: { title: "Cell & Gene Therapy Competitive Intelligence", description: "Compare modalities, companies, therapeutic approaches and clinical development milestones across cell and gene therapy." }
  },
  iran: {
    fa: { title: "هوشمندی صنعت سلول‌درمانی و ژن‌درمانی ایران", description: "نمایی ساختاریافته از سازمان‌ها، ظرفیت‌های صنعتی و سیگنال‌های پژوهشی و بالینی مرتبط با اکوسیستم CGT ایران." },
    en: { title: "Iran Cell & Gene Therapy Industry Intelligence", description: "Explore organizations, industry capabilities and research and clinical signals relevant to Iran's cell and gene therapy ecosystem." }
  },
  collaborations: {
    fa: { title: "فرصت‌های همکاری پژوهشی سلول‌درمانی", description: "فرصت‌های همکاری علمی، پژوهشی و صنعتی در حوزه سلول‌درمانی و ژن‌درمانی را مرور کنید." },
    en: { title: "Cell & Gene Therapy Research Collaborations", description: "Explore scientific, research and industry collaboration opportunities in cell and gene therapy." }
  },

  sponsorship: {
    fa: { title: "حمایت علمی و مشارکت‌های PCELL", description: "راه‌های حمایت علمی، همکاری سازمانی و تبلیغات شفاف در پلتفرم هوشمندی سلول‌درمانی و ژن‌درمانی PCELL." },
    en: { title: "PCELL Scientific Sponsorship & Partnerships", description: "Explore scientific sponsorship, institutional partnerships and clearly labelled advertising opportunities with PCELL." }
  },
  newsletter: {
    fa: { title: "خبرنامه هوشمندی سلول‌درمانی و ژن‌درمانی PCELL", description: "دریافت گزیده‌ای از پژوهش‌ها، کارآزمایی‌های بالینی، شرکت‌ها و تحولات رگولاتوری سلول‌درمانی و ژن‌درمانی." },
    en: { title: "PCELL Cell & Gene Therapy Intelligence Newsletter", description: "Subscribe to a focused briefing on cell and gene therapy research, clinical trials, companies and regulatory developments." }
  },
  sources: {
    fa: { title: "پایش منابع و کیفیت اتصال داده‌های PCELL", description: "وضعیت منابع اطلاعاتی، اتصال ارائه‌دهندگان، تازگی داده و محدودیت‌های پوشش پایگاه هوشمندی PCELL را بررسی کنید." },
    en: { title: "PCELL Data Source Health & Coverage", description: "Review source availability, provider connectivity, data freshness and coverage limitations across PCELL intelligence." }
  }
};

export function getSectionMetadata(locale: string, route: string): Metadata {
  if (locale !== "fa" && locale !== "en") return {};
  const copy = sections[route]?.[locale];
  if (!copy) return {};
  const canonical = `/${locale}/${route}`;
  const fa = locale === "fa";
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical, languages: { fa: `/fa/${route}`, en: `/en/${route}` } },
    openGraph: { type: "website", siteName: "PCELL", title: copy.title, description: copy.description, url: `https://gcelltherapy.ir${canonical}`, locale: fa ? "fa_IR" : "en_US" },
    twitter: { card: "summary_large_image", title: copy.title, description: copy.description }
  };
}
