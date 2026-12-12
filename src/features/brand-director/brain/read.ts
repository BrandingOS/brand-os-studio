/**
 * Reading the brief: one free sentence and a name become facts with evidence.
 *
 * Whole words only (so "caring" never reads as "car"), accents and Arabic spellings folded, and
 * negation respected: "not corporate", "no jargon" and "without the fuss" each say something, and
 * it is the opposite of what a keyword match would hear. Words that owners only ever mention in
 * order to remove them (fuss, jargon, hassle) count wherever they appear.
 *
 * Every truth taken from the sentence carries the owner's own word, because the rest of the
 * Director argues from it ("you wrote slow, so…"). What the sentence does not say is filled from
 * the name, then from the trade, and marked as such. Nothing here guesses silently: an empty or
 * unreadable brief still returns a brief, on the general trade, led by the name.
 */
import type { ReadBrief } from '../core/contracts';
import type { Brief, ConceptId, Feel, SectorId, Truth } from '../core/types';
import { CONCEPT_LIST, CONCEPTS_BY_ID } from './concepts';
import { analyzeName, fold, isArabic, stems } from './names';
import { SECTOR_LIST, SECTORS_BY_ID, sectorOf } from './sectors';

/* ── tokens ────────────────────────────────────────────────────────── */

interface Token { t: string; raw: string; clause: number }

const CLAUSE_WORDS = new Set(['but', 'yet', 'though', 'although', 'however', 'لكن', 'بس', 'انما']);

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  const re = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
  let clause = 0;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const gap = text.slice(last, m.index);
    if (/[.,;:!?()\n—–،؛؟]|\s-\s/.test(gap)) clause++;
    last = m.index + m[0].length;
    const t = fold(m[0]);
    if (!t) continue;
    if (CLAUSE_WORDS.has(t)) { clause++; continue; }
    for (const piece of t.split(' ')) out.push({ t: piece, raw: m[0], clause });
  }
  return out;
}

/** Words whose endings look like suffixes and are not: "flower" is not something that flows. */
const NO_STEM = new Set('flower water paper butter summer winter dinner letter number tower shower matter later after never ever over under other order offer cover river silver copper leather weather feather father mother brother sister daughter user customer super proper center centre timber during morning evening nothing something everything anything thing king ring spring string bring wedding clothing living feeling being ceiling need feed bed red breed hundred sacred family only early ready really holy rely supply apply fly best rest west test nest guest quest forest interest business witness illness princess less dress press process address glass class grass pass mass boss loss cross bus plus bonus status virus always perhaps news series basis this his its was has does goes easy busy city body copy story baker maker layer player prayer buyer lawyer flyer dryer wiser'.split(' '));

/* ── dictionaries ──────────────────────────────────────────────────── */

interface Entry<T> { words: string[]; value: T; weak: boolean }
interface Match<T> { at: number; len: number; value: T; weak: boolean }

class Dict<T> {
  private byFirst = new Map<string, Entry<T>[]>();
  readonly singles = new Set<string>();
  add(phrase: string, value: T): void {
    const weak = phrase.startsWith('~');
    const words = fold(weak ? phrase.slice(1) : phrase).split(' ').filter(Boolean);
    if (!words.length) return;
    if (words.length === 1) this.singles.add(words[0]);
    const bucket = this.byFirst.get(words[0]);
    const entry = { words, value, weak };
    if (bucket) bucket.push(entry); else this.byFirst.set(words[0], [entry]);
  }
  /** Longest phrase first; every value listed under that phrase is returned. */
  scan(tokens: Token[], forms: (t: string) => string[]): Match<T>[] {
    const out: Match<T>[] = [];
    for (let i = 0; i < tokens.length;) {
      let best: Entry<T>[] = [];
      let bestLen = 0;
      for (const first of forms(tokens[i].t)) {
        for (const e of this.byFirst.get(first) ?? []) {
          const n = e.words.length;
          if (n < bestLen || i + n > tokens.length) continue;
          let ok = true;
          for (let k = 1; k < n && ok; k++) ok = tokens[i + k].clause === tokens[i].clause && forms(tokens[i + k].t).includes(e.words[k]);
          if (!ok) continue;
          if (n > bestLen) { best = [e]; bestLen = n; } else best.push(e);
        }
      }
      for (const e of best) out.push({ at: i, len: bestLen, value: e.value, weak: e.weak });
      i += Math.max(1, bestLen);
    }
    return out;
  }
}

