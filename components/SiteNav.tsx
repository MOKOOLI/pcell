"use client";
import Link from "next/link";
import {useState} from "react";
export default function SiteNav({lang}:{lang:"fa"|"en"}){
 const fa=lang==="fa";const [open,setOpen]=useState(false);
 const groups=[{label:fa?"پژوهش و شواهد":"Research & evidence",items:[["intelligence",fa?"هوش جهانی و جست‌وجو":"Global intelligence"],["evidence",fa?"نقشه شواهد":"Evidence map"]]},{label:fa?"توسعه بالینی":"Clinical development",items:[["atlas",fa?"اطلس جهانی سلول‌درمانی":"Global cell therapy atlas"],["pipeline",fa?"خط توسعه بالینی":"Clinical pipeline"],["alerts",fa?"پایش تغییرات":"Trial change monitor"]]},{label:fa?"صنعت و بازار":"Industry",items:[["companies",fa?"شرکت‌ها":"Companies"],["products",fa?"محصولات":"Products"],["investments",fa?"سرمایه‌گذاری و معاملات":"Investment & deal radar"]]},{label:fa?"پایش و همکاری":"Monitoring & partnerships",items:[["briefing",fa?"گزارش روزانه هوشمندی":"Daily intelligence briefing"],["sources",fa?"سلامت منابع داده":"Source health"],["sponsorship",fa?"اسپانسری و تبلیغات":"Sponsorship & advertising"]]}];
 return <nav className="pcell-nav" aria-label={fa?"ناوبری اصلی":"Main navigation"}>
  <div className="desktop-nav">{groups.map(g=><div className="nav-group" key={g.label}><button className="nav-trigger" type="button">{g.label}<span>⌄</span></button><div className="nav-menu">{g.items.map(([href,label])=><Link href={`/${lang}/${href}`} key={href}>{label}<span>↗</span></Link>)}</div></div>)}</div>
  <button className="mobile-menu-trigger" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{fa?"فهرست بخش‌ها":"Explore sections"} <span>{open?"⌃":"⌄"}</span></button>
  {open&&<div className="mobile-nav-panel">{groups.map(g=><div key={g.label}><b>{g.label}</b>{g.items.map(([href,label])=><Link href={`/${lang}/${href}`} key={href}>{label} ↗</Link>)}</div>)}</div>}
 </nav>
}
