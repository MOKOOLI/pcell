type Props = { lang: "fa" | "en" };

export default function PotencyAssuranceVector({ lang }: Props) {
  const fa = lang === "fa";
  const labels = fa
    ? ["طراحی فرایند", "کنترل فرایند", "کنترل مواد", "آزمون حین فرایند", "آزمون رهایش بچ"]
    : ["PROCESS DESIGN", "PROCESS CONTROLS", "MATERIAL CONTROLS", "IN-PROCESS TESTING", "LOT-RELEASE ASSAYS"];

  return (
    <figure className="potency-vector-figure">
      <svg className="science-vector potency-vector" viewBox="0 0 760 340" role="img" aria-labelledby="potency-vector-title potency-vector-desc">
        <title id="potency-vector-title">{fa ? "چرخه یکپارچه تضمین قدرت زیستی" : "Integrated potency assurance lifecycle"}</title>
        <desc id="potency-vector-desc">{fa ? "پنج لایه طراحی و کنترل فرایند، کنترل مواد، آزمون حین فرایند و آزمون رهایش به فعالیت زیستی محصول متصل هستند." : "Five labelled layers—process design, process controls, material controls, in-process testing and lot-release assays—connect to product potency."}</desc>
        <defs>
          <linearGradient id="potency-cell-gradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity=".24" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <path d="M140 175 C205 55 555 55 620 175 C555 295 205 295 140 175Z" data-vector-stroke opacity=".24" />
        <path d="M380 175 L380 55 M380 175 L210 125 M380 175 L550 125 M380 175 L210 235 M380 175 L550 235" data-vector-stroke strokeDasharray="5 7" opacity=".65" />
        <circle cx="380" cy="175" r="67" fill="url(#potency-cell-gradient)" stroke="#0d9488" strokeWidth="2.5" />
        <circle cx="380" cy="175" r="37" data-vector-fill />
        <circle cx="365" cy="163" r="9" data-vector-accent />
        <circle cx="397" cy="187" r="7" data-vector-accent />
        <path d="M350 196 C365 176 390 174 410 154" data-vector-stroke />
        <text x="380" y="221" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700">{fa ? "فعالیت زیستی محصول" : "PRODUCT POTENCY"}</text>

        <g data-vector-pulse><circle cx="380" cy="55" r="22" data-vector-accent /><path d="M370 55h20M380 45v20" data-vector-stroke /></g>
        <g><circle cx="210" cy="125" r="22" data-vector-accent /><path d="M199 125h22M210 114v22" data-vector-stroke /></g>
        <g><circle cx="550" cy="125" r="22" data-vector-accent /><path d="M539 125h22M550 114v22" data-vector-stroke /></g>
        <g><circle cx="210" cy="235" r="22" data-vector-accent /><path d="M199 235h22M210 224v22" data-vector-stroke /></g>
        <g><circle cx="550" cy="235" r="22" data-vector-accent /><path d="M539 235h22M550 224v22" data-vector-stroke /></g>

        <g fill="currentColor" fontSize="11" fontWeight="700" textAnchor="middle">
          <text x="380" y="19">{labels[0]}</text>
          <text x="210" y="91">{labels[1]}</text>
          <text x="550" y="91">{labels[2]}</text>
          <text x="210" y="282">{labels[3]}</text>
          <text x="550" y="282">{labels[4]}</text>
        </g>
      </svg>
      <figcaption>{fa ? "مدل مفهومی: پنج لایه کنترل باید به ویژگی‌های عملکردی و ریسک‌های اختصاصی محصول متصل باشند." : "Conceptual model: five control layers should connect to product-specific functional attributes and risks."}</figcaption>
    </figure>
  );
}
