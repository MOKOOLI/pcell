export const ACTIVE_TRIAL_STATUSES = Object.freeze([
  "RECRUITING",
  "ACTIVE_NOT_RECRUITING",
  "ENROLLING_BY_INVITATION",
]);

const ACTIVE_STATUS_SET = new Set(ACTIVE_TRIAL_STATUSES);
const RECRUITING_STATUS_SET = new Set(["RECRUITING", "ENROLLING_BY_INVITATION"]);

export function normalizeTrialStatus(value) {
  return typeof value === "string"
    ? value.trim().toUpperCase().replace(/[\s-]+/g, "_")
    : "";
}

export function isActiveTrialStatus(value) {
  return ACTIVE_STATUS_SET.has(normalizeTrialStatus(value));
}

export function isRecruitingTrialStatus(value) {
  return RECRUITING_STATUS_SET.has(normalizeTrialStatus(value));
}

export function normalizeSearchValue(value) {
  return String(value ?? "").trim().toLocaleLowerCase();
}

export function buildTrialSearchText(trial) {
  return [
    trial?.title_en,
    trial?.external_id,
    trial?.trial_phase,
    trial?.trial_status,
    trial?.study_type,
    ...(Array.isArray(trial?.conditions) ? trial.conditions : []),
    ...(Array.isArray(trial?.interventions) ? trial.interventions : []),
    ...(Array.isArray(trial?.countries) ? trial.countries : []),
  ]
    .filter((value) => value != null && String(value).trim() !== "")
    .join(" ")
    .toLocaleLowerCase();
}

export function matchesTrialFilters(trial, filters = {}) {
  const query = normalizeSearchValue(filters.query);
  const status = normalizeTrialStatus(filters.status);
  const matchesStatus = !status || status === "ALL" || normalizeTrialStatus(trial?.trial_status) === status;
  return matchesStatus && (!query || buildTrialSearchText(trial).includes(query));
}

export function getTrialStatuses(trials = []) {
  return [...new Set(
    trials
      .map((trial) => normalizeTrialStatus(trial?.trial_status))
      .filter(Boolean),
  )].sort((a, b) => a.localeCompare(b));
}

const COMPLETENESS_FIELDS = [
  "trial_phase",
  "trial_status",
  "study_type",
  "enrollment_count",
  "start_date",
  "completion_date",
  "conditions",
  "interventions",
  "countries",
  "results_available",
];

function hasReportedValue(value) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => String(item ?? "").trim().length > 0);
  return true;
}

export function getTrialCompleteness(trial) {
  const reported = COMPLETENESS_FIELDS.filter((field) => hasReportedValue(trial?.[field])).length;
  return { reported, total: COMPLETENESS_FIELDS.length };
}

export function getTrialCompletenessPercent(trial) {
  const { reported, total } = getTrialCompleteness(trial);
  return Math.round((reported / total) * 100);
}

export function summarizeTrials(trials = []) {
  const statuses = {};
  const phases = new Set();
  let active = 0;
  let recruiting = 0;
  let withResults = 0;

  for (const trial of trials) {
    const status = normalizeTrialStatus(trial?.trial_status);
    if (status) statuses[status] = (statuses[status] ?? 0) + 1;
    if (isActiveTrialStatus(status)) active += 1;
    if (isRecruitingTrialStatus(status)) recruiting += 1;
    if (trial?.results_available === true) withResults += 1;
    const phase = typeof trial?.trial_phase === "string" ? trial.trial_phase.trim() : "";
    if (phase) phases.add(phase);
  }

  return {
    total: trials.length,
    active,
    recruiting,
    withResults,
    phaseCount: phases.size,
    statusCounts: statuses,
  };
}

export function groupInterventions(trials = []) {
  const groups = new Map();
  for (const trial of trials) {
    for (const raw of Array.isArray(trial?.interventions) ? trial.interventions : []) {
      const name = typeof raw === "string" ? raw.trim() : "";
      if (!name) continue;
      const key = name.toLocaleLowerCase();
      const group = groups.get(key) ?? { name, records: [] };
      if (!group.records.some((record) => record.id === trial.id)) group.records.push(trial);
      groups.set(key, group);
    }
  }
  return [...groups.values()].sort(
    (a, b) => b.records.length - a.records.length || a.name.localeCompare(b.name),
  );
}

export function summarizeTrialCompleteness(trials = []) {
  if (trials.length === 0) {
    return { averagePercent: 0, recordsWithAllFields: 0, records: 0 };
  }

  const percentages = trials.map(getTrialCompletenessPercent);
  return {
    averagePercent: Math.round(percentages.reduce((sum, value) => sum + value, 0) / percentages.length),
    recordsWithAllFields: percentages.filter((value) => value === 100).length,
    records: trials.length,
  };
}
