import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clapScoreFor, followersAt, payoutFor } from '../src/rules.ts';

test('ClapScore changes exactly at the published thresholds', () => {
  assert.deepEqual([9_999, 10_000, 49_999, 50_000].map(clapScoreFor), [1, 1.5, 1.5, 2]);
});

test('UGC pays the same for everyone, Influencer is locked then multiplied', () => {
  const ugc = { type: 'UGC', basePayoutCents: 15000 } as const;
  const influencer = { type: 'INFLUENCER', basePayoutCents: 18000 } as const;
  assert.deepEqual([500, 90_000].map(count => payoutFor(ugc, count)), [15000, 15000]);
  assert.deepEqual([9_999, 28_600, 50_000].map(count => payoutFor(influencer, count)), [null, 27000, 36000]);
});

test('the slider reaches every tier', () => {
  assert.equal(followersAt(0), 1000);
  assert.equal(followersAt(100), 250_000);
  const tiers = new Set(Array.from({ length: 101 }, (_, position) => clapScoreFor(followersAt(position))));
  assert.deepEqual([...tiers], [1, 1.5, 2]);
});
