/** Payout rules the page demonstrates, from TECHNICAL_PLAN.md section 4.3. */
export const INFLUENCER_MINIMUM = 10_000;

export function clapScoreFor(followers: number): number {
  if (followers < INFLUENCER_MINIMUM) return 1;
  return followers < 50_000 ? 1.5 : 2;
}

/** Null when the creator cannot take the brief yet. */
export function payoutFor(brief: { type: 'UGC' | 'INFLUENCER'; basePayoutCents: number }, followers: number): number | null {
  if (brief.type === 'UGC') return brief.basePayoutCents;
  return followers < INFLUENCER_MINIMUM ? null : Math.round(brief.basePayoutCents * clapScoreFor(followers));
}

/** Slider position (0 to 100) to a follower count, 1,000 to 250,000 on a log scale, rounded to two figures. */
export function followersAt(position: number): number {
  const raw = 1000 * 250 ** (position / 100);
  const step = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / step) * step;
}
