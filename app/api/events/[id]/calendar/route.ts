import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
function escapeIcs(value: string) {
  return value.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
}
function icsDate(value: Date) {
  return value.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
}
export async function GET(_request: Request,{params}:{params:Promise<{id:string}>}) {
  const {id:rawId}=await params;
  const id=Number(rawId);
  if(!Number.isSafeInteger(id)||id<1) return NextResponse.json({error:"Invalid event."},{status:400});
  if(!process.env.DATABASE_URL) return NextResponse.json({error:"Calendar export unavailable."},{status:503});
  try {
    const sql=neon(process.env.DATABASE_URL);
    const rows=await sql`
      SELECT title,description,modalities,organizer,start_at,end_at,timezone,venue,country,event_url,registration_url
      FROM pcell_events WHERE id=${id} AND status='published' LIMIT 1
    `;
    if(!rows.length || !isCgtRelevantEvent(rows[0])) return NextResponse.json({error:"Event not found."},{status:404});
    const event=rows[0] as {title:string;description:string;organizer:string;start_at:string;end_at:string|null;timezone:string;venue:string|null;country:string|null;event_url:string;registration_url:string|null};
    const start=new Date(event.start_at);
    const end=event.end_at?new Date(event.end_at):new Date(start.getTime()+60*60*1000);
    const description=[event.description,"Organizer: "+event.organizer,"Official details: "+event.event_url,event.registration_url?"Registration: "+event.registration_url:""].filter(Boolean).join("\n");
    const location=[event.venue,event.country].filter(Boolean).join(", ");
    const body=[
      "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//PCELL//Events and Live Sessions//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH",
      "BEGIN:VEVENT","UID:pcell-event-"+id+"@pcell","DTSTAMP:"+icsDate(new Date()),"DTSTART:"+icsDate(start),"DTEND:"+icsDate(end),
      "SUMMARY:"+escapeIcs(event.title),"DESCRIPTION:"+escapeIcs(description),
      location?"LOCATION:"+escapeIcs(location):"","URL:"+event.event_url,"END:VEVENT","END:VCALENDAR"
    ].filter(Boolean).join("\r\n");
    return new NextResponse(body,{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":'attachment; filename="pcell-event-'+id+'.ics"',"Cache-Control":"no-store"}});
  } catch(error) {
    console.error("[PCELL] Calendar export failed",error instanceof Error?error.name:"UnknownError");
    return NextResponse.json({error:"Calendar export failed."},{status:503});
  }
}
