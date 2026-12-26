"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BiobankResource } from "@/lib/biobank-directory";
import styles from "./GlobalResourceMap.module.css";

type Lang = "fa" | "en";
type Point = { lat: number; lon: number };
type Region = "americas" | "europe" | "mena" | "asia" | "oceania";

const regionLabels: Record<Region, { fa: string; en: string }> = {
  americas: { fa: "قاره آمریکا", en: "Americas" },
  europe: { fa: "اروپا", en: "Europe" },
  mena: { fa: "خاورمیانه", en: "Middle East" },
  asia: { fa: "آسیا", en: "Asia" },
  oceania: { fa: "اقیانوسیه", en: "Oceania" },
};

function getRegion(point: Point): Region {
  if (point.lat < -10 && point.lon > 105) return "oceania";
  if (point.lat >= 10 && point.lat <= 43 && point.lon >= 25 && point.lon <= 65) return "mena";
  if (point.lon >= -15 && point.lon < 45 && point.lat >= 34) return "europe";
  if (point.lon >= 45 || point.lon < -160) return "asia";
  return "americas";
}

// City-level discovery coordinates, not facility entrance coordinates. These are city-level locations, not exact facility pins.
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

// Simplified Natural-Earth-style outlines, transformed with the same globe projection as the pins.
const landShapes: number[][][] = [
  [[75,92],[112,62],[166,53],[205,72],[237,70],[263,94],[251,119],[224,130],[215,158],[190,171],[177,204],[151,217],[139,248],[116,238],[107,209],[83,188],[68,152],[51,130]],
  [[214,232],[245,244],[264,274],[258,312],[278,341],[266,381],[245,422],[224,405],[213,366],[195,333],[196,292],[181,263]],
  [[423,88],[455,69],[498,75],[521,94],[554,89],[579,107],[568,128],[535,132],[516,154],[489,150],[468,132],[438,129]],
  [[462,158],[495,143],[533,154],[559,186],[552,223],[531,253],[518,299],[493,340],[471,316],[460,273],[441,232],[443,191]],
  [[555,87],[597,62],[657,58],[699,75],[747,70],[786,89],[834,91],[872,119],[906,146],[889,174],[851,176],[830,203],[796,194],[777,220],[745,207],[716,224],[690,204],[659,213],[635,187],[607,187],[585,157],[555,145]],
  [[756,236],[789,223],[823,237],[847,264],[836,292],[809,302],[783,286],[763,262]],
  [[878,331],[906,319],[930,336],[923,360],[897,368],[878,352]],
  [[365,52],[385,43],[401,53],[395,68],[375,70]],
];

function project(point: Point, rotation: number) {
  const lat = point.lat * Math.PI / 180;
  const lon = (point.lon + rotation) * Math.PI / 180;
  const depth = Math.cos(lat) * Math.cos(lon);
  return {
    x: 500 + Math.cos(lat) * Math.sin(lon) * 430,
    y: 500 - Math.sin(lat) * 430,
    visible: depth > -0.015,
  };
}

