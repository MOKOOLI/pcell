export type CgtProfileLike = { headline?: string | null; bio?: string | null; expertise?: string[] | null };
export type CgtEventLike = { title?: string | null; description?: string | null; title_en?: string | null; summary_en?: string | null; title_fa?: string | null; summary_fa?: string | null; modalities?: string[] | null; tags?: string[] | null };
export type CgtLiteratureLike = { title?: string | null; abstract?: string | null };
export function isCgtRelevantText(value: unknown): boolean;
export function isCgtRelevantProfile(profile: CgtProfileLike | null | undefined): boolean;
export function isCgtRelevantEvent(event: CgtEventLike | null | undefined): boolean;
export function isCgtRelevantLiteratureWork(work: CgtLiteratureLike | null | undefined): boolean;
