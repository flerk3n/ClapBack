import '@fontsource-variable/dm-sans';
import '@fontsource/special-gothic-expanded-one';
import './style.css';
import {
  bountySlugs,
  bountyVisuals,
  closeDemoRound,
  demoBounties,
  demoProgress,
  demoScoreboard,
  getDemoRound,
  openDemoRound,
  sampleTakes,
} from '@clapback/demo-data';
import { formatCurrency } from '@clapback/ui';
import { findSpokenPhrase } from '@clapback/phrase-matching';
import { clapScoreFor, followersAt, payoutFor } from './rules';

const base = import.meta.env.BASE_URL;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const briefs = demoBounties.filter(bounty => bountySlugs[bounty.id]).map(bounty => ({
  ...bounty,
  slug: bountySlugs[bounty.id]!,
  visual: bountyVisuals[bounty.id]!,
}));
type Brief = (typeof briefs)[number];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const count = (total: number, one: string, many = `${one}s`) => `${total} ${total === 1 ? one : many}`;

function paint(target: HTMLElement, brief: Brief) {
  target.style.setProperty('--field', brief.visual.field);
  target.style.setProperty('--deep', brief.visual.deep);
}

function frame(src: string, title: string) {
  return el('iframe', { src, title });
}

/* ---------- the phone and the deck behind it ---------- */

const hero = document.querySelector<HTMLElement>('.hero')!;
const phone = $('phone');
const wake = phone.querySelector<HTMLButtonElement>('.wake')!;
let app: HTMLIFrameElement | null = null;
let ready = false;
let wanted: string | null = null;

function card(brief: Brief) {
  const node = el('a', { className: 'card', href: `${base}app/?bounty=${brief.slug}` },
    el('img', { src: `${base}art/${brief.slug}.webp`, alt: '', width: 450, height: 620, loading: 'lazy' }),
    el('span', {}, el('b', { textContent: formatCurrency(brief.basePayoutCents) }), `${brief.brandName} ${brief.productName}`));
  node.style.setProperty('--card', brief.visual.field);
  node.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openOnPhone(brief.id);
  });
  return node;
}

const deck = $('deck');
const deckCards = briefs.map(brief => deck.appendChild(card(brief)));

function showBrief(bountyId: string) {
  const top = briefs.findIndex(brief => brief.id === bountyId);
  if (top < 0) return;
  paint(hero, briefs[top]!);
  document.querySelector('meta[name="theme-color"]')!.setAttribute('content', briefs[top]!.visual.field);
  deckCards.forEach((node, index) => { node.dataset.pos = String((index - top + briefs.length) % briefs.length); });
}

function startApp() {
  if (app) return;
  wake.hidden = true;
  app = frame(`${base}app/`, 'Clapback app, running on sample data');
  phone.querySelector('.screen')!.append(app);
}

function openOnPhone(bountyId: string) {
  startApp();
  if (ready) app!.contentWindow!.postMessage({ source: 'clapback-site', type: 'open-bounty', bountyId }, location.origin);
  else wanted = bountyId;
  phone.scrollIntoView({ block: 'center' });
}

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.source !== 'clapback-app') return;
  if (event.data.type === 'ready') {
    ready = true;
    phone.classList.add('live');
    if (wanted) openOnPhone(wanted);
    wanted = null;
  }
  if (event.data.type === 'card' && event.data.bountyId) showBrief(event.data.bountyId);
  if (event.data.type === 'review') openReview(event.data.token, true);
});

showBrief(briefs[0]!.id);
requestAnimationFrame(() => requestAnimationFrame(() => deck.classList.add('dealt')));

// On a touch screen the phone waits for a tap, so scrolling past it never gets caught inside the app.
if (matchMedia('(pointer: coarse)').matches) {
  wake.hidden = false;
  wake.addEventListener('click', startApp);
} else if (document.readyState === 'complete') startApp();
else window.addEventListener('load', startApp);

/* ---------- the check ---------- */

const glow = briefs[0]!;
const takes = sampleTakes[glow.slug]!;
const asks = glow.deliverables.flatMap(item => item.kind === 'SPOKEN_PHRASE' ? [{ label: item.label, phrase: item.keywords[0]! }] : []);
const editor = $<HTMLTextAreaElement>('transcript');
const marks = $('marks');
const takeButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-take]')];
let known = new Set<string>();

const badge = (passed: boolean) => {
  const holder = document.createElement('template');
  holder.innerHTML = `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.5"/><path d="${passed ? 'M8.5 14.5l3.8 3.8 7.2-8' : 'M9.8 9.8l8.4 8.4M18.2 9.8l-8.4 8.4'}"/></svg>`;
  return holder.content;
};

function runCheck() {
  const text = editor.value;
  const results = asks.map(({ label, phrase }) => ({ label, match: findSpokenPhrase(text, phrase) }));
  const found = results.flatMap(result => result.match ? [result.match] : []).sort((a, b) => a.start - b.start);

  let cursor = 0;
  const pieces: (Node | string)[] = [];
  for (const match of found) {
    if (match.start < cursor) continue;
    pieces.push(text.slice(cursor, match.start), el('mark', { textContent: match.text, className: known.has(match.text) ? '' : 'new' }));
    cursor = match.end;
  }
  marks.replaceChildren(...pieces, `${text.slice(cursor)}\n`);
  known = new Set(found.map(match => match.text));

  $('asks').replaceChildren(...results.map(result => {
    const item = el('li', {}, badge(Boolean(result.match)), el('strong', { textContent: result.label }),
      el('span', { textContent: result.match ? `Heard “${result.match.text}”` : 'Not heard yet' }));
    item.dataset.passed = String(Boolean(result.match));
    return item;
  }));
  const missing = results.filter(result => !result.match);
  const outcome = missing.length === 0
    ? 'It passes. Reviewers can see it now.'
    : `Back to the creator, with ${missing.length === 1 ? 'one thing' : `${missing.length} things`} to fix. Nobody has to watch a video that misses the brief.`;
  if ($('outcome').textContent !== outcome) $('outcome').textContent = outcome;
}

