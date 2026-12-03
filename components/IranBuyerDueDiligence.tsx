"use client";

import { useMemo, useState } from "react";

type CheckItem = { id: string; fa: string; en: string; evidenceFa: string; evidenceEn: string };
type CheckGroup = { id: string; fa: string; en: string; items: CheckItem[] };

const groups: CheckGroup[] = [
  {
    id: "regulatory", fa: "مجوزها و انطباق مقرراتی", en: "Regulatory authorization & compliance",
    items: [
      { id: "license", fa: "مجوز معتبر و قابل استعلام برای محصول، سایت و فعالیت موردنظر", en: "Current, verifiable authorization for the relevant product, site and activity", evidenceFa: "شماره مجوز، مرجع صادرکننده، دامنه، تاریخ اعتبار و نام شخصیت حقوقی", evidenceEn: "License number, issuing authority, scope, validity dates and legal entity" },
      { id: "gmp", fa: "گواهی GMP با دامنه دقیق و محل تولید منطبق با قرارداد", en: "GMP certificate whose exact scope and manufacturing site match the proposed work", evidenceFa: "نسخه گواهی و پیوست دامنه؛ استعلام مستقیم از مرجع صادرکننده", evidenceEn: "Certificate and scope annex; verify directly with the issuing authority" },
      { id: "ethics", fa: "مجوز اخلاق و مجوزهای بالینی متناسب با نوع فعالیت", en: "Ethics and clinical permissions appropriate to the proposed activity", evidenceFa: "کد اخلاق، شماره ثبت کارآزمایی و مجوزهای مرتبط؛ در صورت کاربرد", evidenceEn: "Ethics approval, trial registration and relevant permissions, where applicable" }
    ]
  },
  {
    id: "quality", fa: "سیستم کیفیت و کنترل کیفیت", en: "Quality system & quality control",
    items: [
      { id: "qms", fa: "نظام مدیریت کیفیت، کنترل تغییرات، انحرافات و CAPA", en: "Quality management system, change control, deviations and CAPA", evidenceFa: "SOPهای مصوب، نمونه گزارش انحراف و CAPA، سوابق ممیزی", evidenceEn: "Approved SOPs, redacted deviation/CAPA examples and audit records" },
      { id: "assays", fa: "روش‌های اعتبارسنجی‌شده آزمون‌های هویت، خلوص، قدرت و زنده‌مانی", en: "Validated identity, purity, potency and viability assays", evidenceFa: "پروتکل و گزارش اعتبارسنجی، معیار پذیرش و نمونه CoA", evidenceEn: "Validation protocols/reports, acceptance criteria and sample CoA" },
      { id: "micro", fa: "کنترل استریلیتی، مایکوپلاسما، اندوتوکسین و آلودگی‌های مرتبط", en: "Sterility, mycoplasma, endotoxin and relevant contamination controls", evidenceFa: "روش آزمون، آزمایشگاه انجام‌دهنده، حدود پذیرش و نتایج بچ", evidenceEn: "Test methods, testing laboratory, acceptance limits and batch results" },
      { id: "release", fa: "معیارهای آزادسازی بچ و مسئولیت تصمیم نهایی آزادسازی", en: "Batch-release criteria and accountable final release authority", evidenceFa: "مشخصات محصول، پرونده بچ، گواهی آنالیز و امضای مسئول مجاز", evidenceEn: "Product specifications, batch record, certificate of analysis and authorized sign-off" }
    ]
  },
  {
    id: "chain", fa: "ردیابی، اهداکننده و زنجیره سرد", en: "Traceability, donor controls & cold chain",
    items: [
      { id: "donor", fa: "صلاحیت اهداکننده، غربالگری و رضایت آگاهانه، در صورت کاربرد", en: "Donor eligibility, screening and informed consent, where applicable", evidenceFa: "معیارهای پذیرش، سوابق غربالگری و مسیر حفاظت از اطلاعات اهداکننده", evidenceEn: "Eligibility criteria, screening records and donor-data safeguards" },
      { id: "identity", fa: "ردیابی کامل نمونه و زنجیره هویت از دریافت تا مصرف یا امحا", en: "End-to-end sample traceability and chain of identity through use or disposal", evidenceFa: "شناسه یکتا، ثبت تحویل‌گیری، تطبیق هویت و سوابق دسترسی", evidenceEn: "Unique identifiers, custody logs, identity checks and access records" },
      { id: "shipping", fa: "اعتبارسنجی حمل، بسته‌بندی، پایش دما و مدیریت انحراف حمل", en: "Validated shipping, packaging, temperature monitoring and excursion handling", evidenceFa: "گزارش اعتبارسنجی مسیر، دیتالاگر، حدود دما و رویه اقدام اصلاحی", evidenceEn: "Route validation, data logger records, temperature limits and excursion SOP" },
      { id: "storage", fa: "ظرفیت و پایش ذخیره‌سازی و برنامه پشتیبان در قطعی یا خرابی", en: "Storage capacity, monitoring and contingency plans for outages or equipment failure", evidenceFa: "نقشه ظرفیت، آلارم‌ها، برق اضطراری، برنامه بازیابی و سوابق نگهداری", evidenceEn: "Capacity map, alarms, backup power, recovery plan and maintenance records" }
    ]
  },
  {
    id: "clinical", fa: "شواهد بالینی و مسئولیت‌ها", en: "Clinical evidence & accountability",
    items: [
      { id: "evidence", fa: "شواهد بالینی متناسب با اندیکاسیون، جمعیت هدف و محصول مشخص", en: "Clinical evidence matched to the specific indication, population and product", evidenceFa: "پروتکل، نتایج منتشرشده، وضعیت ثبت مطالعه و محدودیت‌های شواهد", evidenceEn: "Protocol, published results, registry status and evidence limitations" },
      { id: "safety", fa: "پایش عوارض، گزارش‌دهی ایمنی و پیگیری بلندمدت در صورت لزوم", en: "Adverse-event monitoring, safety reporting and long-term follow-up where required", evidenceFa: "برنامه فارماکوویژیلانس/پایش ایمنی و مسئولیت‌های قراردادی", evidenceEn: "Safety surveillance plan and contractual allocation of responsibilities" },
      { id: "liability", fa: "مسئولیت محصول، بیمه، محرمانگی و مالکیت داده‌ها", en: "Product liability, insurance, confidentiality and data ownership", evidenceFa: "قرارداد، بیمه‌نامه، توافق‌نامه پردازش داده و بندهای جبران خسارت", evidenceEn: "Contract, insurance, data-processing terms and indemnity clauses" }
    ]
  },
  {
    id: "commercial", fa: "توان عملیاتی و تجاری", en: "Operational & commercial readiness",
    items: [
      { id: "capacity", fa: "ظرفیت واقعی، زمان تحویل، تداوم کسب‌وکار و وابستگی‌های کلیدی", en: "Demonstrated capacity, lead times, business continuity and critical dependencies", evidenceFa: "ظرفیت مستند، برنامه تولید، سوابق تحویل و برنامه تداوم", evidenceEn: "Documented capacity, production plan, delivery history and continuity plan" },
      { id: "subcontract", fa: "افشای پیمانکاران فرعی و محل واقعی انجام هر مرحله", en: "Disclosure of subcontractors and the actual site for each process step", evidenceFa: "نقشه زنجیره تأمین، فهرست پیمانکاران و توافق‌نامه‌های کیفیت", evidenceEn: "Supply-chain map, subcontractor list and quality agreements" },
      { id: "cost", fa: "ساختار قیمت، حداقل سفارش، هزینه آزمون، ضایعات و شرایط پرداخت", en: "Pricing, minimum order, testing, wastage and payment terms", evidenceFa: "پیشنهاد قیمت تفکیکی، SLA، شرایط تغییر سفارش و معیار پذیرش", evidenceEn: "Itemized quotation, SLA, change-order terms and acceptance criteria" }
    ]
  }
];

