"use client";

import {useMemo,useState} from "react";
import Link from "next/link";
import ScientistMessageButton from "@/components/ScientistMessageButton";

type Profile={
 id:number;can_message:boolean;display_name:string;headline:string|null;institution:string|null;
 country:string|null;bio:string;expertise:string[];orcid:string|null;researcher_id:string|null;lab_skills:string[];career_history:string[];publication_links:string[];collaboration_interests:string[];website_url:string|null;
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
   const searchable=[p.display_name,p.headline,p.institution,p.country,p.bio,p.orcid,p.researcher_id,...(p.expertise||[]),...(p.lab_skills||[]),...(p.career_history||[]),...(p.collaboration_interests||[])].filter(Boolean).join(" ").toLocaleLowerCase();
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
   <h3><Link href={`/${fa?"fa":"en"}/scientists/${p.public_slug||p.id}`}>{p.display_name}</Link></h3>{p.headline&&<p><strong>{p.headline}</strong></p>}
   {p.institution&&<p className="feed-source">{p.institution}</p>}
   <p>{p.bio.slice(0,600)}</p>
   {p.expertise?.length>0&&<div className="pipeline-meta">{p.expertise.map(x=><span key={x}>{x}</span>)}</div>}
   {p.lab_skills?.length>0&&<div className="scientist-profile-detail"><strong>{fa?"مهارت‌های آزمایشگاهی":"Laboratory skills"}</strong><div className="pipeline-meta">{p.lab_skills.map(x=><span key={x}>{x}</span>)}</div></div>}
   {p.collaboration_interests?.length>0&&<div className="scientist-profile-detail"><strong>{fa?"علایق همکاری":"Collaboration interests"}</strong><div className="pipeline-meta">{p.collaboration_interests.map(x=><span key={x}>{x}</span>)}</div></div>}
   {p.career_history?.length>0&&<div className="scientist-profile-detail"><strong>{fa?"سوابق حرفه‌ای":"Career history"}</strong><ul>{p.career_history.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
   {p.publication_links?.length>0&&<div className="scientist-profile-detail"><strong>{fa?"مقالات و انتشارات":"Publications"}</strong><ul>{p.publication_links.map((x,i)=><li key={x}><a href={x} target="_blank" rel="noopener noreferrer">{fa?"مشاهده منبع":"View publication"} {i+1} ↗</a></li>)}</ul></div>}
   <p className="scientist-profile-open"><Link href={`/${fa?"fa":"en"}/scientists/${p.public_slug||p.id}`}>{fa?"مشاهده پروفایل کامل":"View full profile"} →</Link></p>
   <p className="event-profile-links">{p.orcid&&<span>ORCID: {p.orcid}</span>}{p.researcher_id&&<span>Researcher ID: {p.researcher_id}</span>}{p.website_url&&<a href={p.website_url} target="_blank" rel="noopener noreferrer">Website ↗</a>}{p.scholar_url&&<a href={p.scholar_url} target="_blank" rel="noopener noreferrer">Scholar ↗</a>}{p.linkedin_url&&<a href={p.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</p>
   {p.can_message&&<ScientistMessageButton profileId={p.id} fa={fa}/>}
  </article>)}</div>:<div className="intel-empty">{profiles.length?(fa?"پروفایلی با این معیارها پیدا نشد. عبارت یا فیلتر تخصصی را تغییر دهید.":"No profiles match these filters. Try another search term or expertise area."):(fa?"هنوز پروفایل عمومی تأییدشده‌ای منتشر نشده است. درخواست‌های جدید پس از بررسی در اینجا نمایش داده می‌شوند.":"No verified public profiles have been published yet. Approved profiles will appear here.")}</div>}
 </>;
}