const SECTOR_DICT = new Dict<SectorId>();
for (const s of SECTOR_LIST) for (const w of s.words) SECTOR_DICT.add(w, s.id);
const CONCEPT_DICT = new Dict<ConceptId>();
for (const c of CONCEPT_LIST) for (const w of c.words) CONCEPT_DICT.add(w, c.id);

/** Words that are only ever mentioned to be removed: they speak for the concept on the other side. */
const ALWAYS_AGAINST: Record<string, ConceptId> = {
  fuss: 'simplicity', faff: 'simplicity', hassle: 'simplicity', clutter: 'simplicity', paperwork: 'simplicity', 'red tape': 'simplicity', gimmicks: 'simplicity', frills: 'simplicity',
  jargon: 'clarity', buzzwords: 'clarity', 'hidden fees': 'clarity', 'small print': 'clarity', 'fine print': 'clarity', guesswork: 'clarity', greenwashing: 'clarity', nonsense: 'clarity',
  stuffy: 'openness', pretentious: 'openness', snobbery: 'openness', snobby: 'openness', gatekeeping: 'openness', gatekeepers: 'openness', elitist: 'openness',
  boring: 'joy', bland: 'joy', dull: 'joy', beige: 'joy',
  additives: 'nature', preservatives: 'nature', nasties: 'nature', pesticides: 'nature',
  shortcuts: 'craft', 'mass produced': 'craft', 'cookie cutter': 'craft', 'one size fits all': 'craft',
  middlemen: 'connection', middleman: 'connection', faceless: 'warmth', drama: 'calm', spam: 'trust',
  تعقيد: 'simplicity', روتين: 'simplicity', وسطاء: 'connection', 'مواد حافظة': 'nature',
};
/** Words that speak for the other side only when the sentence turns them down: "not corporate", "never rushed". */
const AGAINST_WHEN_NEGATED: Record<string, ConceptId> = {
  corporate: 'warmth', cold: 'warmth', clinical: 'warmth', impersonal: 'warmth',
  rush: 'patience', rushed: 'patience', rushing: 'patience', hurry: 'patience', hurried: 'patience', fast: 'patience', quick: 'patience', instant: 'patience',
  waiting: 'speed', wait: 'speed', queues: 'speed', queue: 'speed', delays: 'speed', delay: 'speed', slow: 'speed',
  complicated: 'simplicity', complex: 'simplicity', confusing: 'simplicity', complexity: 'simplicity', fancy: 'simplicity', flashy: 'simplicity', trendy: 'simplicity', bloat: 'simplicity', bloated: 'simplicity',
  stress: 'calm', stressful: 'calm', noise: 'calm', loud: 'calm', pressure: 'calm', scary: 'calm', fear: 'calm', afraid: 'calm', panic: 'calm', pain: 'calm', tears: 'calm',
  chemicals: 'nature', artificial: 'nature', synthetic: 'nature', waste: 'nature', plastic: 'nature', sugar: 'nature',
  serious: 'play', formal: 'play', grown: 'play',
  expensive: 'openness', pricey: 'openness', intimidating: 'openness', exclusive: 'openness', judgement: 'openness', judgment: 'openness', appointment: 'openness', appointments: 'openness',
  ordinary: 'rebellion', generic: 'rebellion', average: 'rebellion', usual: 'rebellion', normal: 'rebellion', rules: 'rebellion', typical: 'rebellion',
  alone: 'community', lost: 'guidance', strings: 'freedom', contract: 'freedom', contracts: 'freedom', limits: 'freedom', borders: 'freedom', boss: 'freedom', commitment: 'freedom',
  fees: 'clarity', surprises: 'clarity', secrets: 'clarity', catches: 'clarity', catch: 'clarity', compromise: 'precision', compromises: 'precision', quiet: 'energy',
  fake: 'trust', lies: 'trust', excuses: 'trust', downtime: 'trust',
};
const AGAINST_DICT = new Dict<{ concept: ConceptId; always: boolean }>();
for (const [w, concept] of Object.entries(ALWAYS_AGAINST)) AGAINST_DICT.add(w, { concept, always: true });
for (const [w, concept] of Object.entries(AGAINST_WHEN_NEGATED)) AGAINST_DICT.add(w, { concept, always: false });

