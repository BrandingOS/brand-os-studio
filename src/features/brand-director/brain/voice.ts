/**
 * The voice: the lines a brand actually prints.
 *
 * There is no model at runtime, so nothing here is generated word by word. Every line was written
 * by hand into one of three banks, and this module is the CASTING: it picks, for one brand, the
 * lines that are true to its idea, true to its trade, and in the register its look can carry.
 *
 *   copy/sectorLines   lines only this trade could say, tagged with the concepts they serve
 *   copy/conceptLines  lines the idea earns whatever the trade, plus sentence frames that take
 *                      the trade's own nouns
 *   copy/tone          which registers a tone may use, and what it asks of a writer
 *
 * The hero line is the best line that serves BOTH the idea's concept and the trade; that is the
 * test a good poster passes. The rest of the set is mixed on purpose, so eight headlines never
 * read as eight versions of one sentence: at most one "Every …" line, no two lines opening on
 * the same word, and no line over seven words.
 *
 * Nothing claims a fact the owner did not give. A brand named in Arabic is spoken for in Arabic,
 * from `copy/arabic`, which is written in Arabic and not translated.
 */
import type { WriteVoice } from '../core/contracts';
import { rng } from '../core/rng';
import type { ConceptId, Voice } from '../core/types';
import { ARABIC_COPY, ARABIC_DO, ARABIC_DONT, ARABIC_LABELS, ARABIC_PRINCIPLES, ARABIC_TONE, arabicCalls } from './copy/arabic';
import { CONCEPT_COPY, STRUCTURES } from './copy/conceptLines';
import { SECTOR_COPY, type Register } from './copy/sectorLines';
import { ALWAYS_DO, NEVER_DO, REGISTER_FIT, TONE_GUIDE, toneFor } from './copy/tone';
import { sectorOf } from './sectors';

const wordCount = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const firstWord = (s: string): string => norm(s).split(' ')[0] ?? '';
const capFirst = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Trades whose noun is plural, so "{Trade} that grow{s} with you" drops the s. */
const PLURAL_TRADE = /^(groceries|drinks|sweets|events|toys|interiors|books|games|flowers|early years|candles)$/;

/**
 * A trade noun closer to what the owner actually sells than the sector's own: a meditation app files under
 * mental health, and its sign-off still must not say "Therapy".
 */
interface SaidTrade { sector: string; heard: RegExp; trade: string; avoid?: RegExp; calls?: string[] }
const SAID_TRADE: SaidTrade[] = [
  { sector: 'mental-health', heard: /\b(meditat\w*|mindful\w*)\b/i, trade: 'meditation', avoid: /\b(talk|session|listen\w*|say|said|couch)\b/i, calls: ['Start tonight', 'See how it works', 'Try a short one'] },
  { sector: 'mental-health', heard: /\bsleep\b/i, trade: 'sleep', avoid: /\b(talk|session|listen\w*|say|said|couch)\b/i, calls: ['Start tonight', 'See how it works', 'Try a short one'] },
  { sector: 'energy', heard: /\bsolar\b/i, trade: 'solar' }, { sector: 'sports', heard: /\bfootball\b/i, trade: 'football' }, { sector: 'sports', heard: /\b(running|run club)\b/i, trade: 'running' },
  { sector: 'pets', heard: /\b(vet|veterinar\w*)\b/i, trade: 'vet care' }, { sector: 'fragrance', heard: /\bperfume\w*\b/i, trade: 'perfume' },
  { sector: 'fragrance', heard: /\bcandle\w*\b/i, trade: 'candles' }, { sector: 'restaurant', heard: /\bpizza\b/i, trade: 'pizza' },
];

interface Candidate { text: string; score: number; kind: 'sector' | 'concept' | 'second' | 'frame'; register: Register }

