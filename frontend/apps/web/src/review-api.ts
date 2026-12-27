/** Answers the reviewer page's API calls in the browser, using the round the app opened. */
import '@fontsource-variable/dm-sans';
import { demoBountyForToken, demoProgress, demoScoreboard, getDemoRound, openDemoRound, rateInDemoRound } from '@clapback/demo-data';

const realFetch = window.fetch.bind(window);
const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(status < 400 ? { data } : { error: { message: data } }), { status, headers: { 'Content-Type': 'application/json' } });

function answer(path: string, init?: RequestInit): Response {
  const [token = '', action = '', submissionId = ''] = path.split('/').map(decodeURIComponent);
  const bounty = demoBountyForToken(token);
  if (!bounty) return reply('This review link does not match a bounty. Ask the creator for a new one.', 404);
  // A scanned link lands on a phone that has never seen this round, so it starts its own.
  const round = getDemoRound(token) ?? openDemoRound(token);
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
  const visitor = body.anonymousToken ?? new Headers(init?.headers).get('x-reviewer-session-id') ?? 'visitor';
  const mine = round.visitorScores[visitor] ?? {};

  if (action === 'session') return reply({ reviewerSessionId: visitor });
  if (action === 'ratings') {
    const updated = rateInDemoRound(token, visitor, submissionId, body.score);
    return reply({ ratedCount: Object.keys(updated.visitorScores[visitor] ?? {}).length, totalCount: updated.entries.length });
  }
  if (action === 'scoreboard') return reply({ entries: demoScoreboard(round) });
  return reply({
    status: round.closedAt ? 'CLOSED' : 'OPEN',
    progress: demoProgress(round),
    ratedCount: Object.keys(mine).length,
    totalCount: round.entries.length,
    items: round.entries.map(entry => ({
      submissionId: entry.submissionId,
      creatorDisplayName: entry.creatorDisplayName,
      brandName: bounty.brandName,
      productName: bounty.productName,
      brief: bounty.brief,
      deliverables: bounty.deliverables.map(item => item.label),
      playbackUrl: `../media/${entry.clip}`,
      currentRating: mine[entry.submissionId] ?? null,
    })),
  });
}

window.fetch = async (input, init) => {
  const url = String(input);
  if (!url.startsWith('/v1/review/')) return realFetch(input, init);
  try {
    return answer(url.slice('/v1/review/'.length), init);
  } catch (error) {
    return reply(error instanceof Error ? error.message : 'Something went wrong.', 409);
  }
};