const F = (energy = 0, gravity = 0, order = 0, era = 0, rank = 0): Feel => ({ energy, gravity, order, era, rank });
/** Temperament words: they move the dials without being an idea in themselves. */
const FEEL_WORDS: Array<[string, Feel]> = [
  ['bold|loud|punchy|vivid|colourful|colorful|maximal|جريء|صاخب', F(0.6)],
  ['quiet|understated|subtle|minimal|minimalist|discreet|low key|هادئ|بسيط', F(-0.55, 0, 0.2)],
  ['playful|fun|cheeky|silly|quirky|whimsical|kids|children|مرح|لعوب|اطفال', F(0.2, -0.7)],
  ['serious|professional|formal|corporate|institutional|established|رسمي|احترافي|مهني', F(0, 0.6, 0.35)],
  ['friendly|casual|relaxed|laid back|approachable|down to earth|neighbourly|ودود|عفوي', F(0, -0.45, -0.2, 0, -0.2)],
  ['luxury|luxurious|high end|premium|exclusive|fine|couture|haute|upmarket|فاخر|فاخرة|فخم|راقي|راقية', F(-0.1, 0.3, 0, 0, 0.75)],
  ['affordable|cheap|budget|low cost|no frills|everyday|for everyone|value|اقتصادي|رخيص|في المتناول', F(0.1, -0.2, 0, 0, -0.65)],
  ['modern|contemporary|new|fresh take|عصري|حديث|حديثة', F(0, 0, 0.1, 0.5)],
  ['futuristic|cutting edge|tech|high tech|digital|ai|next gen|مستقبلي|رقمي|تقني', F(0, 0, 0.35, 0.8)],
  ['traditional|classic|vintage|retro|old school|heritage|timeless|nostalgic|antique|تقليدي|تراثي|كلاسيكي|زمان|عريق', F(0, 0.15, 0, -0.7)],
  ['handmade|organic|natural|rustic|earthy|homemade|raw|wild|يدوي|طبيعي|عضوي|بلدي', F(0, 0, -0.65, -0.2)],
  ['technical|engineered|precise|scientific|data driven|systematic|rigorous|دقيق|علمي|هندسي', F(0, 0.25, 0.65)],
  ['elegant|refined|sophisticated|graceful|chic|انيق|انيقة', F(-0.25, 0.25, 0, 0, 0.5)],
  ['young|youth|youthful|gen z|students|teens|شباب|شبابي', F(0.35, -0.4, 0, 0.3)],
  ['punk|rebel|rebellious|edgy|underground|raw|متمرد', F(0.7, -0.2, -0.45, 0.2)],
  ['calm|gentle|soft|slow|peaceful|serene|رايق|ناعم', F(-0.5, 0, -0.2)],
  ['boutique|small|tiny|independent|indie|صغير|مستقل', F(-0.2, -0.1, -0.2, 0, 0.2)],
  ['fast|energetic|dynamic|high energy|سريع|نشيط', F(0.5, 0, 0.1, 0.2)],
  ['warm|cosy|cozy|homely|دافئ|دافي', F(-0.1, -0.3, -0.35, -0.15)],
];
const FEEL_DICT = new Dict<Feel>();
for (const [words, f] of FEEL_WORDS) for (const w of words.split('|')) FEEL_DICT.add(w, f);