export const writeVoice: WriteVoice = ({ brief, idea, school, seed, mute = [] }) => {
  const r = rng(`${seed}/voice/${idea.id}/${school}`);
  const tone = toneFor(school, brief.feel);
  const sector = sectorOf(brief.sector);
  const concept: ConceptId = CONCEPT_COPY[idea.concept] ? idea.concept : (brief.truths.find((t) => CONCEPT_COPY[t.concept])?.concept ?? 'clarity');
  const others = brief.truths.filter((t) => t.concept !== concept && CONCEPT_COPY[t.concept]);
  // A truth read out of the NAME can steer a line, but it is too thin to speak in its own words:
  // "Bolt Couriers" is not an energy company.
  const spoken = others.filter((t) => t.from !== 'name');

  if (brief.script === 'arabic') return arabicVoice(brief.name, concept, spoken.map((t) => t.concept), sector.industry, SECTOR_COPY[sector.id]?.ar, tone, r);

  const sc = SECTOR_COPY[sector.id] ?? SECTOR_COPY.general;
  const cc = CONCEPT_COPY[concept];
  const general = sector.id === 'general';
  const said = SAID_TRADE.find((t) => t.sector === sector.id && t.heard.test(brief.about));
  const trade = said?.trade ?? sc.trade;
  const fill = (text: string): string => text
    .replace(/\{product\}/g, sector.copy.product).replace(/\{products\}/g, sector.copy.products).replace(/\{verb\}/g, sector.copy.verb)
    .replace(/\{moment\}/g, sector.copy.moment).replace(/\{place\}/g, sector.copy.place)
    .replace(/\{Trade\}/g, capFirst(trade)).replace(/\{trade\}/g, trade).replace(/\{s\}/g, PLURAL_TRADE.test(trade) ? '' : 's')
    .replace(/\{Name\}/g, brief.name);
  const fit = REGISTER_FIT[tone];

  /* every line that could be said, scored for this brand */
  const pool: Candidate[] = [];
  const weightOf = new Map(others.map((t) => [t.concept, t.weight]));
  for (const l of sc.lines) {
    const serves = l.concepts.includes(concept) ? 4 : 0;
    const echoes = l.concepts.reduce((sum, c) => sum + (weightOf.get(c) ?? 0) * 1.2, 0);
    // The general bank has no trade in it, so it never outranks the idea's own lines.
    pool.push({ text: l.text, kind: 'sector', register: l.register, score: (general ? serves * 0.5 : serves) + echoes + fit[l.register] + r() * 1.2 });
  }
  for (const l of cc.lines) {
    const slotted = l.text.includes('{');
    if (slotted && general) continue;
    pool.push({ text: fill(l.text), kind: 'concept', register: l.register, score: 3 + fit[l.register] + r() * 1.2 - (slotted ? 1.2 : 0) });
  }
  spoken.slice(0, 2).forEach((t, i) => {
    for (const l of CONCEPT_COPY[t.concept].lines) {
      if (l.text.includes('{')) continue;
      pool.push({ text: l.text, kind: 'second', register: l.register, score: 1.2 - i * 0.5 + t.weight + fit[l.register] + r() * 1.2 });
    }
  });
  if (!general) {
    for (const f of STRUCTURES) {
      const suits = f.needs.length === 0 || f.needs.includes(concept) || spoken.some((t) => f.needs.includes(t.concept));
      if (!suits) continue;
      pool.push({ text: fill(f.text), kind: 'frame', register: f.register, score: 1.6 + (f.needs.includes(concept) ? 1.4 : 0) + fit[f.register] + r() * 1.2 });
    }
  }

  /* cast: the hero serves idea and trade; the rest are mixed by kind */
  const usable = pool.filter((c) => wordCount(c.text) <= 7 && fit[c.register] > -1.5 && !said?.avoid?.test(c.text)).sort((a, b) => b.score - a.score);
  const headlines: string[] = [];
  const seen = new Set<string>();
  const openers = new Set<string>();
  const quota: Record<Candidate['kind'], number> = { sector: general ? 2 : 4, concept: 3, second: 2, frame: 1 };
  const take = (c: Candidate, strict: boolean): boolean => {
    const key = norm(c.text);
    const opener = firstWord(c.text);
    if (seen.has(key)) return false;
    if (strict && (quota[c.kind] <= 0 || openers.has(opener))) return false;
    seen.add(key); openers.add(opener); quota[c.kind] -= 1;
    headlines.push(c.text);
    return true;
  };
  const hero = usable.find((c) => c.kind === 'sector' || c.kind === 'concept') ?? usable[0];
  if (hero) take(hero, false);
  for (const c of usable) { if (headlines.length >= 8) break; take(c, true); }
  // A thin pool (a formal tone vetoes a lot) is topped up without the mixing rules, then without the veto.
  for (const c of usable) { if (headlines.length >= 6) break; take(c, false); }
  for (const c of [...pool].sort((a, b) => b.score - a.score)) { if (headlines.length >= 6) break; if (wordCount(c.text) <= 7 && !said?.avoid?.test(c.text)) take(c, false); }

  /* sign-off, support, furniture */
  // A sign-off rests on what the owner SAID. An idea built on a meaning in the name can play in the headlines,
  // but "Delivery for the whole street" is not a promise a freight firm called Union ever made.
  const fromName = brief.truths.find((t) => t.concept === concept)?.from === 'name';
  const vouched = spoken.find((t) => !mute.includes(t.concept));
  const sign = (fromName || mute.includes(concept)) && vouched ? CONCEPT_COPY[vouched.concept] : cc;
  // Four words or fewer from the idea's own lines can sign off too: two fixed taglines per concept meant
  // every steady brand ended up saying "As promised."
  const short = sign.lines.filter((l) => !l.text.includes('{') && wordCount(l.text) <= 4 && l.register !== '^' && fit[l.register] >= 0).map((l) => l.text);
  const signoffs = (general ? [...sign.taglines, ...short] : [fill(sign.tail), ...sign.taglines, ...short]).filter((t) => !seen.has(norm(t)) && wordCount(t) <= 7);
  const tagline = signoffs.length ? r.pick(signoffs) : sign.taglines[0];
  const slotted = fill(cc.support);
  const support = general || wordCount(slotted) > 16 ? cc.plain : slotted;

  const guide = TONE_GUIDE[tone];
  const second = spoken[0] ? CONCEPT_COPY[spoken[0].concept] : undefined;
  const principles = [cc.principle, guide.principle, { title: idea.title, detail: idea.levels.voice }];
  if (second && second.principle.title !== cc.principle.title) principles.push(second.principle);

  const voice: Voice = {
    tone,
    tagline,
    headlines,
    support,
    calls: said?.calls ?? sc.calls.slice(0, 3),
    labels: [...sector.copy.labels.slice(0, 4), 'No. 01'],
    principles,
    doList: [cc.doThis, ...guide.doList, ALWAYS_DO],
    dontList: [...guide.dontList, general ? 'No borrowed phrases; say the specific thing.' : `No stock ${trade} phrases; say the specific thing.`, NEVER_DO],
  };
  return voice;
};

