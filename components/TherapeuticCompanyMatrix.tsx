"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type TrialRecord = {
  id: number;
  title_en: string;
  original_url: string;
  external_id?: string | null;
  trial_phase?: string | null;
  conditions?: string[] | null;
};
type MatrixCell = { technology: string; records: TrialRecord[] };
type MatrixRow = { company: string; cells: MatrixCell[] };
type Props = { rows: MatrixRow[]; technologies: string[]; lang: "fa" | "en" };

const companySlug = (name: string) => encodeURIComponent(name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));

export default function TherapeuticCompanyMatrix({ rows, technologies, lang }: Props) {
  const fa = lang === "fa";
  const [technology, setTechnology] = useState("all");
  const [indication, setIndication] = useState("");
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const filtered = useMemo(() => rows.map((row) => ({
    ...row,
    cells: row.cells.map((cell) => ({
      ...cell,
      records: cell.records.filter((record) => !indication.trim() ||
        (record.conditions ?? []).some((condition) => condition.toLocaleLowerCase().includes(indication.trim().toLocaleLowerCase()))),
    })),
  })).map((row) => ({
    ...row,
    cells: technology === "all" ? row.cells : row.cells.filter((cell) => cell.technology === technology),
  })).filter((row) => row.cells.some((cell) => cell.records.length > 0))
    .sort((a, b) => b.cells.reduce((sum, cell) => sum + cell.records.length, 0) - a.cells.reduce((sum, cell) => sum + cell.records.length, 0)), [rows, technology, indication]);
  const totalRecords = filtered.reduce((sum, row) => sum + row.cells.reduce((cellSum, cell) => cellSum + cell.records.length, 0), 0);

  return <section style={{ margin: "18px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.48)" }}>
    <div className="intel-section-head" style={{ marginBottom: 12 }}>
      <div><p className="eyebrow">THERAPEUTIC COMPANY MATRIX</p><h2>{fa ? "ماتریس رقابتی شرکت‌ها بر اساس فناوری" : "Therapeutic company matrix"}</h2></div>
      <span>{fa ? "حداکثر ۳۰ حامی دارای رکورد فناوری صریح" : "Up to 30 sponsors with explicit modality-tagged records"}</span>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: 10, marginBottom: 12 }}>
      <label style={{ display: "grid", gap: 5, color: "#aebfc8", fontSize: ".7rem" }}>
        {fa ? "فناوری درمانی" : "Therapeutic modality"}
        <select value={technology} onChange={(event) => setTechnology(event.target.value)} style={{ minWidth: 150, border: "1px solid rgba(120,170,190,.25)", borderRadius: 8, padding: "8px 10px", background: "#102b38", color: "#e5f1f4" }}>
          <option value="all">{fa ? "همه فناوری‌ها" : "All modalities"}</option>
          {technologies.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}
        </select>
      </label>
      <label style={{ display: "grid", gap: 5, color: "#aebfc8", fontSize: ".7rem" }}>
        {fa ? "فیلتر اندیکاسیون" : "Filter by indication"}
        <input value={indication} onChange={(event) => setIndication(event.target.value)} placeholder={fa ? "مثلاً lymphoma یا leukemia" : "e.g. lymphoma or leukemia"} style={{ minWidth: 220, border: "1px solid rgba(120,170,190,.25)", borderRadius: 8, padding: "8px 10px", background: "#102b38", color: "#e5f1f4" }} />
      </label>
      <span aria-live="polite" style={{ color: "#91a8b5", fontSize: ".68rem" }}>{number.format(filtered.length)} {fa ? "حامی" : "sponsors"} · {number.format(totalRecords)} {fa ? "رکورد منطبق" : "matching records"}</span>
      {(technology !== "all" || indication) && <button type="button" onClick={() => { setTechnology("all"); setIndication(""); }} style={{ border: "1px solid rgba(88,224,194,.25)", borderRadius: 8, padding: "8px 10px", color: "#78d8c6", background: "transparent", cursor: "pointer" }}>{fa ? "پاک‌کردن فیلترها" : "Clear filters"}</button>}
    </div>
    {filtered.length === 0 ? <div className="intel-empty">{fa ? "با فیلترهای انتخاب‌شده رکوردی پیدا نشد." : "No records match the selected filters."}</div> : <div className="intel-table-wrap">
      <table className="intel-table">
        <thead><tr><th>{fa ? "حامی اصلی ثبت‌شده" : "Recorded lead sponsor"}</th>{filtered[0].cells.map((cell) => <th key={cell.technology}>{cell.technology.toUpperCase()}</th>)}</tr></thead>
        <tbody>{filtered.map((row) => <tr key={row.company}>
          <th scope="row"><Link href={`/${lang}/companies/${companySlug(row.company)}`} style={{ color: "#dce9ed", textDecoration: "underline", textDecorationColor: "rgba(88,224,194,.45)", textUnderlineOffset: 3 }}>{row.company}</Link></th>
          {row.cells.map((cell) => <td key={cell.technology}>
            {cell.records.length === 0 ? <span style={{ color: "#8199a6" }}>—</span> : <details>
              <summary style={{ cursor: "pointer", color: "#58e0c2", fontWeight: 700 }}>{number.format(cell.records.length)}</summary>
              <div style={{ minWidth: 190, maxWidth: 320, whiteSpace: "normal", padding: "8px 0", display: "grid", gap: 7 }}>
                {cell.records.slice(0, 8).map((study) => <div key={study.id}>
                  <a href={study.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#dce9ed", fontSize: ".7rem" }}>{study.title_en || study.external_id}</a>
                  <small style={{ display: "block", color: "#91a8b5" }}>{study.external_id || "Registry ID not reported"} · {study.trial_phase || (fa ? "فاز نامشخص" : "Phase not reported")}</small>
                </div>)}
                {cell.records.length > 8 && <small style={{ color: "#91a8b5" }}>{fa ? "و " : "and "}{number.format(cell.records.length - 8)} {fa ? "رکورد دیگر" : "more records"}</small>}
              </div>
            </details>}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    <p className="intel-disclaimer">{fa
      ? "ماتریس فقط برچسب‌های صریح tech: در زیرمجموعه رکوردهای بارگذاری‌شده را می‌شمارد. نام حامی از فیلد Lead Sponsor رجیستری می‌آید و اثبات‌کننده مالکیت محصول یا توسعه‌دهنده فناوری نیست. نبود عدد به معنی نبود فعالیت نیست؛ پوشش جست‌وجو محدود است."
      : "The matrix counts only explicit tech: tags in the loaded trial subset. Sponsor names come from the registry's Lead Sponsor field and do not establish product ownership or technology development. A blank cell does not mean no activity; search coverage is limited."}</p>
  </section>;
}
