"use client";

import { useMemo, useState } from "react";
import type { BiobankResource } from "@/lib/biobank-directory";
import styles from "./GlobalResourceMap.module.css";

type Lang = "fa" | "en";
type Point = { lat: number; lon: number };

// City-level discovery coordinates, not facility entrance coordinates.
const points: Record<string, Point> = {
  "royan-stem-cell-technology": { lat: 35.69, lon: 51.39 },
  "cleveland-cord-blood-center": { lat: 41.50, lon: -81.69 },
  "andalusia-cord-blood-bank": { lat: 36.72, lon: -4.42 },
  "abu-dhabi-stem-cells-center": { lat: 24.45, lon: 54.37 },
  "qatar-biobank": { lat: 25.29, lon: 51.53 },
  "anthony-nolan-cord-blood-bank": { lat: 52.95, lon: -1.15 },
  "nhs-cord-blood-bank": { lat: 51.45, lon: -2.59 },
  "jose-carreras-cord-blood-bank": { lat: 51.23, lon: 6.77 },
  "dkms-stem-cell-bank": { lat: 51.05, lon: 13.74 },
  "canadian-blood-services-cord-blood-bank": { lat: 45.42, lon: -75.70 },
  "bmdi-cord-blood-bank": { lat: -37.81, lon: 144.96 },
  "ebisc-ipsc-bank": { lat: 52.20, lon: 0.12 },
  "hellenic-cord-blood-bank": { lat: 37.98, lon: 23.73 },
  "cord-blood-bank-ankara": { lat: 39.93, lon: 32.86 },
  "unicatt-cord-blood-bank": { lat: 41.90, lon: 12.50 },
  "basel-cord-blood-bank": { lat: 47.56, lon: 7.59 },
  "sydney-cord-blood-bank": { lat: -33.87, lon: 151.21 },
  "queensland-cord-blood-bank": { lat: -27.47, lon: 153.03 },
  "hong-kong-red-cross-cord-blood-bank": { lat: 22.30, lon: 114.17 },
  "treviso-cord-blood-bank": { lat: 45.67, lon: 12.24 },
  "milano-cord-blood-bank": { lat: 45.46, lon: 9.19 },
  "stemcyte-cord-blood-bank": { lat: 34.09, lon: -117.89 },
  "public-cord-blood-bank-thessaloniki": { lat: 40.64, lon: 22.94 },
  "ottawa-biotherapeutics-manufacturing-center": { lat: 45.42, lon: -75.70 },
  "hong-kong-red-cross-cellular-therapy": { lat: 22.30, lon: 114.17 },
  "prince-of-wales-stem-cell-transplant-lab": { lat: 22.42, lon: 114.21 },
  "minderoo-childrens-cell-therapy-program": { lat: -31.95, lon: 115.86 },
};

function project(point: Point) {
  return { x: ((point.lon + 180) / 360) * 100, y: ((90 - point.lat) / 180) * 100 };
}

