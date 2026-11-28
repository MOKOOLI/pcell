export const langs = ["fa", "en"] as const;
export type Lang = (typeof langs)[number];

export const t = {
  fa: {
    site: "پایگاه سلول درمانی",
    tagline: "آخرین اخبار علمی، کارآزمایی‌های بالینی، پتنت‌ها و شرکت‌های سلول‌درمانی",
    all: "همه", clinical_trial: "کارآزمایی بالینی", patent: "پتنت",
    journal: "مقالات", company: "شرکت‌ها", news: "اخبار",
    source: "منبع", phase: "فاز", empty: "هنوز مطلبی ثبت نشده است.",
    switch: "English", rest: "ترجمه ماشینی؛ برای دقت به منبع اصلی مراجعه کنید.",
  },
  en: {
    site: "Cell Therapy Hub",
    tagline: "Latest science, clinical trials, patents and company news in cell therapy",
    all: "All", clinical_trial: "Clinical Trials", patent: "Patents",
    journal: "Papers", company: "Companies", news: "News",
    source: "Source", phase: "Phase", empty: "No items yet.",
    switch: "فارسی", rest: "",
  },
} as const;
