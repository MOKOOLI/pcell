"use client";

import { useState } from "react";

type Props = { meetingUrl: string; fa: boolean };

export default function LiveSessionRoom({ meetingUrl, fa }: Props) {
  const [joined, setJoined] = useState(false);
  let parsed: URL | null = null;
  try {
    parsed = new URL(meetingUrl);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) parsed = null;
  } catch { parsed = null; }
  if (!parsed) return null;

  const isPcellRoom = parsed.hostname === "meet.jit.si";
  const label = fa ? "ورود به نشست صوتی و تصویری" : "Join audio & video session";
  return (
    <section className="pcell-live-room" aria-label={fa ? "اتاق جلسه زنده" : "Live meeting room"}>
      {!joined ? (
        <div className="pcell-live-room-intro">
          <div><strong>{fa ? "اتاق جلسه زنده PCELL" : "PCELL live meeting room"}</strong>
            <p>{fa
              ? "با اجازه شما، اتاق جلسه در همین صفحه باز می‌شود. دوربین و میکروفون فقط پس از اجازه مرورگر فعال می‌شوند."
              : "With your permission, the meeting opens here. Your camera and microphone activate only after browser permission."}</p>
            {isPcellRoom && <small>{fa
              ? "این اتاق روی سرویس عمومی Jitsi اجرا می‌شود؛ برای اطلاعات محرمانه بیمار یا داده‌های حساس استفاده نکنید."
              : "This room uses the public Jitsi service. Do not share confidential patient information or sensitive data."}</small>}
          </div>
          <button type="button" onClick={() => setJoined(true)}>{label} ↗</button>
        </div>
      ) : isPcellRoom ? (
        <div className="pcell-live-room-frame">
          <div className="pcell-live-room-toolbar">
            <strong>{fa ? "نشست زنده فعال" : "Live session"}</strong>
            <button type="button" onClick={() => setJoined(false)}>{fa ? "بستن اتاق" : "Close room"}</button>
          </div>
          <iframe
            title={fa ? "جلسه صوتی و تصویری PCELL" : "PCELL audio and video meeting"}
            src={parsed.toString()}
            allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-read; clipboard-write"
            referrerPolicy="no-referrer"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="pcell-live-room-intro">
          <strong>{fa ? "جلسه روی سرویس برگزارکننده" : "Organizer-hosted meeting"}</strong>
          <a href={parsed.toString()} target="_blank" rel="noopener noreferrer">{label} ↗</a>
        </div>
      )}
    </section>
  );
}
