/**
 * Review rounds for the in-browser demo.
 *
 * The app, the reviewer page and the website all run on one origin, so a round lives in
 * localStorage and every surface sees the same ratings. Sample reviewers are a pure function of
 * time since the round opened: no timers, and a reload never loses or repeats a rating.
 */
import { demoBounties } from './index';
import { bountySlugs } from './sample-takes';

type PlannedRating = { afterMs: number; reviewer: number; score: number };
type RoundEntry = { submissionId: string; creatorDisplayName: string; originalFilename: string; clip: string; planned: PlannedRating[] };
export type DemoRound = {
  token: string;
  bountyId: string;
  openedAt: number;
  closedAt: number | null;
  entries: RoundEntry[];
  /** visitor id -> submission id -> score */
  visitorScores: Record<string, Record<string, number>>;
};
export type DemoScore = { submissionId: string; creatorDisplayName: string; originalFilename: string; rank: number; averageScore: number; ratingCount: number };

const KEY = 'clapback-demo-round:';
const memory = new Map<string, string>();
const RIVALS: Record<string, [string, string]> = {
  serum: ['Ines Duarte', 'Theo Park'],
  trainer: ['Jonah Reid', 'Amara Osei'],
  onigiri: ['Kenji Mori', 'Lucia Bravo'],
  mic: ['Priya Nair', 'Callum West'],
  tote: ['Noor Haddad', 'Freya Lind'],
};
// Scores per sample reviewer for the creator's own take, then each rival's.
const SCORES = [
  [5, 4, 5, 4, 5, 3, 5, 4, 5],
  [4, 5, 4, 3, 5, 4, 4, 5, 3],
  [3, 4, 3, 4, 2, 4, 3, 3, 4],
];

function read(token: string): DemoRound | null {
  let raw: string | null | undefined;
  try { raw = localStorage.getItem(KEY + token); } catch { raw = memory.get(token); }
  if (!raw) return null;
  try { return JSON.parse(raw) as DemoRound; } catch { return null; }
}

function write(round: DemoRound): DemoRound {
  const raw = JSON.stringify(round);
  try { localStorage.setItem(KEY + round.token, raw); } catch { memory.set(round.token, raw); }
  return round;
}

export function demoBountyForToken(token: string) {
  return demoBounties.find(bounty => bountySlugs[bounty.id] === token) ?? null;
}

export const getDemoRound = read;

export function openDemoRound(token: string, own?: { submissionId: string; originalFilename: string }): DemoRound {
  const bounty = demoBountyForToken(token);
  const rivals = RIVALS[token];
  if (!bounty || !rivals) throw new Error('This review link does not match a bounty.');
  const people = ['Maya Chen', ...rivals];
  return write({
    token,
    bountyId: bounty.id,
    openedAt: Date.now(),
    closedAt: null,
    visitorScores: {},
    entries: people.map((creatorDisplayName, column) => ({
      submissionId: column === 0 && own ? own.submissionId : `00000000-0000-4000-8000-00000000000${column}`,
      creatorDisplayName,
      originalFilename: column === 0
        ? own?.originalFilename ?? `${token}-take-2.mp4`
        : `${creatorDisplayName.split(' ')[0]!.toLowerCase()}-${token}.mp4`,
      clip: `${token}-${column + 1}.mp4`,
      planned: SCORES[column]!.map((score, reviewer) => ({ reviewer, score, afterMs: 2500 + reviewer * 2600 + column * 700 })),
    })),
  });
}

function ratingsFor(round: DemoRound, entry: RoundEntry, now: number) {
  const elapsed = (round.closedAt ?? now) - round.openedAt;
  return [
    ...entry.planned.filter(item => item.afterMs <= elapsed).map(item => ({ who: `sample-${item.reviewer}`, score: item.score })),
    ...Object.entries(round.visitorScores).flatMap(([who, scores]) => scores[entry.submissionId] ? [{ who, score: scores[entry.submissionId]! }] : []),
  ];
}

export function demoProgress(round: DemoRound, now = Date.now()) {
  const all = round.entries.flatMap(entry => ratingsFor(round, entry, now));
  return { ratingCount: all.length, reviewerCount: new Set(all.map(item => item.who)).size };
}

/** Same ordering as the server: average, then number of ratings, then submission order. */
export function demoScoreboard(round: DemoRound, now = Date.now()): DemoScore[] {
  return round.entries
    .map((entry, order) => {
      const scores = ratingsFor(round, entry, now).map(item => item.score);
      const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
      return { entry, order, average, count: scores.length };
    })
    .sort((a, b) => b.average - a.average || b.count - a.count || a.order - b.order)
    .map(({ entry, average, count }, index) => ({
      submissionId: entry.submissionId,
      creatorDisplayName: entry.creatorDisplayName,
      originalFilename: entry.originalFilename,
      rank: index + 1,
      averageScore: Math.round(average * 100) / 100,
      ratingCount: count,
    }));
}

export function rateInDemoRound(token: string, visitor: string, submissionId: string, score: number): DemoRound {
  const round = read(token);
  if (!round || round.closedAt) throw new Error('This round has closed.');
  round.visitorScores[visitor] = { ...round.visitorScores[visitor], [submissionId]: score };
  return write(round);
}

export function closeDemoRound(token: string): DemoRound {
  const round = read(token) ?? openDemoRound(token);
  return round.closedAt ? round : write({ ...round, closedAt: Date.now() });
}
