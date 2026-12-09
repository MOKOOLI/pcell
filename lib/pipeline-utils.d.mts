export const ACTIVE_TRIAL_STATUSES: readonly string[];
export function normalizeTrialStatus(value: unknown): string;
export function isActiveTrialStatus(value: unknown): boolean;
export function isRecruitingTrialStatus(value: unknown): boolean;
export function normalizeSearchValue(value: unknown): string;
export function buildTrialSearchText(trial: Record<string, unknown> | null | undefined): string;
export function matchesTrialFilters(trial: Record<string, unknown>, filters?: { query?: string; status?: string }): boolean;
export function getTrialStatuses(trials?: Array<Record<string, unknown>>): string[];
export function getTrialCompleteness(trial: Record<string, unknown>): { reported: number; total: number };
export function getTrialCompletenessPercent(trial: Record<string, unknown>): number;
export function summarizeTrials(trials?: Array<Record<string, unknown>>): {
  total: number; active: number; recruiting: number; withResults: number; phaseCount: number; statusCounts: Record<string, number>;
};
export function groupInterventions(trials?: Array<Record<string, unknown>>): Array<{ name: string; records: Array<Record<string, unknown>> }>;