const one = (pairs: Array<[string, string]>): Dict<string> => {
  const d = new Dict<string>();
  for (const [words, id] of pairs) for (const w of words.split('|')) d.add(w, id);
  return d;
};
const AUDIENCE_DICT = one([
  ['families|family|parents|mums|moms|dads|households|عائلات|عائلة|اسر|امهات', 'families'],
  ['young adults|gen z|millennials|twenty somethings|young people|شباب', 'young-adults'],
  ['professionals|busy people|office workers|commuters|executives|موظفين|مهنيين', 'professionals'],
  ['creatives|designers|artists|makers|writers|photographers|musicians|مبدعين|فنانين|مصممين', 'creatives'],
  ['students|learners|graduates|pupils|طلاب|طلبة', 'students'],
  ['small businesses|small business|freelancers|freelancer|self employed|sole traders|shop owners|independents|solopreneurs|restaurants owners|مستقلين|اصحاب المشاريع|مشاريع صغيرة', 'small-business'],
  ['startups|founders|scale ups|شركات ناشئة|رواد اعمال', 'startups'],
  ['enterprise|enterprises|corporates|large companies|big companies|corporations|شركات كبرى|مؤسسات كبرى', 'enterprise'],
  ['agencies|studios', 'agencies'],
  ['developers|engineers|devs|programmers|مطورين|مبرمجين', 'developers'],
  ['government|schools|hospitals|public sector|councils|universities|جهات حكومية|حكومة', 'institutions'],
  ['collectors|connoisseurs|high net worth|vip|نخبة', 'luxury-buyers'],
  ['bargain|budget shoppers|deal hunters', 'value-seekers'],
  ['early adopters|geeks|tinkerers', 'early-adopters'],
  ['locals|neighbours|neighbors|neighbourhood|neighborhood|local community|our street|اهل الحي|جيران|الحي', 'local-community'],
  ['everyone|everybody|people|shoppers|للجميع|الناس', 'consumers'],
]);
const POSITION_DICT = one([
  ['premium|high end|upmarket|finest|راقي|راقية', 'premium'],
  ['luxury|luxurious|couture|haute|فاخر|فاخرة|فخم', 'luxury'],
  ['affordable|accessible|for everyone|for all|في المتناول|للجميع', 'accessible'],
  ['cheap|budget|low cost|best price|value|ارخص|اقتصادي', 'value'],
  ['alternative|challenger|different|unlike|against|rebel|مختلف', 'challenger'],
  ['largest|biggest|leading|number one|market leader|الاكبر|الاول', 'market-leader'],
  ['specialist|specialists|specialise|specialize|only|dedicated|experts in|متخصص|متخصصة', 'specialist'],
  ['innovative|innovation|first of its kind|new kind|pioneering|ai|مبتكر|ابتكار', 'innovator'],
  ['boutique|small batch|independent|family run|studio|handmade|بوتيك|يدوي', 'boutique'],
  ['everyday|daily|essentials|essential|corner shop|يومي|اساسي', 'everyday'],
  ['sustainable|eco|organic|recycled|zero waste|plant based|مستدام|عضوي', 'sustainable'],
  ['heritage|since|generations|traditional|established|century|تراث|عريق|اصيل', 'heritage'],
]);

/** Who a trade usually serves, when the sentence does not say. */
const AUDIENCE_BY_INDUSTRY: Record<string, string> = {
  'real-estate': 'families', hospitality: 'consumers', 'food-beverage': 'consumers', retail: 'consumers', fashion: 'consumers', 'health-wellness': 'families',
  fitness: 'young-adults', beauty: 'consumers', technology: 'professionals', saas: 'small-business', finance: 'professionals', legal: 'professionals',
  education: 'students', construction: 'consumers', manufacturing: 'enterprise', logistics: 'small-business', automotive: 'consumers', travel: 'consumers',
  media: 'consumers', marketing: 'small-business', 'non-profit': 'local-community', agriculture: 'consumers', energy: 'families', entertainment: 'young-adults',
  'professional-services': 'small-business',
};
const AUDIENCE_BY_SECTOR: Record<SectorId, string> = {
  kids: 'families', 'kids-education': 'families', pets: 'families', pharmacy: 'local-community', ai: 'early-adopters', security: 'enterprise', data: 'enterprise',
  'design-studio': 'startups', games: 'young-adults', bank: 'consumers', jewellery: 'luxury-buyers', fragrance: 'luxury-buyers', museum: 'local-community',
  grocery: 'local-community', bakery: 'local-community', coffee: 'local-community', 'mental-health': 'consumers', interiors: 'families', architecture: 'institutions',
  software: 'professionals', general: 'consumers',
} as Record<SectorId, string>;