function fit() {
  editor.style.height = '0';
  editor.style.height = `${editor.scrollHeight}px`;
}

editor.addEventListener('input', () => {
  takeButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  runCheck();
  fit();
});
takeButtons.forEach((button, index) => button.addEventListener('click', () => {
  takeButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  editor.value = takes[index]!.transcript;
  runCheck();
  fit();
}));
editor.value = takes[0].transcript;
runCheck();
fit();
new ResizeObserver(fit).observe(marks);
document.fonts?.ready.then(fit);

/* ---------- the review ---------- */

const review = $('review');
const reviewScreen = $('review-phone').querySelector('.screen')!;
let token = 'mic';
let shownBoard = '';

function openReview(next: string, scroll = false) {
  token = next;
  const brief = briefs.find(item => item.slug === token);
  if (!brief) return;
  paint(review, brief);
  $('review-phone').classList.remove('live');
  const page = frame(`${base}review/?token=${token}`, 'Reviewer page, running on sample data');
  page.addEventListener('load', () => $('review-phone').classList.add('live'));
  reviewScreen.replaceChildren(page);
  tick();
  if (scroll) review.scrollIntoView();
}

function tick() {
  const round = getDemoRound(token);
  if (!round) return;
  const { ratingCount, reviewerCount } = demoProgress(round);
  const isClosed = Boolean(round.closedAt);
  const words = isClosed
    ? `${count(ratingCount, 'rating')} from ${count(reviewerCount, 'person', 'people')}.`
    : ratingCount === 0
      ? 'The round is open. Waiting for the first rating.'
      : `${count(ratingCount, 'rating')} from ${count(reviewerCount, 'person', 'people')}. Scores stay hidden until the round closes.`;
  if ($('tally').textContent !== words) $('tally').textContent = words;
  $('close-round').textContent = isClosed ? 'Start a new round' : 'Close the round';
  $('board').hidden = !isClosed;
  const key = isClosed ? `${token}${round.closedAt}` : '';
  if (key === shownBoard) return;
  shownBoard = key;
  $('board').replaceChildren(...(isClosed ? demoScoreboard(round) : []).map((entry, index) => {
    const row = el('li', {},
      el('span', { className: 'rank', textContent: String(entry.rank) }),
      el('span', {}, entry.creatorDisplayName, el('small', { textContent: count(entry.ratingCount, 'rating') })),
      el('span', { className: 'average', textContent: entry.averageScore.toFixed(1) }));
    row.style.setProperty('--i', String(index));
    return row;
  }));
}

$('close-round').addEventListener('click', () => {
  if (getDemoRound(token)?.closedAt) openDemoRound(token);
  else closeDemoRound(token);
  openReview(token);
});

let seen = false;
new IntersectionObserver((entries, observer) => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  observer.disconnect();
  if (seen) return;
  seen = true;
  // A round the visitor opened from the app takes this spot; otherwise start a fresh one.
  if (!reviewScreen.querySelector('iframe')) {
    openDemoRound(token);
    openReview(token);
  }
}, { rootMargin: '300px' }).observe(review);
setInterval(() => { if (!document.hidden) tick(); }, 1000);

/* ---------- the pay ---------- */

const slider = $<HTMLInputElement>('followers');
const rows = briefs.map(brief => {
  const amount = el('b');
  const note = el('small');
  $('prices').append(el('li', {},
    el('img', { src: `${base}art/${brief.slug}.webp`, alt: '', width: 84, height: 84, loading: 'lazy' }),
    el('div', {}, el('strong', { textContent: `${brief.brandName} ${brief.productName}` }), el('small', { textContent: brief.type === 'UGC' ? 'UGC brief' : 'Influencer brief' })),
    el('div', { className: 'amount' }, amount, note)));
  return { brief, amount, note };
});

function price() {
  const followers = followersAt(Number(slider.value));
  const score = clapScoreFor(followers);
  $('followers-out').textContent = followers.toLocaleString('en-US');
  slider.setAttribute('aria-valuetext', `${followers.toLocaleString('en-US')} followers`);
  $('score').textContent = `${score.toFixed(1)}x`;
  $('score-note').textContent = followers < 10_000
    ? 'Influencer briefs open at 10,000 followers. UGC briefs are open to everyone.'
    : followers < 50_000 ? 'From 10,000 followers, Influencer briefs pay half as much again.' : 'From 50,000 followers, Influencer briefs pay double.';
  for (const { brief, amount, note } of rows) {
    const payout = payoutFor(brief, followers);
    amount.textContent = payout === null ? 'Locked' : formatCurrency(payout);
    note.textContent = brief.type === 'UGC' ? 'Flat price'
      : payout === null ? 'Opens at 10,000' : `${formatCurrency(brief.basePayoutCents)} × ${score.toFixed(1)}`;
  }
}
slider.addEventListener('input', price);
price();

/* ---------- pick one ---------- */

$('hand').append(...briefs.map((brief, index) => {
  const node = card(brief);
  node.style.setProperty('--k', String(index - (briefs.length - 1) / 2));
  return node;
}));