export default function GlobalResourceMap({ resources, lang }: { resources: BiobankResource[]; lang: Lang }) {
  const fa = lang === "fa";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = resources.find((item) => item.id === selectedId) ?? resources[0] ?? null;
  const plotted = useMemo(() => resources.flatMap((item) => {
    const point = points[item.id];
    return point ? [{ item, ...project(point) }] : [];
  }), [resources]);
  const counts = useMemo(() => ({
    countries: new Set(resources.map((item) => item.country)).size,
    types: new Set(resources.map((item) => item.kind)).size,
  }), [resources]);

  const title = fa ? "نقشه تعاملی شبکه جهانی" : "Interactive global network map";
  const subtitle = fa
    ? "برای دیدن مشخصات هر مرکز، نشانگر آن را انتخاب کنید. موقعیت‌ها در سطح شهر هستند و نشانی دقیق مرکز محسوب نمی‌شوند."
    : "Select a marker to explore a resource. Pins show approximate city-level locations, not facility entrances.";
  const selectedName = selected ? (fa ? selected.nameFa : selected.name) : "";
  const city = selected ? (fa ? selected.cityFa : selected.city) : "";
  const country = selected ? (fa ? selected.countryFa : selected.country) : "";
  const summary = selected ? (fa ? selected.summaryFa : selected.summary) : "";
  const kind = selected ? (fa ? selected.kindLabelFa : selected.kindLabel) : "";
  const sources = selected?.sources ?? [];

  return (
    <section className={styles.mapSection} aria-label={title} dir={fa ? "rtl" : "ltr"}>
      <div className={styles.heading}>
        <div><p className={styles.kicker}>PCELL · GLOBAL DISCOVERY</p><h2>{title}</h2><p>{subtitle}</p></div>
        <div className={styles.stats}><strong>{resources.length}</strong><span>{fa ? "منبع روی نقشه" : "mapped resources"}</span><strong>{counts.countries}</strong><span>{fa ? "کشور / منطقه" : "countries / regions"}</span></div>
      </div>
      <div className={styles.mapFrame}>
        <div className={styles.mapCanvas} role="group" aria-label={fa ? "نقشه جهان با نشانگرهای مراکز" : "World map with resource markers"}>
          <svg className={styles.world} viewBox="0 0 1000 500" role="img" aria-label={fa ? "نمای شماتیک قاره‌های جهان" : "Schematic world map"}>
            <defs><pattern id="map-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(136,190,202,.12)" strokeWidth="1" /></pattern></defs>
            <rect width="1000" height="500" fill="url(#map-grid)" />
            <g className={styles.graticule}><path d="M0 125H1000 M0 250H1000 M0 375H1000 M250 0V500 M500 0V500 M750 0V500" /></g>
            <g className={styles.continents}>
              <path d="M75 92 112 62 166 53 205 72 237 70 263 94 251 119 224 130 215 158 190 171 177 204 151 217 139 248 116 238 107 209 83 188 68 152 51 130Z" />
              <path d="M214 232 245 244 264 274 258 312 278 341 266 381 245 422 224 405 213 366 195 333 196 292 181 263Z" />
              <path d="M423 88 455 69 498 75 521 94 554 89 579 107 568 128 535 132 516 154 489 150 468 132 438 129Z" />
              <path d="M462 158 495 143 533 154 559 186 552 223 531 253 518 299 493 340 471 316 460 273 441 232 443 191Z" />
              <path d="M555 87 597 62 657 58 699 75 747 70 786 89 834 91 872 119 906 146 889 174 851 176 830 203 796 194 777 220 745 207 716 224 690 204 659 213 635 187 607 187 585 157 555 145Z" />
              <path d="M756 236 789 223 823 237 847 264 836 292 809 302 783 286 763 262Z" />
              <path d="M878 331 906 319 930 336 923 360 897 368 878 352Z" />
              <path d="M365 52 385 43 401 53 395 68 375 70Z" />
            </g>
          </svg>
          {plotted.map(({ item, x, y }) => {
            const active = selected?.id === item.id;
            const label = fa ? item.nameFa : item.name;
            return (
              <button
                type="button"
                key={item.id}
                className={active ? styles.markerActive : styles.marker}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => setSelectedId(item.id)}
                aria-label={fa ? `نمایش ${label}` : `Show ${label}`}
                aria-pressed={active}
                title={label}
              ><span /></button>
            );
          })}
          <div className={styles.mapLegend}><i />{fa ? "مرکز ثبت‌شده" : "Listed resource"} <i className={styles.legendActive} />{fa ? "انتخاب‌شده" : "Selected"}</div>
        </div>
        <aside className={styles.detail} aria-live="polite">
          {selected ? <>
            <div className={styles.detailTop}><span>{fa ? "منبع انتخاب‌شده" : "Selected resource"}</span><span>{fa ? selected.verificationLabelFa : selected.verificationLabel}</span></div>
            <h3 dir="auto">{selectedName}</h3>
            <p className={styles.place} dir="auto">{city} · {country}</p>
            <span className={styles.kind}>{kind}</span>
            <p className={styles.summary} dir="auto">{summary}</p>
            {selected.accreditation || selected.accreditationFa ? <p className={styles.accreditation}><b>{fa ? "استاندارد ثبت‌شده" : "Listed standard"}:</b> {fa ? selected.accreditationFa : selected.accreditation}</p> : null}
            {selected.caveat || selected.caveatFa ? <p className={styles.caveat}>{fa ? selected.caveatFa : selected.caveat}</p> : null}
            <div className={styles.links}>{sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a>)}</div>
          </> : <p>{fa ? "برای این فیلتر موردی روی نقشه وجود ندارد." : "No mapped resources match these filters."}</p>}
        </aside>
      </div>
      <p className={styles.note}>{fa ? "موقعیت‌ها تقریبی و مبتنی بر شهر معرفی‌شده در پروفایل هستند. این نقشه موجودی نمونه، پذیرش بیمار، امکان دسترسی یا صلاحیت بالینی را نشان نمی‌دهد." : "Locations are approximate city-level references. The map does not indicate sample inventory, patient acceptance, access availability or clinical eligibility."}</p>
    </section>
  );
}
