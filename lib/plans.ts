/**
 * Plan limits for server-side session enforcement.
 *
 * PRICING REWORK PENDING (with coach, Dec 2026): numbers below are the
 * current-docs values (docs/01-requirements.md §8) — change them here only.
 * Razorpay charging is not wired yet; this module only gates session starts
 * and records usage in credit_ledger.
 */

export type PlanKey = "free" | "wallet" | "pro";

export interface PlanLimits {
  /** Number of ended sessions included before starts are blocked. */
  includedSessions: number;
  /** Soft per-session length cap in minutes (flagged in ledger, never kills a live session). */
  maxSessionMinutes: number | null;
}

export const PLANS: Record<PlanKey, PlanLimits> = {
  free: { includedSessions: 2, maxSessionMinutes: 40 },
  wallet: { includedSessions: Number.POSITIVE_INFINITY, maxSessionMinutes: null },
  pro: { includedSessions: Number.POSITIVE_INFINITY, maxSessionMinutes: null },
};

export function planLimits(plan: string | null | undefined): PlanLimits {
  return PLANS[(plan as PlanKey) ?? "free"] ?? PLANS.free;
}

/** Wallet debits round up to the next 5 minutes (docs/02 §2). */
export function roundUp5(minutes: number): number {
  if (minutes <= 0) return 0;
  return Math.ceil(minutes / 5) * 5;
}
