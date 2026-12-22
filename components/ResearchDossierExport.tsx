"use client";

import { useEffect, useState } from "react";

type Artifact = { id: string; label: string; storageKey: string; value: unknown | null };
type Props = { fa: boolean };

const sources = [
  { id: "quality", storageKey: "pcell:research-quality-gate:v1", en: "Research quality checklist", fa: "چک‌لیست کیفیت پژوهش" },
  { id: "protocol", storageKey: "pcell:research-protocol-draft:v1", en: "Research protocol draft", fa: "پیش‌نویس پروتکل پژوهش" },
  { id: "assays", storageKey: "pcell:cgt-assay-validation-plan:v1", en: "Assay validation plan", fa: "برنامه اعتبارسنجی آزمون‌ها" },
  { id: "readiness", storageKey: "pcell:translation-readiness:v1", en: "Preclinical-to-clinical assessment", fa: "ارزیابی پیش‌بالینی تا بالینی" },
] as const;

function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

export default function ResearchDossierExport({ fa }: Props) {
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [loaded, setLoaded] = useState(false);

  function refresh() {
    const next = sources.map((source) => {
      let value: unknown | null = null;
      try {
        const raw = window.localStorage.getItem(source.storageKey);
        if (raw) value = JSON.parse(raw);
      } catch { value = null; }
      return { id: source.id, label: fa ? source.fa : source.en, storageKey: source.storageKey, value };
    });
    setArtifacts(next);
    setLoaded(true);
  }

  useEffect(() => { refresh(); }, [fa]);

  const payload = {
    product: "PCELL Research Development & Validation Hub",
    exportedAt: new Date().toISOString(),
    storage: "Browser-local only; no server or database transfer.",
    artifacts: artifacts.map(({ id, label, storageKey, value }) => ({ id, label, storageKey, saved: value !== null, data: value })),
  };

  function downloadJson() {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "pcell-research-dossier.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printDossier() {
    const title = fa ? "پرونده پژوهشی PCELL" : "PCELL Research Dossier";
    const subtitle = fa
      ? "خروجی محلی ابزارهای توسعه و اعتبارسنجی پژوهش"
      : "Local export from the research development and validation tools";
    const renderValue = (value: unknown): string => {
      if (value === null || value === undefined) return `<p class="empty">${fa ? "اطلاعاتی ثبت نشده است." : "No information recorded."}</p>`;
      if (Array.isArray(value)) return value.length
        ? `<ol>${value.map((item) => `<li>${renderValue(item)}</li>`).join("")}</ol>`
        : `<p class="empty">${fa ? "فهرست خالی است." : "No items recorded."}</p>`;
      if (typeof value === "object") return `<dl>${Object.entries(value as Record<string, unknown>).map(([key, item]) => {
        const label = key.replace(/([A-Z])/g, " $1").replace(/[_-]+/g, " ").trim();
        return `<div><dt>${escapeHtml(label)}</dt><dd>${renderValue(item)}</dd></div>`;
      }).join("")}</dl>`;
      return `<p>${escapeHtml(String(value))}</p>`;
    };
    const sections = payload.artifacts.map((artifact) => `<section><h2>${escapeHtml(artifact.label)}</h2>${artifact.saved ? renderValue(artifact.data) : `<p class="empty">${fa ? "داده ذخیره‌شده‌ای برای این ابزار یافت نشد." : "No saved data was found for this tool."}</p>`}</section>`).join("");
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html lang="${fa ? "fa" : "en"}" dir="${fa ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>
      @page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172b38;line-height:1.75;margin:0}
      h1{font-size:24px;margin:0 0 6px}h2{font-size:17px;margin:0 0 12px;color:#075e5a}p{margin:0 0 8px;overflow-wrap:anywhere}
      section{border:1px solid #d9e3e8;border-radius:10px;padding:16px;margin:18px 0;break-inside:avoid}
      dl{margin:0}dl>div{display:grid;grid-template-columns:minmax(120px,28%) 1fr;gap:12px;padding:8px 0;border-top:1px solid #e7edf0;break-inside:avoid}
      dt{font-weight:700;color:#425968}dd{margin:0;min-width:0}ol{padding-inline-start:22px}li{padding:3px 0}
      .empty,.note{color:#687b86;font-size:12px}.note{border-top:1px solid #d9e3e8;padding-top:12px;margin-top:22px}
      @media print{section{background:#fff}}
    </style></head><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p><p class="note">${escapeHtml(new Date(payload.exportedAt).toLocaleString(fa ? "fa-IR" : "en-US"))}</p>${sections}<div class="note">${fa ? "این خروجی صرفاً شامل اطلاعات ذخیره‌شده در مرورگر فعلی است." : "This export includes only information stored in the current browser."}</div></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 250);
  }

  const savedCount = artifacts.filter((item) => item.value !== null).length;

  return <section className="module-card" aria-labelledby="research-dossier-title">
    <div className="module-card-top"><span className="module-icon">⇩</span><span className="module-number">LOCAL EXPORT</span></div>
    <h2 id="research-dossier-title">{fa ? "خروجی یکپارچه پرونده پژوهش" : "Export a unified research dossier"}</h2>
    <p>{fa ? "اطلاعات چهار ابزار این هاب را از حافظه همین مرورگر گردآوری و به‌صورت فایل JSON یا نسخه قابل چاپ ذخیره کنید. هیچ داده‌ای به سرور ارسال نمی‌شود." : "Collect the four tools’ saved entries from this browser and export a JSON archive or a print-ready dossier. Nothing is sent to a server."}</p>
    <p><strong>{loaded ? `${savedCount} / 4` : "—"}</strong> {fa ? "ابزار دارای داده ذخیره‌شده" : "tools with saved data"}</p>
    <ul>{artifacts.map((item) => <li key={item.id}>{item.label}: {item.value === null ? (fa ? "داده ذخیره‌شده‌ای یافت نشد" : "No saved data found") : (fa ? "ذخیره‌شده در مرورگر" : "Saved in this browser")}</li>)}</ul>
    <div className="hero-actions">
      <button type="button" className="primary-cta" onClick={refresh}>{fa ? "به‌روزرسانی وضعیت" : "Refresh status"}</button>
      <button type="button" className="secondary-cta" onClick={downloadJson} disabled={!loaded || savedCount === 0}>{fa ? "دریافت پرونده JSON" : "Download JSON dossier"}</button>
      <button type="button" className="secondary-cta" onClick={printDossier} disabled={!loaded || savedCount === 0}>{fa ? "چاپ / ذخیره PDF" : "Print / Save as PDF"}</button>
    </div>
    <small>{fa ? "برای حفظ حریم خصوصی، فایل خروجی را در فضای امن نگهداری کنید. تکمیل فرم‌ها به معنی تأیید علمی یا مجوز بالینی نیست." : "Store exported files securely. Completing these forms does not constitute scientific validation or clinical authorization."}</small>
  </section>;
}