export default function GlobalResourceMap({ resources, lang }: { resources: BiobankResource[]; lang: Lang }) {
  const fa = lang === "fa";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastPinchDistance = useRef<number | null>(null);
  const selected = resources.find((item) => item.id === selectedId) ?? resources[0] ?? null;

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setRotation((value) => (value + 0.22) % 360), 80);
    return () => window.clearInterval(timer);
  }, [paused]);

  const plotted = useMemo(() => resources.flatMap((item) => {
    const point = points[item.id];
    return point ? [{ item, ...project(point, rotation) }] : [];
  }), [resources, rotation]);

  // Nearby city-level records share a compact marker; tapping it cycles through the profiles.
  const markerGroups = useMemo(() => {
    const groups: Array<{ items: typeof plotted; x: number; y: number }> = [];
    const threshold = zoom < 1.45 ? 24 : 10;
    for (const point of plotted.filter((entry) => entry.visible)) {
      const group = groups.find((candidate) => Math.hypot(candidate.x - point.x, candidate.y - point.y) <= threshold);
      if (group) group.items.push(point);
      else groups.push({ items: [point], x: point.x, y: point.y });
    }
    return groups;
  }, [plotted, zoom]);

  const land = useMemo(() => landShapes.map((shape) => shape
    .map(([x, y]) => project({ lon: (x / 1000) * 360 - 180, lat: 90 - (y / 500) * 180 }, rotation))
    .filter((point) => point.visible)
    .map((point) => `${point.x},${point.y}`)
    .join(" ")).filter((shape) => shape.split(" ").length >= 3), [rotation]);

  const counts = useMemo(() => ({
    countries: new Set(resources.map((item) => item.country)).size,
    types: new Set(resources.map((item) => item.kind)).size,
  }), [resources]);

  const title = fa ? "شبکه جهانی بانک‌های زیستی و مراکز سلولی" : "Global biobank & cell therapy network";
  const subtitle = fa
    ? "کرهٔ تعاملی را بچرخانید و مراکز را انتخاب کنید؛ نشانگرها بر اساس موقعیت تقریبی شهرها نمایش داده می‌شوند."
    : "Explore the rotating globe and select a centre. Markers use approximate city-level coordinates.";
  const selectedName = selected ? (fa ? selected.nameFa : selected.name) : "";
  const city = selected ? (fa ? selected.cityFa : selected.city) : "";
  const country = selected ? (fa ? selected.countryFa : selected.country) : "";
  const summary = selected ? (fa ? selected.summaryFa : selected.summary) : "";
  const kind = selected ? (fa ? selected.kindLabelFa : selected.kindLabel) : "";
  const sources = selected?.sources ?? [];
  const focusRegion = (region: Region) => {
    const match = resources.find((item) => {
      const point = points[item.id];
      return point && getRegion(point) === region;
    });
    if (!match) return;
    const point = points[match.id];
    setSelectedId(match.id);
    setRotation((360 - point.lon) % 360);
    setZoom(1.38);
    setPaused(true);
  };

  return (
    <section className={styles.mapSection} aria-label={title} dir={fa ? "rtl" : "ltr"}>
      <div className={styles.heading}>
        <div><p className={styles.kicker}>PCELL · GLOBAL DISCOVERY NETWORK</p><h2>{title}</h2><p>{subtitle}</p></div>
        <div className={styles.stats}>
          <div><strong>{resources.length}</strong><span>{fa ? "مرکز روی نقشه" : "mapped centres"}</span></div>
          <div><strong>{counts.countries}</strong><span>{fa ? "کشور / منطقه" : "countries / regions"}</span></div>
          <div><strong>{counts.types}</strong><span>{fa ? "دسته تخصصی" : "resource types"}</span></div>
        </div>
      </div>

      <div className={styles.mapFrame}>
        <div className={styles.globePanel}>
          <div className={styles.regionShortcuts} aria-label={fa ? "تمرکز روی منطقه" : "Focus a region"}>
            {(Object.keys(regionLabels) as Region[]).map((region) => (
              <button type="button" key={region} onClick={() => focusRegion(region)}>
                {fa ? regionLabels[region].fa : regionLabels[region].en}
              </button>
            ))}
          </div>
          <div className={styles.globeTopline}>
            <span className={styles.liveLabel}><i />{fa ? "نمای تعاملی جهانی" : "GLOBAL EXPLORER"}</span>
            <span className={styles.coord}>{rotation.toFixed(0)}°</span>
          </div>
          <div
            className={styles.globeStage}
            onPointerDown={(event) => {
              if ((event.target as HTMLElement).closest("button")) return;
              pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              setPaused(true);
              event.currentTarget.setPointerCapture(event.pointerId);
              if (pointers.current.size === 2) {
                const [a, b] = Array.from(pointers.current.values());
                lastPinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y);
              }
            }}
            onPointerMove={(event) => {
              if (!pointers.current.has(event.pointerId)) return;
              const previous = pointers.current.get(event.pointerId)!;
              pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              if (pointers.current.size >= 2) {
                const [a, b] = Array.from(pointers.current.values());
                const distance = Math.hypot(a.x - b.x, a.y - b.y);
                if (lastPinchDistance.current && lastPinchDistance.current > 0) {
                  const factor = distance / lastPinchDistance.current;
                  setZoom((value) => Math.min(2.4, Math.max(0.8, value * factor)));
                }
                lastPinchDistance.current = distance;
                return;
              }
              const delta = event.clientX - previous.x;
              setRotation((value) => (value + delta * 0.35 + 360) % 360);
            }}
            onPointerUp={(event) => {
              pointers.current.delete(event.pointerId);
              lastPinchDistance.current = null;
            }}
            onPointerCancel={(event) => {
              pointers.current.delete(event.pointerId);
              lastPinchDistance.current = null;
            }}
            onWheel={(event) => {
              event.preventDefault();
              const direction = event.deltaY < 0 ? 1 : -1;
              setZoom((value) => Math.min(2.4, Math.max(0.8, +(value + direction * 0.12).toFixed(2))));
            }}
            aria-label={fa ? "برای چرخاندن کره، آن را بکشید" : "Drag to rotate the globe"}
          >
            <div className={styles.globeAura} />
            <div className={styles.globe} style={{ transform: `scale(${zoom})` }}>
              <div className={styles.globeTexture} style={{ backgroundPosition: `${(50 + rotation / 360 * 100) % 100}% center` }}>
                <svg className={styles.world} viewBox="0 0 1000 1000" role="img" aria-label={fa ? "نمای شماتیک قاره‌های جهان روی کره" : "Schematic continents on a globe"}>
                  <defs>
                    <clipPath id="globe-clip"><circle cx="500" cy="500" r="430" /></clipPath>
                  </defs>
                  <g clipPath="url(#globe-clip)">
                    <circle cx="500" cy="500" r="430" fill="rgba(13,66,79,.16)" />
                    <g className={styles.graticule}>
                      <ellipse cx="500" cy="500" rx="430" ry="145" />
                      <ellipse cx="500" cy="500" rx="430" ry="285" />
                      <ellipse cx="500" cy="500" rx="145" ry="430" />
                      <ellipse cx="500" cy="500" rx="285" ry="430" />
                      <path d="M70 500H930 M500 70V930" />
                    </g>
                    <g className={styles.continents}>
                      {land.map((shape, index) => <polygon key={index} points={shape} />)}
                    </g>
                  </g>
                </svg>
                <div className={styles.globeShade} />
                <div className={styles.globeGloss} />
                {markerGroups.map((group) => {
                  const activeItem = group.items.find(({ item }) => selected?.id === item.id);
                  const active = Boolean(activeItem);
                  const currentIndex = activeItem ? group.items.indexOf(activeItem) : -1;
                  const nextItem = group.items[(currentIndex + 1) % group.items.length];
                  const label = group.items.map(({ item }) => fa ? item.nameFa : item.name).join("، ");
                  return (
                    <button
                      type="button"
                      key={group.items.map(({ item }) => item.id).join("|")}
                      className={active ? styles.markerActive : styles.marker}
                      style={{ left: `${group.x / 10}%`, top: `${group.y / 10}%` }}
                      onClick={() => setSelectedId(nextItem.item.id)}
                      aria-label={fa
                        ? `${group.items.length > 1 ? `نمایش یکی از ${group.items.length} مرکز نزدیک: ` : "نمایش "}${label}`
                        : `${group.items.length > 1 ? `Cycle through ${group.items.length} nearby centres: ` : "Show "}${label}`}
                      aria-pressed={active}
                      title={label}
                    ><span />{group.items.length > 1 ? <small className={styles.markerCount}>{group.items.length}</small> : null}</button>
                  );
                })}
              </div>
            </div>
            <div className={`${styles.orbit} ${styles.orbitOne}`} />
            <div className={`${styles.orbit} ${styles.orbitTwo}`} />
          </div>
          <div className={styles.globeControls}>
            <button type="button" onClick={() => setPaused((value) => !value)}>{paused ? "▶" : "Ⅱ"} <span>{paused ? (fa ? "ادامه چرخش" : "Resume") : (fa ? "توقف چرخش" : "Pause")}</span></button>
            <div className={styles.zoomControls}><span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label={fa ? "بزرگ‌نمایی کمتر" : "Zoom out"} onClick={() => setZoom((value) => Math.max(.8, +(value - .15).toFixed(2)))}>−</button>
              <button type="button" aria-label={fa ? "بزرگ‌نمایی بیشتر" : "Zoom in"} onClick={() => setZoom((value) => Math.min(2.4, +(value + .15).toFixed(2)))}>+</button>
              <button type="button" aria-label={fa ? "بازنشانی چرخش" : "Reset globe"} onClick={() => { setRotation(0); setZoom(1); setPaused(false); }}>↺</button>
            </div>
          </div>
          <div className={styles.mapLegend}><i />{fa ? "مرکز ثبت‌شده" : "Listed resource"} <i className={styles.legendActive} />{fa ? "مرکز انتخاب‌شده" : "Selected centre"}</div>
        </div>

        <aside className={styles.detail} aria-live="polite">
          {selected ? <>
            <div className={styles.detailTop}><span>{fa ? "پروفایل مرکز" : "CENTRE PROFILE"}</span><span>{fa ? selected.verificationLabelFa : selected.verificationLabel}</span></div>
            <h3 dir="auto">{selectedName}</h3>
            <p className={styles.place} dir="auto">⌖ {city} · {country}</p>
            <span className={styles.kind}>{kind}</span>
            <p className={styles.summary} dir="auto">{summary}</p>
            {selected.accreditation || selected.accreditationFa ? <p className={styles.accreditation}><b>{fa ? "استاندارد ثبت‌شده" : "Listed standard"}:</b> {fa ? selected.accreditationFa : selected.accreditation}</p> : null}
            {selected.caveat || selected.caveatFa ? <p className={styles.caveat}>{fa ? selected.caveatFa : selected.caveat}</p> : null}
            <div className={styles.links}>{sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a>)}</div>
          </> : <p>{fa ? "برای این فیلتر موردی روی نقشه وجود ندارد." : "No mapped resources match these filters."}</p>}
        </aside>
      </div>
      <p className={styles.note}>{fa ? "موقعیت‌ها تقریبی و مبتنی بر شهر معرفی‌شده در پروفایل هستند. تصویر زمین از موزاییک ماهواره‌ای آرشیوی NASA Blue Marble گرفته شده و زنده نیست؛ نشانگرها نیز دادهٔ زنده، موجودی نمونه، پذیرش بیمار یا دسترسی بالینی را نشان نمی‌دهند." : "Locations are approximate city-level references. Earth imagery is an archival NASA Blue Marble satellite mosaic, not live imagery; markers do not represent live telemetry, sample inventory, patient acceptance or clinical access."} <a href="https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/" target="_blank" rel="noopener noreferrer">{fa ? "منبع تصویر: NASA" : "Image credit: NASA"} ↗</a></p>
    </section>
  );
}
