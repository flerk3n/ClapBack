import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyDeliverablesStructured } from '../src/services/llmVerifier';
import { findSpokenPhrase } from '../src/shared/phraseMatching';
import { db } from '../src/db/memoryDb';

const heard = (transcript: string, phrase: string) => findSpokenPhrase(transcript, phrase)?.text ?? null;

test('matches the spellings speech-to-text actually returns', () => {
  assert.equal(heard('I have been using Glow Pop all week', 'GlowPop'), 'Glow Pop');
  assert.equal(heard('it is twenty percent off right now', '20% off'), 'twenty percent off');
  assert.equal(heard('use clap twenty at checkout', 'CLAP20'), 'clap twenty');
  assert.equal(heard('use CLAP-20, seriously', 'CLAP20'), 'CLAP-20');
  assert.equal(heard('get twenty-five % off', '25% off'), 'twenty-five % off');
  assert.equal(heard('a stop at Café Noir', 'cafe noir'), 'Café Noir');
});

test('only matches whole words', () => {
  assert.equal(heard('120% office energy', '20% off'), null);
  assert.equal(heard('20% office energy', '20% off'), null);
  assert.equal(heard('CLAP200 is the wrong code', 'CLAP20'), null);
  assert.equal(heard('glow in the dark pop', 'GlowPop'), null);
});

test('restarts after a false start and ignores empty phrases', () => {
  assert.equal(heard('glow glow pop', 'GlowPop'), 'glow pop');
  assert.equal(heard('anything', ' … '), null);
  assert.equal(heard('', 'GlowPop'), null);
});

test('spoken-phrase bounties pass or fail without calling a model', async () => {
  const bounty = db.getBounties().find(item => item.brandName === 'GlowPop')!;
  const verify = (transcript: string) =>
    verifyDeliverablesStructured(bounty.brief, bounty.deliverables, transcript, { durationSeconds: 24 });

  const passed = await verify('This is Glow Pop. Twenty percent off with code clap twenty.');
  assert.equal(passed.passed, true);
  const failed = await verify('This is Glow Pop and it is twenty percent off.');
  assert.equal(failed.passed, false);
  assert.deepEqual(failed.checks.map(check => check.passed), [true, true, false]);
  assert.match(failed.failureMessage ?? '', /CLAP20/);
});