function arabicVoice(name: string, concept: ConceptId, others: ConceptId[], industry: string, tradeAr: string | undefined, tone: Voice['tone'], r: ReturnType<typeof rng>): Voice {
  const cc = ARABIC_COPY[concept] ?? ARABIC_COPY.clarity;
  const headlines: string[] = [];
  const add = (line: string): void => { if (!headlines.includes(line) && headlines.length < 8) headlines.push(line); };
  // The idea's own lines lead; the brand's other truths fill the set, strongest first.
  const lead = r.shuffle(cc.lines);
  add(lead[0]);
  const rest = others.filter((c) => ARABIC_COPY[c]).slice(0, 3);
  lead.slice(1).forEach(add);
  for (let i = 0; i < 3; i++) for (const c of rest) add(ARABIC_COPY[c].lines[i]);
  if (tradeAr) add(`${tradeAr} ${cc.tail}.`);
  for (const c of ['trust', 'care', 'clarity']) { if (headlines.length >= 6) break; ARABIC_COPY[c].lines.forEach(add); }
  const withTrade = tradeAr ? `${tradeAr} ${cc.tail}.` : cc.tagline;
  const tagline = headlines.includes(cc.tagline) || r.chance(0.5) ? (headlines.includes(withTrade) ? `${name}. ${cc.tagline}` : withTrade) : cc.tagline;
  const toneRule = ARABIC_TONE[tone as keyof typeof ARABIC_TONE] ?? ARABIC_TONE.direct;
  return {
    tone,
    tagline,
    headlines,
    support: cc.support,
    calls: arabicCalls(industry),
    labels: tradeAr ? [tradeAr, ...ARABIC_LABELS] : [...ARABIC_LABELS],
    principles: [toneRule, ...ARABIC_PRINCIPLES],
    doList: [...ARABIC_DO],
    dontList: [...ARABIC_DONT],
  };
}