const PERSONALITY_BY_CONCEPT: Record<ConceptId, string> = {
  trust: 'trustworthy', protection: 'trustworthy', care: 'warm', warmth: 'warm', home: 'warm', play: 'playful', joy: 'playful', craft: 'creative', beauty: 'elegant',
  precision: 'professional', clarity: 'professional', rebellion: 'bold', ambition: 'confident', energy: 'bold', strength: 'confident', knowledge: 'authoritative',
  guidance: 'approachable', openness: 'approachable', community: 'friendly', sharing: 'friendly', future: 'innovative', transformation: 'innovative',
  heritage: 'reliable', patience: 'reliable', time: 'reliable', indulgence: 'sophisticated', layers: 'sophisticated', night: 'sophisticated', discovery: 'creative',
  simplicity: 'approachable', speed: 'confident', calm: 'warm', balance: 'reliable', focus: 'professional', building: 'reliable', signal: 'professional',
  voice: 'creative', freedom: 'bold', growth: 'confident', connection: 'friendly', nature: 'warm', light: 'friendly', freshness: 'friendly', rhythm: 'friendly',
  flow: 'approachable', exchange: 'reliable', place: 'friendly',
};

/* ── negation ──────────────────────────────────────────────────────── */

const NEGATORS = new Set(['not', 'no', 'never', 'without', 'non', 'anti', 'zero', 'minus', 'neither', 'nor', 'less', 'fewer', 'none', 'hate', 'hates', 'skip', 'ditch', 'forget', 'beyond', "isn't", "aren't", "don't", "doesn't", "won't", "can't", "wasn't", "ain't", 'isnt', 'dont', 'بدون', 'بلا', 'لا', 'مش', 'ليس', 'ليست', 'غير', 'مو', 'ولا', 'دون']);
const SOFTENERS = new Set(['just', 'only', 'merely', 'simply', 'فقط', 'بس']);
const FILLER = new Set(['the', 'a', 'an', 'any', 'of', 'all', 'that', 'too', 'so', 'very', 'your', 'our', 'more', 'another', 'be', 'being', 'to', 'usual', 'typical', 'ال']);
const REMOVERS = new Set(['cut', 'cuts', 'cutting', 'kill', 'kills', 'end', 'ends', 'ending', 'remove', 'removes', 'removing', 'tired', 'sick', 'fed', 'goodbye', 'bye', 'out', 'drop', 'drops', 'lose', 'escape', 'beat', 'beats', 'fight', 'fights', 'fighting', 'fix', 'fixes', 'fixing', 'take', 'takes', 'taking']);

/** For every token: the index of the negator governing it, or −1. */
function negationMap(tokens: Token[]): number[] {
  const by = tokens.map(() => -1);
  tokens.forEach((tok, i) => {
    if (!NEGATORS.has(tok.t)) return;
    const next = tokens[i + 1];
    if (next && SOFTENERS.has(next.t)) return; // "not just coffee" keeps the coffee
    if (tok.t === 'less' && tokens[i - 1]?.t === 'no') return; // "no less"
    let content = 0;
    for (let j = i + 1; j < tokens.length && content < 3; j++) {
      if (tokens[j].clause !== tok.clause) break;
      by[j] = i;
      if (!FILLER.has(tokens[j].t)) content++;
    }
  });
  return by;
}

/* ── the reading ───────────────────────────────────────────────────── */

/** A soft ceiling: three strong signals read as "very", never as an identical ±1 for every loud brief. */
const clamp = (n: number): number => Math.round(Math.tanh(n * 0.85) * 100) / 100;
const addFeel = (into: Feel, f: Partial<Feel>, k: number): void => {
  for (const key of ['energy', 'gravity', 'order', 'era', 'rank'] as const) into[key] += (f[key] ?? 0) * k;
};
const rawOf = (tokens: Token[], at: number, len: number): string => {
  const seen: string[] = [];
  for (let i = at; i < at + len; i++) if (seen[seen.length - 1] !== tokens[i].raw) seen.push(tokens[i].raw);
  const text = seen.join(' ');
  // "Slow" at the head of a sentence is quoted as "slow"; "AI" stays "AI".
  return isArabic(text) ? text : seen.map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ');
};

export interface Heard {
  /** Trades the sentence pointed at, strongest first. */
  sectors: Array<{ id: SectorId; score: number }>;
}

