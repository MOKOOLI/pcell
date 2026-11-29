import { notFound } from "next/navigation";
import Link from "next/link";
import { getItems } from "@/lib/db";
import { langs, t, Lang } from "@/lib/i18n";

export const revalidate = 600;
const types = ["clinical_trial", "patent", "journal", "company", "news"] as const;

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const L = t[lang as Lang];
  return { title: L.site, description: L.tagline,
    alternates: { languages: { fa: "/fa", en: "/en" } } };
}

export default async function Home({ params, searchParams }: {
  params: Promise<{ lang: string }>; searchParams: Promise<{ type?: string }> }) {
  const { lang } = await params;
  const { type } = await searchParams;
  if (!langs.includes(lang as Lang)) notFound();
  const l = lang as Lang, L = t[l], fa = l === "fa";
  const active = types.includes(type as any) ? type : undefined;
  const items = await getItems(active);
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });

  return (
    <div className="wrap" dir={fa ? "rtl" : "ltr"} lang={l}>
      <header>
        <div><h1>{L.site}</h1><p className="tag">{L.tagline}</p></div>
        <Link className="sw" href={`/${fa ? "en" : "fa"}`}>{L.switch}</Link>
      </header>
      <nav>
        <Link href={`/${l}`} className={!active ? "on" : ""}>{L.all}</Link>
        {types.map((k) => (
          <Link key={k} href={`/${l}?type=${k}`} className={active === k ? "on" : ""}>{L[k]}</Link>
        ))}
        <Link href={`/${l}/companies`}>{fa?"هوش شرکت‌ها":"Company Intelligence"}</Link>
        <Link href={`/${l}/pipeline`}>{fa?"خط توسعه بالینی":"Clinical Pipeline"}</Link>
      </nav>
      {items.length === 0 && <p>{L.empty}</p>}
      {items.map((i) => {
        const title = fa && i.title_fa ? i.title_fa : i.title_en;
        const sum = fa && i.summary_fa ? i.summary_fa : i.summary_en;
        return (
          <article key={i.id}>
            <h2><a href={i.original_url} target="_blank" rel="noopener noreferrer">{title}</a></h2>
            <div className="meta">
              <span className="badge">{L[i.source_type as keyof typeof L] as string}</span>
              {i.source_name && <span>{L.source}: {i.source_name}</span>}
              {i.trial_phase && <span>{L.phase}: {i.trial_phase}</span>}
              {i.published_at && <span>{fmt.format(new Date(i.published_at))}</span>}
            </div>
            {sum && <p>{sum.length > 320 ? sum.slice(0, 320) + "…" : sum}</p>}
          </article>
        );
      })}
      {fa && <footer>{L.rest}</footer>}
    </div>
  );
}
