"use client";

type Lang = "fa" | "en";
type VisualKey = "cell" | "vector" | "evidence" | "pipeline";

const VISUALS: Record<VisualKey, { src: string; titleFa: string; titleEn: string; altFa: string; altEn: string; noteFa: string; noteEn: string }> = {
  cell: {
    src: "/science/cell-therapy.svg",
    titleFa: "مهندسی سلول‌های درمانی",
    titleEn: "Engineered cell therapy",
    altFa: "تصویر مفهومی تعامل سلول T مهندسی‌شده با سلول هدف",
    altEn: "Conceptual illustration of an engineered T cell engaging a target cell",
    noteFa: "نمای مفهومی فناوری‌های سلولی؛ نه تصویر بیمار یا نتیجه درمان.",
    noteEn: "Conceptual cell-therapy illustration, not patient imagery or a treatment outcome.",
  },
  vector: {
    src: "/science/viral-vector.svg",
    titleFa: "ناقل‌ها و انتقال ژن",
    titleEn: "Vectors and gene delivery",
    altFa: "تصویر مفهومی ناقل ویروسی و محموله ژنتیکی",
    altEn: "Conceptual viral-vector and genetic-payload illustration",
    noteFa: "نمای شماتیک فناوری انتقال ژن؛ نه داده بالینی.",
    noteEn: "Schematic gene-delivery visual, not clinical data.",
  },
  evidence: {
    src: "/science/knowledge-network.svg",
    titleFa: "شبکه دانش و شواهد",
    titleEn: "Connected evidence network",
    altFa: "گراف مفهومی ارتباط مقالات، ژن‌ها، بیماری‌ها و کارآزمایی‌ها",
    altEn: "Conceptual graph linking publications, genes, diseases and trials",
    noteFa: "ارتباطات تصویری مفهومی‌اند و جایگزین پیوندهای داده‌ای مستند نیستند.",
    noteEn: "Conceptual visual links do not replace documented data relationships.",
  },
  pipeline: {
    src: "/science/clinical-radar.svg",
    titleFa: "رادار توسعه بالینی",
    titleEn: "Clinical development radar",
    altFa: "تصویر مفهومی رصد مراحل و سیگنال‌های توسعه بالینی",
    altEn: "Conceptual visual for monitoring clinical development phases and signals",
    noteFa: "نمای مفهومی داشبورد؛ اعداد یا وضعیت زنده را نمایش نمی‌دهد.",
    noteEn: "Conceptual dashboard artwork; it does not display live metrics or status.",
  },
};

export default function ScienceSectionVisuals({ lang, items }: { lang: Lang; items: VisualKey[] }) {
  const fa = lang === "fa";
  return (
    <section className="science-section-visuals" aria-label={fa ? "تصاویر مفهومی علمی" : "Scientific concept illustrations"}>
      {items.map((key) => {
        const item = VISUALS[key];
        return (
          <figure className="science-section-visual" key={key}>
            <img src={item.src} alt={fa ? item.altFa : item.altEn} loading="lazy" decoding="async" />
            <figcaption>
              <strong>{fa ? item.titleFa : item.titleEn}</strong>
              <span>{fa ? item.noteFa : item.noteEn}</span>
            </figcaption>
          </figure>
        );
      })}
    </section>
  );
}