export default function IranBuyerDueDiligence({ fa }: { fa: boolean }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>(["regulatory", "quality"]);
  const total = useMemo(() => groups.reduce((sum, group) => sum + group.items.length, 0), []);
  const percent = Math.round((checked.length / total) * 100);
  const toggle = (id: string) => setChecked(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  const toggleGroup = (id: string) => setExpanded(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  return <section style={{ margin: "28px 0", border: "1px solid rgba(88,224,194,.24)", borderRadius: 18, padding: "clamp(14px,2.5vw,24px)", background: "linear-gradient(145deg,rgba(13,34,47,.94),rgba(7,17,28,.96))" }}>
    <div className="intel-section-head" style={{ marginBottom: 8 }}>
      <div><p className="eyebrow">B2B BUYER WORKSPACE / DUE DILIGENCE</p><h2>{fa ? "اتاق ارزیابی تأمین‌کننده و شریک" : "Supplier & partner due-diligence workspace"}</h2></div>
      <span>{fa ? "چک‌لیست ارزیابی" : "Buyer checklist"}</span>
    </div>
    <p style={{ color: "#9bb0ba", fontSize: ".76rem", lineHeight: 1.9, margin: "0 0 16px" }}>{fa ? "برای ارزیابی تولیدکننده، آزمایشگاه، مرکز پردازش سلولی یا شریک توسعه محصول طراحی شده است. تیک‌زدن هر مورد فقط یعنی مدرک آن را دریافت و بررسی کرده‌اید؛ نه اینکه انطباق سازمان تأیید شده باشد." : "Designed for evaluating manufacturers, laboratories, cell-processing facilities and product-development partners. Checking an item means its evidence has been collected and reviewed—not that the organization is certified or compliant."}</p>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8, color: "#d8e8ec", fontSize: ".75rem" }}>
      <b>{fa ? "مدارک بررسی‌شده" : "Evidence reviewed"}</b><span>{checked.length.toLocaleString(fa ? "fa-IR" : "en-US")} / {total.toLocaleString(fa ? "fa-IR" : "en-US")} · {percent.toLocaleString(fa ? "fa-IR" : "en-US")}%</span>
    </div>
    <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{ height: 7, borderRadius: 20, background: "rgba(148,163,184,.16)", overflow: "hidden", marginBottom: 15 }}>
      <div style={{ width: percent + "%", height: "100%", background: "linear-gradient(90deg,#1d9c91,#70e0c3)", transition: "width .2s" }} />
    </div>
    <div style={{ display: "grid", gap: 9 }}>
      {groups.map(group => <div key={group.id} style={{ border: "1px solid rgba(148,163,184,.16)", borderRadius: 12, background: "rgba(3,14,24,.46)", overflow: "hidden" }}>
        <button type="button" onClick={() => toggleGroup(group.id)} aria-expanded={expanded.includes(group.id)} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "13px 14px", border: 0, background: "transparent", color: "#e1eef1", textAlign: "start", cursor: "pointer", fontWeight: 700, fontSize: ".8rem" }}>
          <span>{fa ? group.fa : group.en}</span><span style={{ color: "#80d9c8", whiteSpace: "nowrap" }}>{group.items.filter(item => checked.includes(item.id)).length}/{group.items.length}　{expanded.includes(group.id) ? "−" : "+"}</span>
        </button>
        {expanded.includes(group.id) ? <div style={{ padding: "0 14px 12px", display: "grid", gap: 10 }}>
          {group.items.map(item => <label key={item.id} style={{ display: "grid", gridTemplateColumns: "18px minmax(0,1fr)", gap: 9, paddingTop: 10, borderTop: "1px solid rgba(148,163,184,.1)", cursor: "pointer" }}>
            <input type="checkbox" checked={checked.includes(item.id)} onChange={() => toggle(item.id)} style={{ accentColor: "#4ecbb2", marginTop: 3 }} />
            <span>
              <span style={{ display: "block", color: checked.includes(item.id) ? "#9de6d7" : "#dce9ec", fontSize: ".75rem", lineHeight: 1.8 }}>{fa ? item.fa : item.en}</span>
              <span style={{ display: "block", color: "#829ba6", fontSize: ".68rem", lineHeight: 1.8, marginTop: 3 }}>{fa ? "مدرک درخواستی: " + item.evidenceFa : "Evidence to request: " + item.evidenceEn}</span>
            </span>
          </label>)}
        </div> : null}
      </div>)}
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 14 }}>
      <span style={{ color: "#829ba6", fontSize: ".67rem" }}>{fa ? "وضعیت این چک‌لیست فقط در همین نشست مرورگر نگهداری می‌شود." : "Checklist state is held only in this browser session."}</span>
      <button type="button" onClick={() => setChecked([])} style={{ border: "1px solid rgba(148,163,184,.3)", borderRadius: 9, padding: "8px 12px", background: "rgba(148,163,184,.08)", color: "#c5d5da", cursor: "pointer", fontSize: ".7rem" }}>{fa ? "پاک‌کردن تیک‌ها" : "Clear checks"}</button>
    </div>
    <p style={{ color: "#e5bd78", fontSize: ".68rem", lineHeight: 1.9, margin: "14px 0 0" }}>{fa ? "این ابزار راهنمای تجاری برای درخواست و ارزیابی مدارک است؛ جایگزین ممیزی GMP، نظر حقوقی، تأیید IFDA یا ارزیابی مستقل کیفیت نیست. چارچوب‌های منتشرشده ایران به کنترل کیفیت، حمل‌ونقل، برداشت، ذخیره‌سازی و آزادسازی محصول اشاره دارند." : "This is a commercial evidence-request aid, not a GMP audit, legal opinion, IFDA confirmation or independent quality assessment. Published Iranian guidance discusses quality control, transport, harvesting, storage and release of cell-based products."}{" "}<a href="https://pubmed.ncbi.nlm.nih.gov/28846019/" target="_blank" rel="noopener noreferrer" style={{ color: "#8fe4d2" }}>{fa ? "راهنمای ملی ساخت سلول‌درمانی ↗" : "Iranian cell-manufacturing guidance ↗"}</a>{" · "}<a href="https://pubmed.ncbi.nlm.nih.gov/42427427/" target="_blank" rel="noopener noreferrer" style={{ color: "#8fe4d2" }}>{fa ? "مرور روش‌های کنترل کیفیت محصولات سلولی (۲۰۲۶) ↗" : "Cell-product QC methods review (2026) ↗"}</a></p>
  </section>;
}
