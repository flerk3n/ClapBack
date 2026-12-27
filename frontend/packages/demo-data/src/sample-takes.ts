/**
 * Sample recordings for the in-browser app and the website.
 *
 * Every bounty has one take that misses something the brand asked for and one that covers it all,
 * so the check can be seen doing both of its jobs. Spoken phrases are matched for real; the
 * relevance verdicts below stand in for the model call the server makes.
 */
export type SampleTake = {
  id: string;
  fileName: string;
  /** What a creator would remember about this take. */
  note: string;
  transcript: string;
  durationSeconds: number;
  sizeBytes: number;
  clip: string;
  relevance: Record<string, { passed: boolean; evidence: string; confidence: number }>;
};

const MB = 1024 * 1024;

export const bountySlugs: Record<string, string> = {
  'b4fd66c8-8434-4a12-814b-b9c04f835900': 'serum',
  'ccfbe460-c852-49f8-a2fd-0032e7553f61': 'trainer',
  '4cd42158-b24b-493b-b945-87385627a735': 'onigiri',
  '8b0cce8a-761e-40e4-930e-1941a670f920': 'mic',
  '195509a2-2a00-4ba5-bf4a-383599e5cc64': 'tote',
};

const take = (
  slug: string,
  index: 1 | 2,
  note: string,
  transcript: string,
  durationSeconds: number,
  relevance: SampleTake['relevance'] = {},
): SampleTake => ({
  id: `${slug}-take-${index}`,
  fileName: `${slug}-take-${index}.mp4`,
  note,
  transcript,
  durationSeconds,
  sizeBytes: Math.round(durationSeconds * 0.62 * MB),
  clip: `${slug}-1.mp4`,
  relevance,
});

export const sampleTakes: Record<string, [SampleTake, SampleTake]> = {
  serum: [
    take('serum', 1, 'Forgot to say the code',
      'Okay so my skin has been so dry this week and this Glow Pop serum honestly fixed it overnight. It’s light, it’s not sticky, and it’s twenty percent off right now. Go get it.', 23),
    take('serum', 2, 'Says everything',
      'Okay so my skin has been so dry this week and this Glow Pop serum honestly fixed it overnight. It’s light, it’s not sticky, and it’s twenty percent off right now with the code clap twenty.', 26),
  ],
  trainer: [
    take('trainer', 1, 'Talks looks, not comfort',
      'These are the Aster Run Form 02s. Look at that green on the sole. I have worn them with everything I own this week.', 18,
      { comfort: { passed: false, evidence: 'Only the look of the shoe is described. Nothing about how it feels to wear.', confidence: 0.92 } }),
    take('trainer', 2, 'Says everything',
      'These are the Aster Run Form 02s. I did ten K on Sunday, then wore them until midnight, and my feet did not complain once.', 21,
      { comfort: { passed: true, evidence: '“wore them until midnight, and my feet did not complain once”', confidence: 0.94 } }),
  ],
  onigiri: [
    take('onigiri', 1, 'Cut before the first bite',
      'Nori House sent me the Tokyo Crunch Kit. You press the rice, wrap the nori, and it takes about four minutes.', 19,
      { reaction: { passed: false, evidence: 'The video ends on assembly. No first-bite reaction is heard.', confidence: 0.95 } }),
    take('onigiri', 2, 'Says everything',
      'Nori House sent me the Tokyo Crunch Kit. Okay, first bite. Oh. Oh that crunch is ridiculous, did you hear that?', 22,
      { reaction: { passed: true, evidence: '“Okay, first bite. Oh. Oh that crunch is ridiculous”', confidence: 0.96 } }),
  ],
  mic: [
    take('mic', 1, 'No before and after',
      'This is the Softbyte Pocket Mic Mini. It clips on, it is tiny, and the little fluffy bit is my favourite part.', 17,
      { sound: { passed: false, evidence: 'The microphone is described, but the sound is never compared.', confidence: 0.93 } }),
    take('mic', 2, 'Says everything',
      'This is my phone audio on a windy street. And this is the Softbyte Pocket Mic Mini, same street, same wind. Hear the difference?', 20,
      { sound: { passed: true, evidence: '“This is my phone audio on a windy street. And this is the Softbyte Pocket Mic Mini”', confidence: 0.95 } }),
  ],
  tote: [
    take('tote', 1, 'Only shows two things',
      'What is in my Still Sunday tote today: tulips, because it is Friday, and my water bottle. That is it.', 16,
      { items: { passed: false, evidence: 'Two items are named: tulips and a water bottle. The brand asked for three.', confidence: 0.94 } }),
    take('tote', 2, 'Says everything',
      'What is in my Still Sunday tote today: tulips, because it is Friday, my water bottle, and the notebook I never write in.', 19,
      { items: { passed: true, evidence: 'Three items are named: tulips, a water bottle and a notebook.', confidence: 0.96 } }),
  ],
};
