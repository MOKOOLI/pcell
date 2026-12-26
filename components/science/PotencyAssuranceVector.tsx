type Props = { lang: "fa" | "en" };

export default function PotencyAssuranceVector({ lang }: Props) {
  const fa = lang === "fa";
  return (
    <figure className="potency-vector-figure">
      <svg className="science-vector potency-vector" viewBox="0 0 760 300" role="img" aria-labelledby="potency-vector-title potency-vector-desc">
        <title id="potency-vector-title">{fa ? "چرخه یکپارچه تضمین قدرت زیستی" : "Integrated potency assurance lifecycle"}</title>
        <desc id="potency-vector-desc">{fa ? "نمایش ارتباط طراحی، کنترل فرایند، کنترل مواد، آزمون حین فرایند و آزمون رهایش با ویژگی‌های عملکردی محصول" : "A conceptual diagram linking design, process controls, material controls, in-process testing and release assays to product function."}</desc>
        <defs>
          <linearGradient id="potency-cell-gradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity=".24" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <path d="M140 150 C205 35 555 35 620 150 C555 265 205 265 140 150Z" data-vector-stroke opacity=".24" />
        <path d="M185 150 C245 72 515 72 575 150 C515 228 245 228 185 150Z" data-vector-stroke opacity=".18" />
        <path d="M380 150 L245 85 M380 150 L515 85 M380 150 L245 215 M380 150 L515 215 M380 150 L380 42" data-vector-stroke strokeDasharray="5 7" opacity=".65" />
        <circle cx="380" cy="150" r="67" fill="url(#potency-cell-gradient)" stroke="#0d9488" strokeWidth="2.5" />
        <circle cx="380" cy="150" r="37" data-vector-fill />
        <circle cx="365" cy="138" r="9" data-vector-accent />
        <circle cx="397" cy="162" r="7" data-vector-accent />
        <path d="M350 171 C365 151 390 149 410 129" data-vector-stroke />
        <g data-vector-pulse><circle cx="380" cy="42" r="23" data-vector-accent /><path d="M370 42h20M380 32v20" data-vector-stroke /></g>
        <g><circle cx="245" cy="85" r="23" data-vector-accent /><path d="M234 85h22M245 74v22" data-vector-stroke /></g>
        <g><circle cx="515" cy="85" r="23" data-vector-accent /><path d="M504 85h22M515 74v22" data-vector-stroke /></g>
        <g><circle cx="245" cy="215" r="23" data-vector-accent /><path d="M234 215h22M245 204v22" data-vector-stroke /></g>
        <g><circle cx="515" cy="215" r="23" data-vector-accent /><path d="M504 215h22M515 204v22" data-vector-stroke /></g>
        <text x="380" y="245" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700">{fa ? "فعالیت زیستی محصول" : "PRODUCT POTENCY"}</text>
      </svg>
      <figcaption>{fa ? "مدل مفهومی: پنج لایه کنترل باید به ویژگی‌های عملکردی و ریسک‌های اختصاصی محصول متصل باشند." : "Conceptual model: five control layers should connect to product-specific functional attributes and risks."}</figcaption>
    </figure>
  );
}
