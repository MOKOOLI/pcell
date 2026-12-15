"use client";

import {useMemo,useState} from "react";
import ScientistMessageButton from "@/components/ScientistMessageButton";

type Profile={
 id:number;can_message:boolean;display_name:string;headline:string|null;institution:string|null;
 country:string|null;bio:string;expertise:string[];orcid:string|null;website_url:string|null;
 scholar_url:string|null;linkedin_url:string|null;public_slug:string|null;
};

export default function ScientistDirectory({profiles,fa}:{profiles:Profile[];fa:boolean}){
 const [query,setQuery]=useState("");
 const [area,setArea]=useState("all");
 const areas=useMemo(()=>Array.from(new Set(profiles.flatMap(p=>p.expertise||[]))).sort((a,b)=>a.localeCompare(b)),[profiles]);
 const filtered=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase();
  return profiles.filter(p=>{
   const matchesArea=area==="all"||(p.expertise||[]).includes(area);
   const searchable=[p.display_name,p.headline,p.institution,p.country,p.bio,p.orcid,...(p.expertise||[])].filter(Boolean).join(" ").toLocaleLowerCase();
   return matchesArea&&(!q||searchable.includes(q));
  });
 },[profiles,query,area]);
 return <>
  <section className="scientist-search" aria-label={fa?"جست‌وجوی پژوهشگران":"Scientist search"}>
   <label className="scientist-search-query">
    <span>{fa?"جست‌وجو در نام، تخصص، مرکز، کشور، ORCID و معرفی علمی":"Search name, expertise, institution, country, ORCID or biography"}</span>
    <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={fa?"مثلاً CAR-T، ویرایش ژن، ORCID…":"e.g. CAR-T, gene editing, ORCID…"} />
   </label>
   <label className="scientist-search-area">
    <span>{fa?"فیلتر حوزه تخصصی":"Filter by expertise"}</span>
    <select value={area} onChange={e=>setArea(e.target.value)}>
     <option value="all">{fa?"همه حوزه‌ها":"All expertise areas"}</option>
     {areas.map(x=><option key={x} value={x}>{x}</option>)}
    </select>
   </label>
   <div className="scientist-search-count" aria-live="polite">{fa?filtered.length+" پروفایل از "+profiles.length:filtered.length+" of "+profiles.length+" profiles"}</div>
  </section>
  {filtered.length?<div className="trial-intel-grid">{filtered.map(p=><article className="intel-record" key={p.id}>
   <div className="intel-record-meta"><span>{fa?"پروفایل تأییدشده":"Verified profile"}</span>{p.country&&<span>{p.country}</span>}</div>
   <h3>{p.display_name}</h3>{p.headline&&<p><strong>{p.headline}</strong></p>}
   {p.institution&&<p className="feed-source">{p.institution}</p>}
   <p>{p.bio.slice(0,600)}</p>
   {p.expertise?.length>0&&<div className="pipeline-meta">{p.expertise.map(x=><span key={x}>{x}</span>)}</div>}
   <p className="event-profile-links">{p.orcid&&<span>ORCID: {p.orcid}</span>}{p.website_url&&<a href={p.website_url} target="_blank" rel="noopener noreferrer">Website ↗</a>}{p.scholar_url&&<a href={p.scholar_url} target="_blank" rel="noopener noreferrer">Scholar ↗</a>}{p.linkedin_url&&<a href={p.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</p>
   {p.can_message&&<ScientistMessageButton profileId={p.id} fa={fa}/>}
  </article>)}</div>:<div className="intel-empty">{profiles.length?(fa?"پروفایلی با این معیارها پیدا نشد. عبارت یا فیلتر تخصصی را تغییر دهید.":"No profiles match these filters. Try another search term or expertise area."):(fa?"هنوز پروفایل عمومی تأییدشده‌ای منتشر نشده است. درخواست‌های جدید پس از بررسی در اینجا نمایش داده می‌شوند.":"No verified public profiles have been published yet. Approved profiles will appear here.")}</div>}
 </>;
}