export const readBrief: ReadBrief = ({ name, about, push, overrides }) => {
  const cleanName = /[\p{L}\p{N}]/u.test(name) ? name.trim().replace(/\s+/g, ' ') : 'New Brand';
  const reading = analyzeName(cleanName);
  const text = (about ?? '').trim();
  const tokens = tokenize(text);
  const nameTokens = tokenize(cleanName.replace(/([a-z])([A-Z])/g, '$1 $2'));

  const known = new Set<string>([...SECTOR_DICT.singles, ...CONCEPT_DICT.singles, ...AGAINST_DICT.singles, ...FEEL_DICT.singles]);
  const forms = (t: string): string[] => (known.has(t) || NO_STEM.has(t) ? [t] : stems(t));
  const neg = negationMap(tokens);
  const negatedBy = (m: { at: number; len: number }): number => {
    for (let i = m.at; i < m.at + m.len; i++) if (neg[i] >= 0) return neg[i];
    return -1;
  };

  /* trade */
  const sectorScore = new Map<SectorId, number>();
  const bump = (id: SectorId, by: number) => sectorScore.set(id, (sectorScore.get(id) ?? 0) + by);
  const sectorHits = SECTOR_DICT.scan(tokens, forms);
  sectorHits.forEach((m, k) => {
    let w = (m.weak ? 0.35 : 1) * (0.6 + 0.4 * m.len) * (1 - 0.25 * (m.at / Math.max(1, tokens.length)));
    if (negatedBy(m) >= 0) w *= 0.15;
    if (!isArabic(tokens[m.at].t)) {
      // English puts the head noun last: in "AI security startup" the trade is security.
      const before = sectorHits[k - 1], after = sectorHits[k + 1];
      if (before && before.value !== m.value && before.at + before.len === m.at && !m.weak) w *= 1.6;
      if (after && after.value !== m.value && m.at + m.len === after.at && !after.weak) w *= 0.6;
    }
    bump(m.value, w);
  });
  for (const m of SECTOR_DICT.scan(nameTokens, forms)) bump(m.value, (m.weak ? 0.2 : 0.6) * (0.6 + 0.4 * m.len));
  const rankedSectors = [...sectorScore.entries()].sort((a, b) => b[1] - a[1]);
  const sectorId: SectorId = overrides?.sector && SECTORS_BY_ID[overrides.sector] ? overrides.sector : rankedSectors[0]?.[0] ?? 'general';
  const sector = sectorOf(sectorId);

  /* truths from the owner's words */
  const found = new Map<ConceptId, { weight: number; evidence: string; at: number }>();
  const hear = (concept: ConceptId, at: number, evidence: string, base = 0.55): void => {
    const early = 0.25 * (1 - at / Math.max(1, tokens.length));
    const prev = found.get(concept);
    if (prev) prev.weight = Math.min(1, prev.weight + 0.12);
    else found.set(concept, { weight: Math.min(1, base + early), evidence, at });
  };
  const feel: Feel = F();
  addFeel(feel, sector.feel, 0.7);

  for (const m of CONCEPT_DICT.scan(tokens, forms)) {
    if (negatedBy(m) >= 0) { addFeel(feel, CONCEPTS_BY_ID[m.value]?.feel ?? {}, -0.4); continue; }
    let said = rawOf(tokens, m.at, m.len);
    // "وبسيط" is "and simple": the owner's word is the one after the conjunction.
    if (m.len === 1 && /^و.{3,}/.test(said) && !CONCEPT_DICT.singles.has(fold(said)) && CONCEPT_DICT.singles.has(fold(said.slice(1)))) said = said.slice(1);
    hear(m.value, m.at, said, m.weak ? 0.4 : 0.55);
  }
  for (const m of AGAINST_DICT.scan(tokens, forms)) {
    const by = negatedBy(m);
    const after = tokens[m.at + m.len];
    const freeAfter = after?.t === 'free' && after.clause === tokens[m.at].clause;
    const removed = [1, 2, 3].some((d) => tokens[m.at - d] && tokens[m.at - d].clause === tokens[m.at].clause && REMOVERS.has(tokens[m.at - d].t));
    if (!m.value.always && by < 0 && !freeAfter && !removed) continue;
    const evidence = by >= 0 ? rawOf(tokens, by, m.at + m.len - by) : freeAfter ? `${rawOf(tokens, m.at, m.len)}-free` : rawOf(tokens, m.at, m.len);
    hear(m.value.concept, m.at, evidence, 0.6);
  }
  // "in Lisbon", "from Cairo": a capitalised word after a preposition is a place the brand belongs to.
  for (const m of text.matchAll(/\b(?:in|from|of)\s+(?:the\s+)?([A-Z][\p{L}]+(?:\s+[A-Z][\p{L}]+)?)/gu)) {
    const at = tokens.findIndex((t) => t.raw === m[1].split(/\s+/)[0]);
    if (at >= 0 && !found.has('place')) hear('place', at, m[1], 0.5);
  }
  for (const m of FEEL_DICT.scan(tokens, forms)) addFeel(feel, m.value, negatedBy(m) >= 0 ? -0.8 : 1);

  const truths: Truth[] = [];
  for (const [concept, f] of found) {
    const agrees = sector.concepts.includes(concept) ? 0.08 : 0;
    truths.push({ concept, weight: Math.min(1, f.weight + agrees), evidence: f.evidence, from: 'words' });
  }
  for (const t of reading.truths) {
    if (truths.some((x) => x.concept === t.concept)) continue;
    truths.push({ ...t, weight: Math.round(t.weight * 90) / 100 });
  }
  sector.concepts.forEach((concept, i) => {
    if (truths.some((x) => x.concept === concept)) return;
    truths.push({ concept, weight: Math.max(0.2, 0.42 - i * 0.06), from: 'sector' });
  });
  truths.sort((a, b) => b.weight - a.weight || a.concept.localeCompare(b.concept));
  let kept = truths.slice(0, 5).map((t) => ({ ...t, weight: Math.round(t.weight * 100) / 100 }));
  if (overrides?.truths?.length) kept = overrides.truths.slice(0, 5);

  for (const t of kept) addFeel(feel, CONCEPTS_BY_ID[t.concept]?.feel ?? {}, t.weight * 0.6);
  const finalFeel: Feel = overrides?.feel ?? { energy: clamp(feel.energy), gravity: clamp(feel.gravity), order: clamp(feel.order), era: clamp(feel.era), rank: clamp(feel.rank) };

  /* who it is for, where it sits, how it behaves */
  const firstClear = (d: Dict<string>): string | undefined => d.scan(tokens, forms).find((m) => negatedBy(m) < 0)?.value;
  const audience = overrides?.audience ?? firstClear(AUDIENCE_DICT) ?? AUDIENCE_BY_SECTOR[sector.id] ?? AUDIENCE_BY_INDUSTRY[sector.industry] ?? 'consumers';
  const positioning = overrides?.positioning ?? firstClear(POSITION_DICT) ?? (
    finalFeel.rank > 0.6 ? 'luxury' : finalFeel.rank > 0.3 ? 'premium' : finalFeel.era > 0.55 ? 'innovator' : finalFeel.era < -0.45 ? 'heritage'
      : finalFeel.rank < -0.35 ? 'accessible' : finalFeel.energy > 0.55 ? 'challenger' : 'specialist');
  const personality: string[] = [];
  const say = (id: string | undefined) => { if (id && !personality.includes(id) && personality.length < 4) personality.push(id); };
  for (const t of kept.slice(0, 3)) say(PERSONALITY_BY_CONCEPT[t.concept]);
  if (finalFeel.gravity > 0.45) say('professional');
  if (finalFeel.gravity < -0.45) say('playful');
  if (finalFeel.rank > 0.5) say('sophisticated');
  if (finalFeel.energy > 0.5) say('bold');
  if (finalFeel.era > 0.6) say('innovative');
  if (personality.length < 3) say('friendly');
  if (personality.length < 3) say('reliable');

  const brief: Brief = {
    name: cleanName,
    about: text,
    script: reading.script,
    push,
    sector: sector.id,
    industry: sector.industry,
    audience,
    positioning,
    personality: overrides?.personality?.length ? overrides.personality.slice(0, 4) : personality,
    truths: kept,
    feel: finalFeel,
    nameTraits: reading.traits,
  };
  return brief;
};

/** The trades a sentence points at, for "what we heard" chips that offer the runner-up. */
export function hearSectors(about: string): Heard['sectors'] {
  const tokens = tokenize(about ?? '');
  const score = new Map<SectorId, number>();
  for (const m of SECTOR_DICT.scan(tokens, (t) => (NO_STEM.has(t) ? [t] : stems(t)))) score.set(m.value, (score.get(m.value) ?? 0) + (m.weak ? 0.35 : 1) * m.len);
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id, s]) => ({ id, score: s }));
}
