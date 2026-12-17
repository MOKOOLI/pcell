import { notFound } from "next/navigation";
import Link from "next/link";
import MemberAuthPanel from "@/components/MemberAuthPanel";
import { langs, Lang } from "@/lib/i18n";
import "./member-auth.css";

export const dynamic = "force-dynamic";

export default async function MemberAuthPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const current = lang as "fa" | "en";
  return <main className="member-auth-page">
    <header className="member-auth-header"><Link href={`/${current}`}>← PCELL</Link><Link href={`/${current === "fa" ? "en" : "fa"}/auth`}>{current === "fa" ? "English" : "فارسی"}</Link></header>
    <MemberAuthPanel lang={current} />
    <footer className="member-auth-footer">PCELL · Global Cell & Gene Therapy Intelligence</footer>
  </main>;
}
