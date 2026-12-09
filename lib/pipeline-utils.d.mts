export const ACTIVE_TRIAL_STATUSES: readonly string[];
export function normalizeTrialStatus(value: unknown): string;
export function isActiveTrialStatus(value: unknown): boolean;
export function isRecruitingTrialStatus(value: unknown): boolean;
export function normalizeSearchValue(value: unknown): string;
export function buildTrialSearchText(trial: any): string;
export function matchesTrialFilters(trial: any, filters?: { query?: string; status?: string }): boolean;
export function getTrialStatuses(trials?: any[]): string[];
export function getTrialCompleteness(trial: any): { reported: number; total: number };
export function getTrialCompletenessPercent(trial: any): number;
export function summarizeTrials(trials?: any[]): {
  total: number; active: number; recruiting: number; withResults: number; phaseCount: number; statusCounts: Record<string, number>;
};
export function groupInterventions(trials?: any[]): Array<{ name: string; records: any[] }>;
export function summarizeTrialCompleteness(trials?: any[]): {
  averagePercent: number; recordsWithAllFields: number; records: number;
};
