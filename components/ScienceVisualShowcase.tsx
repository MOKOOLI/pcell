import Link from "next/link";

type Lang = "fa" | "en";

const visuals = [
  {
    href: "molecular",
    image: "/science/cell-therapy.svg",
    en: { title: "Engineered Cell Therapy", text: "Explore engineered immune cells, therapeutic targets and molecular mechanisms.", tag: "CELL ENGINEERING", alt: "Engineered T cell engaging a target cell" },
    fa: { title: "مهندسی سلول‌های درمانی", text: "کاوش سلول‌های ایمنی مهندسی‌شده، اهداف درمانی و سازوکارهای مولکولی.", tag: "مهندسی سلولی", alt: "سلول T مهندسی‌شده در تعامل با سلول هدف" },
  },
  {
    href: "molecular",
    image: "/science/viral-vector.svg",
    en: { title: "Gene Delivery & Vectors", text: "Understand viral-vector architecture and genetic payload delivery systems.", tag: "GENE DELIVERY", alt: "Three-dimensional illustration of a gene therapy viral vector" },
    fa: { title: "انتقال ژن و ناقل‌ها", text: "ساختار ناقل‌های ویروسی و سامانه‌های انتقال محموله ژنتیکی را بررسی کنید.", tag: "انتقال ژن", alt: "تصویر سه‌بعدی شماتیک ناقل ویروسی ژن‌درمانی" },
  },
  {
    href: "evidence",
    image: "/science/knowledge-network.svg",
    en: { title: "Scientific Knowledge Graph", text: "Connect publications, genes, diseases, trials, patents and industry evidence.", tag: "CONNECTED EVIDENCE", alt: "Scientific knowledge graph connecting research and clinical entities" },
    fa: { title: "گراف دانش علمی", text: "مقالات، ژن‌ها، بیماری‌ها، کارآزمایی‌ها، پتنت‌ها و شواهد صنعتی را به هم متصل کنید.", tag: "شواهد پیوسته", alt: "گراف دانش علمی متصل‌کننده پژوهش و داده‌های بالینی" },
  },
  {
    href: "pipeline",
    image: "/science/clinical-radar.svg",
    en: { title: "Clinical Development Radar", text: "Follow development phases, trial activity and emerging clinical signals.", tag: "CLINICAL INTELLIGENCE", alt: "Clinical development intelligence dashboard illustration" },
    fa: { title: "رادار توسعه بالینی", text: "فازهای توسعه، فعالیت کارآزمایی‌ها و سیگنال‌های نوظهور بالینی را دنبال کنید.", tag: "هوشمندی بالینی", alt: "تصویر داشبورد هوشمندی توسعه بالینی" },
  },
] as const;

export default function ScienceVisualShowcase({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  return (
    <section className="science-showcase" aria-labelledby="science-showcase-title">
      <div className="science-showcase-heading">
        <div>
          <span className="science-showcase-eyebrow">GLOBAL CGT LANDSCAPE</span>
          <h2 id="science-showcase-title">{fa ? "جهان سلول‌درمانی و ژن‌درمانی، در یک نگاه" : "The cell & gene therapy landscape, visualized"}</h2>
          <p>{fa ? "از مهندسی سلول و انتقال ژن تا شبکه شواهد و توسعه بالینی؛ چهار نمای مفهومی از اکوسیستمی که PCELL رصد می‌کند." : "From cell engineering and gene delivery to connected evidence and clinical development — four visual windows into the ecosystem PCELL monitors."}</p>
        </div>
        <span className="science-showcase-index">01 / 04</span>
      </div>
      <div className="science-visual-grid">
        {visuals.map((item, index) => {
          const copy = fa ? item.fa : item.en;
          return (
            <Link className="science-visual-card" href={`/${lang}/${item.href}`} key={item.image}>
              <div className="science-visual-art">
                <img src={item.image} alt={copy.alt} loading={index < 2 ? "eager" : "lazy"} decoding="async" />
                <span className="science-visual-number">0{index + 1}</span>
                <span className="science-visual-open" aria-hidden="true">↗</span>
              </div>
              <div className="science-visual-copy">
                <span className="science-visual-tag">{copy.tag}</span>
                <h3>{copy.title}</h3>
                <p>{copy.text}</p>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="science-showcase-note">{fa ? "تصاویر، تصویرسازی‌های مفهومی اختصاصی هستند و داده بالینی، تصویر بیمار یا نتیجه درمان را نمایش نمی‌دهند." : "Original conceptual illustrations — not patient imagery, clinical data or representations of treatment outcomes."}</p>
    </section>
  );
}
