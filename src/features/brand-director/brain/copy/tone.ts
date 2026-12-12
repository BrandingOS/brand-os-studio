/**
 * Tone: how a brand speaks, as one of the product's nine TONE ids, and what that tone asks of a
 * writer. The look a brand is cast in (its school) sets the starting tone, because a voice that
 * fights its typeface is the commonest way an identity falls apart; the brief's own feel can then
 * pull it one step; only a brief that is plainly loud or plainly grave overrides the school.
 *
 * `REGISTER_FIT` is the casting table for lines: every line in the banks is marked loud, quiet,
 * dry, formal or plain, and a tone scores each mark. A strongly negative score is a veto, which is
 * how a law firm never gets "More. Obviously."
 */
import type { Feel } from '../../core/types';
import type { Register } from './sectorLines';

export type ToneId = 'formal' | 'conversational' | 'warm' | 'direct' | 'witty' | 'inspiring' | 'calm' | 'energetic' | 'authoritative';

const BY_SCHOOL: Record<string, ToneId> = {
  'dark-precision': 'direct', 'soft-editorial': 'calm', 'chunky-pop': 'witty', 'poster-modernist': 'direct', 'institutional-neon': 'authoritative',
  'heritage-crest': 'formal', 'illustrated-world': 'conversational', 'dream-gradient': 'inspiring', 'earth-collage': 'warm', 'structural-mono': 'direct',
  apothecary: 'calm', 'stripe-heritage': 'conversational', 'kinetic-civic': 'energetic',
};

function fromFeel(f: Feel): ToneId {
  if (f.gravity > 0.55) return f.era < -0.2 ? 'formal' : 'authoritative';
  if (f.energy > 0.5) return f.gravity < -0.2 ? 'witty' : 'energetic';
  if (f.energy < -0.35) return 'calm';
  if (f.gravity < -0.35) return 'conversational';
  if (f.order < -0.3) return 'warm';
  if (f.era > 0.5) return 'inspiring';
  return 'direct';
}

export function toneFor(school: string, feel: Feel): ToneId {
  let tone = BY_SCHOOL[school] ?? fromFeel(feel);
  // A serious brief sobers a playful school; a playful one loosens a stiff school. One step only.
  if (feel.gravity >= 0.6) {
    if (tone === 'witty') tone = 'direct';
    else if (tone === 'energetic') tone = 'direct';
    else if (tone === 'conversational') tone = 'warm';
  } else if (feel.gravity <= -0.5) {
    if (tone === 'formal') tone = 'warm';
    else if (tone === 'authoritative') tone = 'conversational';
  }
  if (feel.energy <= -0.6 && (tone === 'energetic' || tone === 'witty')) tone = 'conversational';
  // "Loud, bold, fun" cannot be spoken for in a hush, whatever the school.
  if (feel.energy >= 0.6 && (tone === 'calm' || tone === 'warm' || tone === 'formal')) tone = feel.gravity >= 0.5 ? 'direct' : 'energetic';
  return tone;
}

export const REGISTER_FIT: Record<ToneId, Record<Register, number>> = {
  formal: { '=': 3, '': 2, '~': 1.5, '!': -2, '^': -5 },
  authoritative: { '=': 3, '': 2, '~': 1, '!': 0, '^': -4 },
  calm: { '~': 3, '': 2, '=': 1.5, '^': 0, '!': -5 },
  warm: { '~': 2.5, '': 2, '^': 1, '=': 0.5, '!': -1 },
  conversational: { '': 2.5, '^': 2, '~': 1.5, '!': 0.5, '=': -1 },
  direct: { '': 3, '!': 1.5, '=': 1.5, '~': 0.5, '^': 0 },
  witty: { '^': 3.5, '': 1.5, '!': 1.5, '~': 0.5, '=': -2 },
  energetic: { '!': 3.5, '': 2, '^': 1.5, '=': -1, '~': -2 },
  inspiring: { '': 2.5, '!': 1.5, '=': 1.5, '~': 1, '^': -1 },
};

export interface ToneGuide { principle: { title: string; detail: string }; doList: [string, string]; dontList: [string, string] }

export const TONE_GUIDE: Record<ToneId, ToneGuide> = {
  formal: {
    principle: { title: 'Good manners', detail: 'Full sentences, no slang, no exclamation marks.' },
    doList: ['Use complete sentences.', 'Address the reader as "you".'], dontList: ['No slang or abbreviations.', 'No jokes at the reader\'s expense.'],
  },
  conversational: {
    principle: { title: 'Talk like a person', detail: 'Write it the way you would say it across a table.' },
    doList: ['Use contractions.', 'Start a sentence with "And" or "But" when it helps.'], dontList: ['No office words: solutions, leverage, utilise.', 'No sentence you would not say out loud.'],
  },
  warm: {
    principle: { title: 'Kind first', detail: 'Open with the reader and close with a thank you.' },
    doList: ['Say please and thank you.', 'Use first names where you can.'], dontList: ['No scare tactics.', 'No cold, passive sentences.'],
  },
  direct: {
    principle: { title: 'Get to it', detail: 'Verb first, fact second, full stop.' },
    doList: ['Lead with the point.', 'Keep sentences under twelve words.'], dontList: ['No warm-up paragraphs.', 'No adjective doing a noun\'s job.'],
  },
  witty: {
    principle: { title: 'One joke per page', detail: 'Dry, quick and kind. If it needs explaining, cut it.' },
    doList: ['Let the second sentence undercut the first.', 'Keep the facts straight while the tone plays.'], dontList: ['No puns on the name.', 'No jokes about the customer.'],
  },
  inspiring: {
    principle: { title: 'Point upward', detail: 'Describe what becomes possible, in concrete terms.' },
    doList: ['End on the outcome.', 'Use one strong image per piece.'], dontList: ['No big word without a fact beside it.', 'No promise about tomorrow that we cannot keep.'],
  },
  calm: {
    principle: { title: 'Speak quietly', detail: 'Short, even sentences with room around them.' },
    doList: ['Leave white space after a headline.', 'Choose lower case where a shout would be easy.'], dontList: ['No urgency: no "now", no "hurry", no countdowns.', 'No exclamation marks.'],
  },
  energetic: {
    principle: { title: 'Keep it moving', detail: 'Short lines, active verbs, one idea per breath.' },
    doList: ['Start with a verb.', 'Use rhythm: three beats, then stop.'], dontList: ['No long clauses hanging off a sentence.', 'No shouting in capitals; the words do the work.'],
  },
  authoritative: {
    principle: { title: 'Earn it', detail: 'State what is known, plainly, and stop.' },
    doList: ['State facts without hedging.', 'Say where a claim comes from.'], dontList: ['No "maybe", "perhaps" or "hopefully".', 'No hype words.'],
  },
};

export const ALWAYS_DO = 'Read every line aloud before it goes out.';
export const NEVER_DO = 'Never claim what we cannot show.';
