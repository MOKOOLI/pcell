const PHASE_LABELS = {
  EARLY_PHASE1: ["مرحله آغازین ۱", "Early Phase 1"],
  PHASE1: ["فاز ۱", "Phase 1"],
  PHASE1_PHASE2: ["فاز ۱/۲", "Phase 1/2"],
  "PHASE1/PHASE2": ["فاز ۱/۲", "Phase 1/2"],
  PHASE2: ["فاز ۲", "Phase 2"],
  PHASE2_PHASE3: ["فاز ۲/۳", "Phase 2/3"],
  "PHASE2/PHASE3": ["فاز ۲/۳", "Phase 2/3"],
  PHASE3: ["فاز ۳", "Phase 3"],
  PHASE4: ["فاز ۴", "Phase 4"],
  NA: ["نامشخص", "Not specified"],
  "NOT SPECIFIED": ["نامشخص", "Not specified"],
};

const STATUS_LABELS = {
  RECRUITING: ["در حال جذب", "Recruiting"],
  NOT_YET_RECRUITING: ["جذب هنوز آغاز نشده", "Not yet recruiting"],
  ACTIVE_NOT_RECRUITING: ["فعال، بدون جذب شرکت‌کننده", "Active, not recruiting"],
  COMPLETED: ["تکمیل‌شده", "Completed"],
  TERMINATED: ["متوقف‌شده", "Terminated"],
  SUSPENDED: ["معلق", "Suspended"],
  WITHDRAWN: ["لغوشده پیش از شروع", "Withdrawn"],
  ENROLLING_BY_INVITATION: ["جذب با دعوت", "Enrolling by invitation"],
  NOT_RECRUITING: ["جذب انجام نمی‌شود", "Not recruiting"],
  UNKNOWN: ["نامشخص", "Unknown"],
  AVAILABLE: ["در دسترس", "Available"],
  NO_LONGER_AVAILABLE: ["دیگر در دسترس نیست", "No longer available"],
  TEMPORARILY_NOT_AVAILABLE: ["موقتاً در دسترس نیست", "Temporarily not available"],
  APPROVED_FOR_MARKETING: ["مجاز برای عرضه", "Approved for marketing"],
  WITHHELD: ["اطلاعات اعلام نشده", "Withheld"],
  INTERVENTIONAL: ["مداخله‌ای", "Interventional"],
  OBSERVATIONAL: ["مشاهده‌ای", "Observational"],
  EXPANDED_ACCESS: ["دسترسی گسترش‌یافته", "Expanded access"],
};

function normalize(value) {
  return typeof value === "string" ? value.trim().toUpperCase().replace(/[ -]+/g, "_") : "";
}

export function formatTrialPhase(value, fa = false) {
  if (typeof value === "string" && value.includes(",")) {
    return value.split(",").map((part) => formatTrialPhase(part, fa)).join(fa ? "، " : ", ");
  }
  const key = normalize(value);
  if (!key) return fa ? "نامشخص" : "Not specified";
  const labels = PHASE_LABELS[key];
  return labels ? labels[fa ? 0 : 1] : value.replace(/[_-]+/g, " ");
}

export function formatTrialStatus(value, fa = false) {
  const key = normalize(value);
  if (!key) return fa ? "نامشخص" : "Not specified";
  const labels = STATUS_LABELS[key];
  return labels ? labels[fa ? 0 : 1] : value.replace(/[_-]+/g, " ");
}
