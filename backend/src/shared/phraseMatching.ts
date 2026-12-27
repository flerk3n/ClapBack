/**
 * Phrase matching for SPOKEN_PHRASE Deliverables.
 *
 * Speech-to-text rarely spells a brand the way its brief does: "GlowPop" comes back as
 * "Glow Pop", "20% off" as "twenty percent off", "CLAP20" as "clap twenty". Matching runs on
 * whole spoken words with spacing, casing, punctuation, accents and number words normalised,
 * and reports where in the original transcript the phrase was heard.
 *
 * This file has no imports on purpose: the website and the in-browser app run the same code.
 */

export interface PhraseMatch {
  /** Exact transcript text that satisfied the phrase. */
  text: string;
  start: number;
  end: number;
}

interface Token {
  value: string;
  start: number;
  end: number;
}

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

function tokenize(text: string): Token[] {
  const words: Token[] = [];
  const pattern = /[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{M}]+)*|%/gu;
  for (const match of text.matchAll(pattern)) {
    const value = match[0]
      .normalize('NFKD')
      .replace(/[\p{M}'’]/gu, '')
      .toLowerCase();
    words.push({
      value: value === 'percent' ? '%' : value,
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  const tokens: Token[] = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]!;
    const tens = TENS[word.value];
    const units = UNITS[word.value];
    if (tens !== undefined) {
      const next = words[index + 1];
      const nextUnits = next ? UNITS[next.value] : undefined;
      if (next && nextUnits !== undefined && nextUnits > 0 && nextUnits < 10) {
        tokens.push({ value: String(tens + nextUnits), start: word.start, end: next.end });
        index += 1;
        continue;
      }
      tokens.push({ ...word, value: String(tens) });
    } else if (units !== undefined) {
      tokens.push({ ...word, value: String(units) });
    } else {
      tokens.push(word);
    }
  }
  return tokens;
}

/** Finds the first place a phrase was spoken, or null when it never was. */
export function findSpokenPhrase(transcript: string, phrase: string): PhraseMatch | null {
  const target = tokenize(phrase).map(token => token.value).join('');
  if (!target) return null;

  const tokens = tokenize(transcript);
  for (let first = 0; first < tokens.length; first += 1) {
    let heard = '';
    for (let last = first; last < tokens.length && heard.length < target.length; last += 1) {
      heard += tokens[last]!.value;
      if (heard === target) {
        const start = tokens[first]!.start;
        const end = tokens[last]!.end;
        return { text: transcript.slice(start, end), start, end };
      }
      if (!target.startsWith(heard)) break;
    }
  }
  return null;
}
