export const langs = ["fa", "en"] as const;
export type Lang = (typeof langs)[number];

export const t = {
  fa: {
    site: "پایگاه هوشمندی سلول‌درمانی و ژن‌درمانی",
    tagline: "آخرین دستاوردها، کارآزمایی‌ها، محصولات، پتنت‌ها و فرصت‌های سلول‌درمانی و ژن‌درمانی",
    all: "همه", clinical_trial: "کارآزمایی بالینی", patent: "پتنت",
    journal: "مقالات", company: "شرکت‌ها", news: "اخبار",
    source: "منبع", phase: "فاز", empty: "هنوز مطلبی ثبت نشده است.",
    switch: "English", rest: "ترجمه ماشینی؛ برای دقت به منبع اصلی مراجعه کنید.",
  },
  en: {
    site: "Cell & Gene Therapy Intelligence Hub",
    tagline: "Latest research, trials, products, patents and opportunities across cell and gene therapy",
    all: "All", clinical_trial: "Clinical Trials", patent: "Patents",
    journal: "Papers", company: "Companies", news: "News",
    source: "Source", phase: "Phase", empty: "No items yet.",
    switch: "فارسی", rest: "",
  },
} as const;
