/**
 * The web build has no server: this file is an in-browser stand-in for the Clapback API.
 *
 * Metro picks it over api.ts for web only, so the screens, navigation and copy are exactly what
 * ships on a phone. Spoken phrases go through the same matcher the server uses. State lives in
 * memory, so reloading starts again.
 */
import {
  AcceptanceStatus,
  SubmissionStatus,
  type Acceptance,
  type CreatorProfile,
  type DeliverableCheck,
  type DemoCreatorLoginResult,
  type ReviewRoundResult,
  type SubmissionSummary,
} from '@clapback/contracts';
import {
  bountySlugs,
  closeDemoRound,
  demoBounties,
  demoCreator,
  demoProgress,
  demoScoreboard,
  getDemoRound,
  niches,
  openDemoRound,
  sampleTakes,
  type DemoRound,
  type SampleTake,
} from '@clapback/demo-data';
import { findSpokenPhrase } from '@clapback/phrase-matching';
import QRCode from 'qrcode';
import type { SelectedVideo } from '@/state/mock-app-provider';

export class ApiError extends Error {
  constructor(message: string, readonly code: string, readonly status: number) {
    super(message);
  }
}

const STAGES = { queued: 900, transcribing: 3200, evaluating: 5600 };
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const uuid = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, digit =>
  (Number(digit) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(digit) / 4)))).toString(16));

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
/** Everything before /app/, so the site also works from a sub-path such as GitHub Pages. */
const siteRoot = typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname.split('/app')[0]}`;
export const apiBaseUrl = siteRoot;

// Visitors land on the deck. ?start=welcome plays the app from sign-in.
let creator: CreatorProfile = params.get('start') === 'welcome'
  ? demoCreator
  : { ...demoCreator, allNiches: true, niches };
let signedIn = params.get('start') !== 'welcome';

// ?bounty=mic deals that card first, so the website can link to one.
const dealtFirst = params.get('bounty');
const bounties = demoBounties
  .filter(bounty => bountySlugs[bounty.id])
  .sort((left, right) => Number(bountySlugs[right.id] === dealtFirst) - Number(bountySlugs[left.id] === dealtFirst));
const acceptances: Acceptance[] = [];
const submissions = new Map<string, { summary: SubmissionSummary; take: SampleTake; startedAt: number }>();

export async function loginDemo(): Promise<DemoCreatorLoginResult> {
  await wait(500);
  signedIn = true;
  return { accessToken: 'in-browser', refreshToken: 'in-browser', creator };
}

export async function restoreCreator(): Promise<CreatorProfile | null> {
  return signedIn ? creator : null;
}

export async function clearSession() {
  signedIn = false;
  creator = demoCreator;
}

export async function updateNiches(allNiches: boolean, nicheIds: number[]): Promise<CreatorProfile> {
  creator = { ...creator, allNiches, niches: allNiches ? niches : niches.filter(niche => nicheIds.includes(niche.id)) };
  return creator;
}

export async function listBounties() {
  const picked = creator.niches.map(niche => niche.id);
  if (creator.allNiches || picked.length === 0) return bounties;
  return bounties.filter(bounty => bounty.niches.some(niche => picked.includes(niche.id)));
}

export async function listAcceptances() {
  return acceptances;
}

export async function acceptBounty(bountyId: string): Promise<Acceptance> {
  const existing = acceptances.find(item => item.bountyId === bountyId);
  if (existing) return existing;
  const acceptance: Acceptance = {
    id: uuid(), bountyId, creatorId: creator.userId, status: AcceptanceStatus.ACTIVE, acceptedAt: new Date().toISOString(), latestSubmission: null,
  };
  acceptances.unshift(acceptance);
  return acceptance;
}

function check(bountyId: string, take: SampleTake): DeliverableCheck[] {
  const bounty = bounties.find(item => item.id === bountyId)!;
  return bounty.deliverables.map(deliverable => {
    const base = { deliverableId: deliverable.id, label: deliverable.label };
    if (deliverable.kind === 'MAX_DURATION') {
      const passed = take.durationSeconds < deliverable.maxDurationSeconds;
      return { ...base, passed, evidence: `The video runs ${take.durationSeconds} seconds.`, confidence: 1 };
    }
    if (deliverable.kind === 'RELEVANCE') return { ...base, ...take.relevance[deliverable.id]! };
    const results = deliverable.keywords.map(keyword => ({ keyword, match: findSpokenPhrase(take.transcript, keyword) }));
    const missing = results.filter(result => !result.match).map(result => `“${result.keyword}”`);
    return missing.length
      ? { ...base, passed: false, evidence: `Never heard ${missing.join(', ')}`, confidence: 0.95 }
      : { ...base, passed: true, evidence: `Heard ${results.map(result => `“${result.match!.text}”`).join(', ')}`, confidence: 0.99 };
  });
}

export async function getSubmission(submissionId: string): Promise<SubmissionSummary> {
  const record = submissions.get(submissionId);
  if (!record) throw new ApiError('That submission is no longer here. Reloading the page starts over.', 'NOT_FOUND', 404);
  const { summary, take, startedAt } = record;
  const settled: string[] = [SubmissionStatus.AI_PASSED, SubmissionStatus.AI_FAILED, SubmissionStatus.IN_REVIEW, SubmissionStatus.SCORED];
  if (settled.includes(summary.status)) return summary;

  const elapsed = Date.now() - startedAt;
  let next: SubmissionSummary;
  if (elapsed < STAGES.queued) next = { ...summary, status: SubmissionStatus.QUEUED };
  else if (elapsed < STAGES.transcribing) next = { ...summary, status: SubmissionStatus.TRANSCRIBING };
  else if (elapsed < STAGES.evaluating) next = { ...summary, status: SubmissionStatus.EVALUATING };
  else {
    const deliverableChecks = check(summary.bountyId, take);
    const failed = deliverableChecks.find(item => !item.passed);
    next = {
      ...summary,
      status: failed ? SubmissionStatus.AI_FAILED : SubmissionStatus.AI_PASSED,
      deliverableChecks,
      aiSummary: failed ? `Missing: ${failed.label}` : 'Everything the brand asked for is in the video.',
      aiConfidence: Math.min(...deliverableChecks.map(item => item.confidence)),
      failureCode: failed ? 'DELIVERABLES_NOT_MET' : null,
      failureMessage: failed ? `The brand asked for one thing we couldn’t find: ${failed.label}.` : null,
      submittedAt: failed ? null : new Date().toISOString(),
    };
  }
  record.summary = next;
  return next;
}

export async function uploadSubmission(
  acceptanceId: string,
  video: SelectedVideo,
  onProgress: (percentage: number) => void,
): Promise<SubmissionSummary> {
  const acceptance = acceptances.find(item => item.id === acceptanceId);
  const take = acceptance && sampleTakes[bountySlugs[acceptance.bountyId]!]?.find(item => item.fileName === video.fileName);
  if (!acceptance || !take) throw new ApiError('Choose one of the sample takes.', 'UPLOAD_NOT_FOUND', 400);
  for (let step = 1; step <= 20; step += 1) {
    await wait(65);
    onProgress(step * 5);
  }
  const summary: SubmissionSummary = {
    id: uuid(), bountyId: acceptance.bountyId, creatorId: creator.userId, acceptanceId,
    originalFilename: video.fileName, mimeType: video.mimeType, sizeBytes: video.sizeBytes, durationSeconds: video.durationSeconds,
    status: SubmissionStatus.QUEUED, failureCode: null, failureMessage: null, aiSummary: null, aiConfidence: null,
    deliverableChecks: [], createdAt: new Date().toISOString(), submittedAt: null,
  };
  submissions.set(summary.id, { summary, take, startedAt: Date.now() });
  return summary;
}

async function toResult(round: DemoRound): Promise<ReviewRoundResult> {
  const reviewUrl = `${siteRoot}/review/?token=${round.token}`;
  return {
    reviewRound: {
      id: round.entries[0]!.submissionId,
      bountyId: round.bountyId,
      status: round.closedAt ? 'CLOSED' : 'OPEN',
      submissionIds: round.entries.map(entry => entry.submissionId),
      openedAt: new Date(round.openedAt).toISOString(),
      closedAt: round.closedAt ? new Date(round.closedAt).toISOString() : null,
    },
    reviewUrl,
    qrCodeDataUrl: await QRCode.toDataURL(reviewUrl, { errorCorrectionLevel: 'M', margin: 1, width: 480 }),
    progress: demoProgress(round),
    scoreboard: round.closedAt ? demoScoreboard(round) : [],
  };
}

function setStatus(submissionId: string, status: SubmissionSummary['status']) {
  const record = submissions.get(submissionId);
  if (record) record.summary = { ...record.summary, status };
}

const tokenFor = (submissionId: string) => bountySlugs[submissions.get(submissionId)?.summary.bountyId ?? ''] ?? '';

export async function startReviewRound(submissionId: string): Promise<ReviewRoundResult> {
  const record = submissions.get(submissionId);
  if (!record) throw new ApiError('Submission not found', 'NOT_FOUND', 404);
  const round = openDemoRound(tokenFor(submissionId), { submissionId, originalFilename: record.summary.originalFilename });
  setStatus(submissionId, SubmissionStatus.IN_REVIEW);
  return toResult(round);
}

export async function getReviewRound(submissionId: string): Promise<ReviewRoundResult | null> {
  const round = getDemoRound(tokenFor(submissionId));
  if (!round || round.entries[0]?.submissionId !== submissionId) return null;
  if (round.closedAt) setStatus(submissionId, SubmissionStatus.SCORED);
  return toResult(round);
}

export async function closeReviewRound(submissionId: string): Promise<ReviewRoundResult> {
  const round = closeDemoRound(tokenFor(submissionId));
  setStatus(submissionId, SubmissionStatus.SCORED);
  return toResult(round);
}
