"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Lang = "fa" | "en";

export default function SiteNav({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<number | null>(null);
  const [mobileGroup, setMobileGroup] = useState<number | null>(0);
  const drawerRef = useRef<HTMLElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);

  const groups = [
    {
      label: fa ? "پژوهش و شواهد" : "Research & evidence",
      tone: "violet",
      icon: "✳",
      items: [
        ["cgt", fa ? "مرکز هوشمندی سلول و ژن‌درمانی" : "Cell & Gene Therapy Hub"],
        ["platform", fa ? "پلتفرم یکپارچه هوشمندی PCELL" : "PCELL Intelligence Platform"],
        ["radar", fa ? "رادار زنده جهانی CGT" : "Global CGT Live Radar"],
        ["breakthroughs", fa ? "آخرین دستاوردها و تحولات CGT" : "Latest CGT breakthroughs"],
        ["intelligence", fa ? "هوش جهانی و جست‌وجو" : "Global intelligence"],
        ["literature", fa ? "جست‌وجوی مقالات علمی" : "Scientific literature"],
        ["academy", fa ? "آکادمی و مسیرهای آموزشی" : "Academy & learning paths"],
        ["research-development", fa ? "هاب توسعه و اعتبارسنجی پژوهش" : "Research development & validation hub"],
        ["molecular", fa ? "هوشمندی مولکولی و اهداف درمانی" : "Molecular & target intelligence"],
        ["diseases", fa ? "اطلس بیماری‌ها" : "Disease atlas"],
        ["delivery", fa ? "فناوری‌های انتقال ژن" : "Gene delivery technologies"],
        ["evidence", fa ? "نقشه شواهد" : "Evidence map"],
        ["patents", fa ? "هوشمندی پتنت و فناوری" : "Patent & technology intelligence"],
        ["scientists", fa ? "شبکه پژوهشگران" : "Scientist network"],
        ["organizations", fa ? "اطلس دانشگاه‌ها و مراکز پژوهشی" : "Global organization atlas"],
        ["biobanks", fa ? "شبکه جهانی بانک‌های زیستی و منابع سلولی" : "Global biobank & cell resource network"],
        ["api", fa ? "مرکز توسعه‌دهندگان و API عمومی" : "Developer hub & public API"],
        ["collaborate", fa ? "مرکز همکاری‌های علمی" : "Scientific collaboration hub"],
      ],
    },
    {
      label: fa ? "توسعه بالینی" : "Clinical development",
      tone: "cyan",
      icon: "⌁",
      items: [
        ["atlas", fa ? "اطلس جهانی سلول‌درمانی" : "Global cell therapy atlas"],
        ["registries", fa ? "پوشش رجیستری‌های بین‌المللی" : "International trial registries"],
        ["pipeline", fa ? "خط توسعه بالینی" : "Clinical pipeline"],
        ["trial-intelligence", fa ? "هوش پیامدها و همکاران" : "Outcomes & collaborators"],
        ["alerts", fa ? "پایش تغییرات مطالعات" : "Trial change monitor"],
      ],
    },
    {
      label: fa ? "صنعت و بازار" : "Industry & market",
      tone: "amber",
      icon: "◈",
      items: [
        ["companies", fa ? "شرکت‌ها" : "Companies"],
        ["iran", fa ? "هوشمندی صنعت ایران" : "Iran industry intelligence"],
        ["competitive-intelligence", fa ? "هوشمندی رقابتی خط توسعه" : "Competitive pipeline intelligence"],
        ["products", fa ? "محصولات" : "Products"],
        ["investors", fa ? "پروفایل سرمایه‌گذاران" : "Investor directory"],
        ["investments", fa ? "سرمایه‌گذاری و معاملات" : "Investment & deal radar"],
        ["opportunities", fa ? "فرصت‌های شغلی، تحصیلی و جذب سرمایه" : "Careers, academic & investment opportunities"],
        ["grants", fa ? "رادار فرصت‌های گرنت" : "Grant opportunities"],
        ["funding", fa ? "رادار جهانی تأمین مالی" : "Global funding intelligence"],
        ["industry", fa ? "اکوسیستم صنعت و کسب‌وکار CGT" : "CGT industry & business ecosystem"],
        ["manufacturing", fa ? "تولید، GMP و CMC" : "Manufacturing, GMP & CMC"],
        ["regulatory", fa ? "دانشنامه مقررات و مجوزها" : "Regulatory & licensing guide"],
        ["events", fa ? "رویدادها و نشست‌های زنده" : "Events & live sessions"],
        ["live", fa ? "مرکز کنفرانس ویدئویی" : "Video conference center"],
        ["videos", fa ? "کتابخانه ویدئویی علمی" : "Scientific video library"],
      ],
    },
    {
      label: fa ? "پایش و همکاری" : "Monitoring & partnerships",
      tone: "rose",
      icon: "◉",
      items: [
        ["briefing", fa ? "گزارش روزانه هوشمندی" : "Daily intelligence briefing"],
        ["safety", fa ? "رگولاتوری و ایمنی" : "Regulatory & safety intelligence"],
        ["sources", fa ? "سلامت منابع داده" : "Source health"],
        ["sponsorship", fa ? "اسپانسری و تبلیغات" : "Sponsorship & advertising"],
        ["newsletter", fa ? "خبرنامه تخصصی PCELL" : "PCELL newsletter"],
        ["contact", fa ? "ارتباط با مدیریت PCELL" : "Contact PCELL administration"],
        ["collaborations", fa ? "فرصت‌های همکاری پژوهشی" : "Research collaboration opportunities"],
        ["connect", fa ? "حساب و ارتباطات علمی" : "Member scientific workspace"],
        ["auth", fa ? "ورود / عضویت" : "Sign in / Join"],
      ],
    },
  ] as const;

  const closeMobile = () => setMobileOpen(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const drawer = drawerRef.current;
    const getFocusable = () => Array.from(
      drawer?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [],
    ).filter((element) => element.getClientRects().length > 0);
    getFocusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setOpenGroup(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      menuTriggerRef.current?.focus();
    };
  }, [mobileOpen]);

  return (
    <nav className="pcell-nav pcell-nav-v2" aria-label={fa ? "ناوبری اصلی" : "Main navigation"}>
      <div className="desktop-nav-v2">
        {groups.map((group, index) => (
          <div className={`nav-group-v2 tone-${group.tone} ${openGroup === index ? "is-open" : ""}`} key={group.label}
            onMouseEnter={() => setOpenGroup(index)} onMouseLeave={() => setOpenGroup(null)}>
            <button className="nav-trigger-v2" type="button" aria-expanded={openGroup === index}
              onClick={() => setOpenGroup(openGroup === index ? null : index)}>
              <i>{group.icon}</i><span>{group.label}</span><b>⌄</b>
            </button>
            <div className="nav-menu-v2">
              <div className="nav-menu-cap"><span>{group.icon}</span><div><small>{fa ? "دسترسی سریع" : "QUICK ACCESS"}</small><b>{group.label}</b></div></div>
              {group.items.map(([href, label]) => (
                <Link href={`/${lang}/${href}`} key={href} onClick={() => setOpenGroup(null)}>
                  <span>{label}</span><i>↗</i>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button ref={menuTriggerRef} className="mobile-menu-trigger-v2" type="button" aria-expanded={mobileOpen}
        aria-controls="pcell-mobile-drawer" onClick={() => setMobileOpen(true)}>
        <span className="mobile-menu-glyph">☷</span>{fa ? "منوی هوشمند" : "Explore PCELL"}<b>⌄</b>
      </button>

      {mobileOpen && (
        <div className="mobile-drawer-layer" role="presentation">
          <button className="mobile-drawer-scrim" type="button" aria-label={fa ? "بستن منو" : "Close menu"} onClick={closeMobile} />
          <aside ref={drawerRef} id="pcell-mobile-drawer" className="mobile-drawer-v2" dir={fa ? "rtl" : "ltr"}
            role="dialog" aria-modal="true" aria-label={fa ? "فهرست بخش‌ها" : "Section navigation"}>
            <div className="drawer-head">
              <div><img className="drawer-brand-mark" src="/pcell-mark.svg" alt="" width="39" height="39" /><div><b>PCELL</b><small>{fa ? "مرکز هوشمندی سلول‌درمانی" : "CELL THERAPY INTELLIGENCE"}</small></div></div>
              <button type="button" onClick={closeMobile} aria-label={fa ? "بستن" : "Close"}>×</button>
            </div>
            <div className="drawer-intro"><small>{fa ? "فضای کاری شما" : "YOUR WORKSPACE"}</small><b>{fa ? "در یک نگاه کاوش کنید" : "Navigate the ecosystem"}</b><span>{fa ? "پژوهش، توسعه بالینی و صنعت" : "Research, clinical development & industry"}</span></div>
            <div className="drawer-groups">
              {groups.map((group, index) => (
                <section className={`drawer-group tone-${group.tone} ${mobileGroup === index ? "expanded" : ""}`} key={group.label}>
                  <button type="button" className="drawer-group-trigger" aria-expanded={mobileGroup === index}
                    onClick={() => setMobileGroup(mobileGroup === index ? null : index)}>
                    <i>{group.icon}</i><span>{group.label}</span><b>{mobileGroup === index ? "−" : "+"}</b>
                  </button>
                  {mobileGroup === index && <div className="drawer-group-links">{group.items.map(([href, label]) =>
                    <Link href={`/${lang}/${href}`} key={href} onClick={closeMobile}>{label}<span>↗</span></Link>
                  )}</div>}
                </section>
              ))}
            </div>
            <div className="drawer-foot"><span className="drawer-status-dot" />{fa ? "پلتفرم هوشمندی جهانی PCELL" : "PCELL GLOBAL INTELLIGENCE"}<small>v2 · BILINGUAL WORKSPACE</small></div>
          </aside>
        </div>
      )}
    </nav>
  );
}
