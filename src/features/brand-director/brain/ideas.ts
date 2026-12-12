/**
 * Ideas: what a studio pins on the wall before anyone opens a drawing tool.
 *
 * An idea here is ONE TRANSFORMABLE NOUN (a cup, a bridge, the letter M, two rings) joined to one
 * thing the owner said. If it cannot be drawn as a mark, released as a device, obeyed by a layout,
 * felt in type and colour, and heard in the copy, it is decoration, so every idea carries a rule
 * for all five.
 *
 * There is no model at runtime. Variety comes from CROSSING what the brief holds: the name's own
 * meaning, each truth with the objects that can carry it, the trade's objects, the initial letter,
 * two things fused into one, a character, and the idea with no picture at all. The sentence that
 * explains an idea always quotes the owner where it can, and the sentence shapes rotate so a set
 * never reads like a form letter.
 *
 * This module does not rank by taste. `think.ts` casts ideas against schools and decides.
 */
import type { ImagineIdeas } from '../core/contracts';
import { rng, type Rng } from '../core/rng';
import type { Brief, ConceptId, Idea, IdeaSource, SymbolId, Truth } from '../core/types';
import { CONCEPTS_BY_ID } from './concepts';
import { CONCEPT_IDEAS, type ConceptIdea } from './copy/conceptIdeas';
import { SECTOR_COPY } from './copy/sectorLines';
import { LETTER_SUBJECTS, SYMBOL_COPY, type SymbolCopy } from './copy/symbols';
import { analyzeName, fold, isArabic } from './names';
import { sectorOf } from './sectors';

const cap = (s: string): string => s.replace(/^(["“(]?)(\p{L})/u, (_, q: string, c: string) => q + c.toUpperCase());
const owned = (name: string): string => (/s$/i.test(name) ? `${name}'` : `${name}'s`);
/** An Arabic word quoted inside an English sentence is isolated, so the punctuation round it stays in English order. */
const iso = (s: string): string => (isArabic(s) ? `\u2068${s}\u2069` : s);
const lowerFirst = (s: string): string => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const an = (word: string): string => (word.length === 1 ? (/^[AEFHILMNORSX]$/i.test(word) ? 'an' : 'a') : /^[aeiou]/i.test(word) ? 'an' : 'a');
const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
/** "The hand-cut hand": a title that says one word twice. */
const stutters = (t: string): boolean => { const w = t.toLowerCase().split(/[\s-]+/).filter((x) => x.length > 2); return new Set(w).size < w.length; };

const conceptIdea = (id: ConceptId): ConceptIdea => CONCEPT_IDEAS[id] ?? CONCEPT_IDEAS.simplicity;
const symbolCopy = (id: SymbolId): SymbolCopy | undefined => SYMBOL_COPY[id];
const conceptWord = (id: ConceptId): string => (CONCEPTS_BY_ID[id]?.label ?? id).toLowerCase();

/** Treatments that only a few subjects can honestly wear: a mountain is not "left to grow a little wild". */
const HOW_ONLY: Record<ConceptId, SymbolId[]> = {
  nature: ['leaf', 'tree', 'sprout', 'flower', 'root', 'petal', 'wheat'], growth: ['sprout', 'seed', 'tree', 'root', 'leaf'], community: ['people'], knowledge: ['book', 'page', 'stack'],
  joy: ['smile'], time: ['sun', 'moon', 'ring', 'wheel', 'orbit'], signal: ['lighthouse', 'eye', 'tower', 'sound', 'bell'], voice: ['speech', 'sound'],
  ambition: ['arrow', 'mountain', 'rocket', 'ladder', 'tower'], place: ['house', 'tower', 'bridge', 'lighthouse', 'mountain', 'tree', 'column', 'arch', 'door'],
  guidance: ['compass', 'arrow', 'star', 'lighthouse', 'hand'], sharing: ['bowl', 'cup', 'bread', 'pot', 'fruit'], connection: ['link', 'knot', 'puzzle', 'ring'],
  exchange: ['link', 'arrow'], journey: ['path', 'river', 'thread', 'wave'], protection: ['house', 'nest', 'tower'], openness: ['door', 'ring', 'box', 'window', 'book'],
};

/** Living subjects: they are never half of a fusion, and the animals among them can be a brand's character. */
const CREATURES = new Set(['bird', 'cat', 'dog', 'horse', 'bee', 'butterfly', 'snail', 'fox', 'owl', 'whale', 'fish', 'smile', 'person']);
const isAnimal = (s: SymbolId): boolean => CREATURES.has(s) && s !== 'smile' && s !== 'person';
/**
 * Treatments that are a way of DRAWING, so they are true of any subject ("a cup drawn in one unhurried line").
 * The rest describe what a subject does ("pointing at somewhere higher") and are only said of a subject
 * that can do it: a knot pointing somewhere higher is not a sentence anyone can draw.
 */
const DRAWN_ANY_WAY = new Set<ConceptId>(['speed', 'trust', 'simplicity', 'craft', 'heritage', 'calm', 'precision', 'strength', 'flow', 'warmth', 'freshness', 'indulgence',
  'patience', 'play', 'beauty', 'clarity', 'rebellion', 'care', 'energy', 'night', 'discovery', 'layers', 'building', 'freedom', 'rhythm', 'home', 'balance']);

/** Ways a symbol is released across a layout, used alongside the concept's own two devices. */
const SYMBOL_DEVICES = [
  (n: string) => `The ${n} is cropped so large that only one curve of it shows, a ground for type to sit on.`,
  (n: string) => `The outline of the ${n} becomes a window: photographs and colour only ever appear inside it.`,
  (n: string) => `The ${n} repeats at one size in a strict row, a border that signs a box, a bag or a page edge.`,
  (n: string) => `One detail of the ${n} is lifted out and used alone as a bullet, a divider and a stamp.`,
  (n: string) => `The ${n} is drawn once in line and once solid; the line version sits behind text, the solid one signs off.`,
];

interface Reason {
  /** A clause: 'you wrote "slow"'. */
  clause: string;
  /** A noun phrase: '"slow"'. */
  noun: string;
}

function reasonOf(t: Truth, brief: Brief): Reason {
  const concept = conceptWord(t.concept);
  if (t.evidence && t.from === 'words') return { clause: `you wrote "${iso(t.evidence)}"`, noun: `"${iso(t.evidence)}"` };
  if (t.evidence && t.from === 'name' && fold(t.evidence) === fold(brief.name)) return { clause: `the name is ${iso(brief.name)}`, noun: `the name ${iso(brief.name)}` };
  if (t.evidence && t.from === 'name') return { clause: `the name ${iso(brief.name)} already says "${iso(lowerFirst(t.evidence))}"`, noun: `the "${iso(lowerFirst(t.evidence))}" in the name` };
  if (brief.sector === 'general') return { clause: `a new name has to earn ${concept} first`, noun: concept };
  const trade = SECTOR_COPY[brief.sector]?.trade ?? 'this trade';
  return { clause: `${trade} is a business of ${concept}`, noun: concept };
}

/** Sentence shapes for "truth → form". Each takes the reason and the form ("a full cup, leaning hard to the right"). */
const SHAPES: Array<(r: Reason, form: string) => string> = [
  (r, f) => `${cap(r.clause)}, so the mark is ${f}.`,
  (r, f) => `${cap(f)}, because ${r.clause}.`,
  (r, f) => `Since ${r.clause}, everything starts from ${f}.`,
  (r, f) => `With ${f}, ${r.noun} is out where people can see it.`,
  (r, f) => `${cap(r.noun)} becomes something you can draw: ${f}.`,
  (r, f) => `The whole brand hangs on ${r.noun}, pictured as ${f}.`,
  (r, f) => `Nobody has to be told about ${r.noun} when the logo is ${f}.`,
];

interface Draft {
  source: IdeaSource;
  key: string;
  concept: ConceptId;
  symbol?: SymbolId;
  partner?: SymbolId;
  about?: string;
  titles: string[];
  line: string;
  mark: string;
  device?: string;
  layout?: string;
  look?: string;
  voice?: string;
}

export const imagineIdeas: ImagineIdeas = (brief, seed) => {
  const r = rng(`${seed}/ideas/${brief.name}`);
  const sector = sectorOf(brief.sector);
  const traits = brief.nameTraits;
  const name = iso(brief.name);
  const arabic = brief.script === 'arabic';

  // Truths the brief holds, topped up from the trade so a thin brief still has five things to stand on.
  const truths: Truth[] = [...brief.truths];
  for (const c of [...sector.concepts, 'clarity', 'trust', 'simplicity', 'openness', 'craft']) {
    if (truths.length >= 5) break;
    if (!truths.some((t) => t.concept === c) && CONCEPT_IDEAS[c]) truths.push({ concept: c, weight: 0.2, from: 'sector' });
  }
  const known = truths.filter((t) => CONCEPT_IDEAS[t.concept]);
  const top = known[0];
  // What the owner SAID, or the trade implies. A meaning read out of the name is kept for ideas about the name:
  // "Dog-Eared" must not become a brand about loyalty.
  const spokenOnly = known.filter((t) => t.from !== 'name');
  const said = spokenOnly.length >= 2 ? spokenOnly : known;
  const cliche = new Set(sector.clicheSymbols);
  const sectorSymbols = sector.symbols.filter((s) => symbolCopy(s));
  const symbolsOf = (c: ConceptId): SymbolId[] => (CONCEPTS_BY_ID[c]?.symbols ?? []).filter((s) => symbolCopy(s));

  const shapeOrder = r.fork('shapes').shuffle(SHAPES.map((_, i) => i));
  let shapeAt = 0;
  const say = (t: Truth, form: string): string => SHAPES[shapeOrder[shapeAt++ % shapeOrder.length]](reasonOf(t, brief), form);
  const adjOf = (c: ConceptId, pick: Rng): string => pick.pick(conceptIdea(c).adj);
  // "An open door with its door left open": when the object and the treatment share a word, the object stands alone.
  const clashes = (s: SymbolCopy, c: ConceptId): boolean => {
    const a = new Set(s.a.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3));
    return conceptIdea(c).how.toLowerCase().split(/[^a-z]+/).some((w) => a.has(w));
  };
  const howFits = (sym: SymbolId | undefined, c: ConceptId): boolean => (HOW_ONLY[c] ? !!sym && HOW_ONLY[c].includes(sym) : DRAWN_ANY_WAY.has(c) || (!!sym && symbolsOf(c).includes(sym)));
  const form = (s: SymbolCopy, c: ConceptId, sym?: SymbolId): string => (clashes(s, c) || !howFits(sym, c) ? `${s.a} and nothing else` : `${s.a} ${conceptIdea(c).how}`);
  /** A truth whose treatment can honestly be applied to this subject: one that owns it, else one that is a way of drawing. */
  const bends = (sym: SymbolId | undefined, from: Truth[], turn = 0): Truth | undefined => {
    const owns = from.find((k) => !!sym && symbolsOf(k.concept).includes(sym));
    const ways = from.filter((k) => DRAWN_ANY_WAY.has(k.concept));
    return owns ?? (ways.length ? ways[turn % ways.length] : undefined);
  };

  const drafts: Draft[] = [];
  const taken = new Set<string>();
  const add = (d: Draft): void => {
    if (taken.has(d.key)) return;
    taken.add(d.key);
    drafts.push(d);
  };

  /* 1 ── the name itself: when the name names a thing, the thing is the mark. */
  const partOf = new Map<SymbolId, string>();
  for (const p of analyzeName(brief.name).parts) for (const sym of p.meaning?.symbols ?? []) if (!partOf.has(sym)) partOf.set(sym, p.text);
  // "Moonwell" names a moon outright; "Pay" only points at an arrow, and the sentence must not overclaim.
  const isLiteral = (sym: SymbolId): boolean => fold(partOf.get(sym) ?? brief.name).includes(fold(symbolCopy(sym)?.n ?? '\u0000'));
  const named = [...traits.symbols.filter(isLiteral), ...traits.symbols.filter((x) => !isLiteral(x))];
  named.slice(0, 2).forEach((sym, i) => {
    const s = symbolCopy(sym);
    if (!s) return;
    const part = partOf.get(sym) ?? brief.name;
    const literal = isLiteral(sym);
    const opens = literal ? `${arabic ? 'The name ' : ''}${name} already names ${s.a}` : fold(part) === fold(brief.name) ? `The name ${name} points to ${s.a}` : `The "${iso(lowerFirst(part))}" in ${name} points to ${s.a}`;
    const own = known.find((t) => t.from === 'name' && symbolsOf(t.concept).includes(sym)) ?? known.find((t) => t.from === 'name') ?? known[i % known.length];
    // The second thing the picture says must be something this picture can be drawn to say.
    const partner = bends(sym, known.filter((t) => t.from === 'words')) ?? own;
    const ci = conceptIdea(partner.concept);
    add({
      source: 'name', key: `name:${sym}:${partner.concept}`, concept: partner.concept, symbol: sym,
      titles: [s.titles[0], s.titles[1], `The ${adjOf(partner.concept, r)} ${s.n}`],
      line: partner === own || !partner.evidence
        ? `${opens}, so the name and the mark are one thing and nothing has to be explained.`
        : clashes(s, partner.concept) ? `${opens}, which is "${iso(partner.evidence)}" in a single picture.` : `${opens}; ${ci.how}, it also says "${iso(partner.evidence)}".`,
      mark: `${s.mark} ${ci.twist}`,
      voice: `${ci.voice} The word "${s.n}" may appear in copy; puns on it may not.`,
    });
    if (i === 0 && own !== partner && CONCEPT_IDEAS[own.concept]) {
      const co = conceptIdea(own.concept);
      add({
        source: 'name', key: `name:${sym}:${own.concept}`, concept: own.concept, symbol: sym,
        titles: [s.titles[1], `The ${adjOf(own.concept, r)} ${s.n}`, s.titles[0]],
        line: `Take the name at its word: ${form(s, own.concept, sym)}, and ${name} never needs a second picture.`,
        mark: `${s.mark} ${co.twist}`,
      });
    }
  });

  /* 2 ── each truth, carried by the object that fits it best in this trade. */
  known.slice(0, 4).forEach((t, i) => {
    const own = symbolsOf(t.concept);
    // The trade's own order says which object is most its own, so it decides among the ones that fit.
    const shared = sectorSymbols.filter((s) => own.includes(s) && !cliche.has(s));
    const fresh = own.filter((s) => !cliche.has(s) && !shared.includes(s));
    // Among those, an object the concept's own treatment can be drawn on comes first.
    const all = [...shared, ...fresh];
    const picks = [...all.filter((x) => howFits(x, t.concept)), ...all.filter((x) => !howFits(x, t.concept))].slice(0, i < 2 ? 2 : 1);
    picks.forEach((sym, j) => {
      const s = symbolCopy(sym)!;
      const ci = conceptIdea(t.concept);
      add({
        source: 'truth', key: `${t.concept}:${sym}`, concept: t.concept, symbol: sym,
        titles: j === 0 ? [ci.titles[0], `The ${ci.adj[0]} ${s.n}`, s.titles[0]] : [ci.titles[1], s.titles[1], `The ${ci.adj[1]} ${s.n}`],
        line: say(t, form(s, t.concept, sym)),
        mark: `${s.mark} ${ci.twist}`,
      });
    });
  });

  /* 3 ── the trade's own objects, bent by a truth so they stop being the category's stock picture. */
  // An animal the trade owns is offered as a character below, where it can be more than a pictogram.
  const mascots = brief.feel.gravity < 0.55;
  const tradeFresh = sectorSymbols.filter((s) => !cliche.has(s) && !(mascots && isAnimal(s)));
  const tradePicks = [...r.fork('trade').shuffle(tradeFresh).slice(0, 2), ...sectorSymbols.filter((s) => cliche.has(s)).slice(0, 1)];
  tradePicks.forEach((sym, i) => {
    const s = symbolCopy(sym)!;
    // The object comes from the trade, not from anything the owner said, so the sentence must not pretend it
    // follows from their words. A truth only decides HOW it is drawn, and only when that can be drawn.
    const owner = said.find((k) => symbolsOf(k.concept).includes(sym));
    const t = owner ?? bends(sym, said, i + 1) ?? said[0];
    const ci = conceptIdea(t.concept);
    const rs = reasonOf(t, brief);
    const fits = howFits(sym, t.concept) && !clashes(s, t.concept);
    const every = brief.sector === 'general' ? 'new' : sector.label.toLowerCase();
    const line = owner && fits ? say(t, form(s, t.concept, sym))
      : !fits ? `${cap(s.a)} is what the trade comes down to, so the work is in drawing it better than any other ${every} brand has.`
      : cliche.has(sym) ? `Every ${every} brand has ${s.a}; this one, ${ci.how}, could only be ${owned(name)}.`
      : i % 2 === 0 ? `The trade supplies ${s.a}; ${rs.noun} decides the rest, so it comes ${ci.how}.`
      : `Any ${every} brand could use ${s.a}. Only ${name} would show it ${ci.how}, and that is ${rs.noun} at work.`;
    add({
      source: 'trade', key: `${t.concept}:${sym}`, concept: t.concept, symbol: sym,
      titles: fits ? [s.titles[i % 2], s.titles[(i + 1) % 2], `The ${ci.adj[1]} ${s.n}`] : [s.titles[i % 2], s.titles[(i + 1) % 2]],
      line,
      mark: `${s.mark} ${ci.twist}`,
    });
  });

  /* 4 ── the letter: an initial that is also a thing, or that behaves like the truth. */
  const initial = iso(traits.initials.charAt(0));
  const rawInitial = traits.initials.charAt(0);
  if (initial) {
    const relevant = new Set<SymbolId>([...sectorSymbols, ...said.slice(0, 2).flatMap((t) => symbolsOf(t.concept)), ...traits.symbols]);
    const subjects = (LETTER_SUBJECTS[rawInitial] ?? []).filter((s) => symbolCopy(s));
    const related = subjects.filter((s) => relevant.has(s));
    // An unrelated picture forced into a letter is a pun with no point, so only related subjects are offered.
    const fits = related.slice(0, 2);
    fits.forEach((sym, i) => {
      const s = symbolCopy(sym)!;
      const carries = known.find((k) => symbolsOf(k.concept).includes(sym));
      const t = carries ?? known[i % known.length];
      const ci = conceptIdea(t.concept);
      const says = carries ? reasonOf(t, brief).noun : 'what the business does';
      add({
        source: 'letter', key: `letter:${sym}`, concept: t.concept, symbol: sym,
        titles: [`The ${s.n} ${initial}`, `${initial}, the ${s.n}`, `${initial} is for ${s.n}`],
        line: i === 0
          ? `The ${initial} of ${name} is redrawn as ${s.a}, so the first letter already carries ${says}.`
          : `Look at the ${initial} long enough and it is ${s.a}, which is how ${name} gets to show ${says} in one letter.`,
        mark: `The letter ${initial}, built so it also reads as ${s.a}; the letter must win at small sizes. ${ci.twist}`,
        layout: `${ci.layout} The ${initial} can stand alone, cropped, wherever the full name is already nearby.`,
      });
    });
    {
      const t = bends(undefined, known) ?? top;
      const ci = conceptIdea(t.concept);
      const rs = reasonOf(t, brief);
      add({
        source: 'letter', key: `letter:plain:${t.concept}`, concept: t.concept,
        titles: [`The ${ci.adj[0]} ${initial}`, `${cap(ci.adj[1])} ${initial}`, ci.titles[2]],
        line: `No picture, only the ${initial} of ${name} ${DRAWN_ANY_WAY.has(t.concept) ? ci.how : 'with nothing added'}: one letter doing the work of ${rs.noun}.`,
        mark: `The ${initial} alone${arabic ? ', in its isolated form' : ''}, heavy enough to hold a corner. ${ci.twist}`,
        layout: `${ci.layout} The ${initial} is used huge and cut off by the edge at least once in every piece.`,
      });
    }
    if (!arabic && traits.initials.length === 2 && traits.initials[0] !== traits.initials[1] && known[1]) {
      const [a, b] = [traits.initials[0], traits.initials[1]];
      const t = known.find((k) => ['connection', 'exchange', 'balance'].includes(k.concept)) ?? bends(undefined, known, 1) ?? known[1];
      const ci = conceptIdea(t.concept);
      add({
        source: 'letter', key: 'letter:monogram', concept: t.concept,
        titles: [`${a} meets ${b}`, `${a} and ${b}`, ci.titles[3]],
        line: `${cap(an(a))} ${a} and ${an(b)} ${b} that share one stroke: two initials, ${howFits(undefined, t.concept) || ['connection', 'exchange'].includes(t.concept) ? ci.how : 'neither complete without the other'}.`,
        mark: `${a} and ${b} drawn as one shape with a shared stem or crossing; neither letter is complete without the other. ${ci.twist}`,
      });
    }
    if (!arabic && traits.double) {
      const t = known.find((k) => ['connection', 'rhythm', 'balance', 'play'].includes(k.concept)) ?? bends(undefined, known, 1) ?? top;
      const ci = conceptIdea(t.concept);
      const d = traits.double.toUpperCase();
      add({
        source: 'letter', key: 'letter:double', concept: t.concept,
        titles: [`The double ${d[0]}`, `Two ${d[0]}s`, ci.titles[1]],
        line: `${name} has two ${d[0]}s side by side; join them and the name signs itself${howFits(undefined, t.concept) || t.concept === 'connection' ? `, ${ci.how}` : ''}.`,
        mark: `The two ${d[0]}s of the name, joined in the wordmark, so the name is recognised before it is read. ${ci.twist}`,
        device: `The pair repeats as a pattern: ${d.toLowerCase()} ${d.toLowerCase()} ${d.toLowerCase()}, tight, edge to edge.`,
      });
    }
    if (traits.hasRound && !arabic) {
      const round = ['sun', 'moon', 'ring', 'eye', 'wheel', 'ball', 'button', 'egg', 'orbit', 'lemon', 'fruit', 'bean', 'gem', 'bowl'];
      const pool = [...traits.symbols, ...sectorSymbols, ...symbolsOf(said[0].concept)].filter((s) => round.includes(s));
      const sym = pool[0];
      const s = sym && symbolCopy(sym);
      if (s) {
        const t = known.find((k) => symbolsOf(k.concept).includes(sym)) ?? top;
        const ci = conceptIdea(t.concept);
        add({
          source: 'letter', key: `letter:round:${sym}`, concept: t.concept, symbol: sym,
          titles: [`${cap(s.n)} for an O`, `The O is ${an(s.n)} ${s.n}`, s.titles[0]],
          line: `The O in ${name} is swapped for ${s.a}, so the name is its own logo and never needs a symbol beside it.`,
          mark: `The wordmark with its O replaced by the ${s.n}, at the same height and weight as the letters around it. ${ci.twist}`,
        });
      }
    }
    // A dot is only an idea when the name is short enough for one dot to be seen, so it is rare by design.
    const shortName = traits.words.length === 1 && traits.letters <= 5;
    if (traits.hasDot && shortName && (arabic || /[a-z]*[ij]/.test(brief.name.slice(1)))) {
      const t = known.find((k) => ['focus', 'precision', 'simplicity', 'signal', 'light', 'joy', 'play', 'care'].includes(k.concept)) ?? known[known.length - 1];
      const ci = conceptIdea(t.concept);
      add({
        source: 'letter', key: 'letter:dot', concept: t.concept,
        titles: arabic ? ['The one dot', 'A dot that moves', ci.titles[0]] : ['Dot on the i', 'The loose dot', ci.titles[0]],
        line: `The smallest thing in ${name} is ${arabic ? 'a dot' : 'the dot on its i'}; give it the accent colour and it becomes the one detail people remember.`,
        mark: `The name set plainly with one dot enlarged, recoloured and nudged off its usual seat. ${ci.twist}`,
        device: 'The dot leaves the name and works alone: a bullet, a price marker, a full stop the size of a poster.',
      });
    }
  }

  /* 5 ── fusion: two things the brief holds, drawn as one. */
  {
    const pairs: Array<[SymbolId, SymbolId, Truth]> = [];
    const tradeSyms = sectorSymbols.filter((x) => !CREATURES.has(x)).slice(0, 3);
    said.slice(0, 3).forEach((t, i) => {
      const a = tradeSyms[i % Math.max(1, tradeSyms.length)];
      const b = symbolsOf(t.concept).find((x) => x !== a && !CREATURES.has(x) && !tradeSyms.includes(x));
      if (a && b) pairs.push([a, b, t]);
    });
    if (said[1]) {
      const a = symbolsOf(said[0].concept).find((x) => !CREATURES.has(x));
      const b = symbolsOf(said[1].concept).find((x) => x !== a && !CREATURES.has(x));
      if (a && b) pairs.push([a, b, said[1]]);
    }
    pairs.slice(0, 3).forEach(([a, b, t], i) => {
      const [sa, sb] = [symbolCopy(a)!, symbolCopy(b)!];
      const ci = conceptIdea(t.concept);
      const rs = reasonOf(t, brief);
      const lines = [
        `${cap(sa.a)} and ${sb.a} in one outline: the trade and ${rs.noun}, said at once.`,
        `Half ${sa.n}, half ${sb.n}, so one drawing says the trade and ${rs.noun} together.`,
        `Look once and it is ${sa.a}; look again and it is ${sb.a}, which is ${rs.noun} hiding in plain sight.`,
      ];
      add({
        source: 'fusion', key: `fusion:${a}+${b}`, concept: t.concept, symbol: a, partner: b,
        titles: [`${cap(sa.n)} and ${sb.n}`, `Half ${sa.n}, half ${sb.n}`, `${cap(sb.n)} in the ${sa.n}`],
        line: lines[i % lines.length],
        mark: `${cap(sa.a)} and ${sb.a} sharing one outline; the shared edge is drawn once, and neither reads first. ${ci.twist}`,
        device: `The two halves come apart on a layout: the ${sa.n} side holds the picture, the ${sb.n} side holds the words.`,
      });
    });
  }

  /* 6 ── a character, for brands allowed to smile: an animal the marks can draw, or else a plain face. */
  if (brief.feel.gravity < 0.55) {
    // A character behaves, so it needs a truth that is a behaviour, not a place or a past.
    const acts = said.find((t) => !['place', 'heritage', 'time', 'night', 'layers', 'building', 'exchange'].includes(t.concept)) ?? top;
    const animals: Array<[SymbolId, Truth]> = [];
    for (const sym of [...traits.symbols, ...sectorSymbols]) if (isAnimal(sym)) animals.push([sym, acts]);
    // Only an animal the name or the trade already holds: an invented mascot is a stranger to the brief.
    const seen = new Set<SymbolId>();
    animals.filter(([sym]) => (seen.has(sym) ? false : (seen.add(sym), true))).slice(0, 2).forEach(([sym, t], i) => {
      const s = symbolCopy(sym);
      if (!s) return;
      const ci = conceptIdea(t.concept);
      const rs = reasonOf(t, brief);
      add({
        source: 'character', key: `character:${sym}`, concept: t.concept, symbol: sym,
        titles: [`Meet the ${s.n}`, `The ${s.n} speaks`, `The house ${s.n}`],
        line: i === 0
          ? `${cap(s.a)} with a look of its own gives ${name} someone to speak for it, and a way to show ${rs.noun} without saying it.`
          : `A small ${s.n} turns up wherever ${name} does: on the door, on the receipt, at the end of a sentence.`,
        mark: `${s.mark} Drawn whole and in the same pose every time, so it is recognised before the name is read. ${ci.twist}`,
        device: `The ${s.n} changes place from piece to piece: peeking over a headline, sitting on a price, resting at the foot of the page.`,
        voice: `Write as the ${s.n} would talk: first person, short, never cute for its own sake. ${ci.voice}`,
      });
    });
    // The plainest mark there is, so only for a brand that is openly cheerful.
    if (brief.feel.gravity < -0.25 && brief.feel.energy > 0 && seen.size < 2) {
      const ci = conceptIdea(acts.concept);
      const rs = reasonOf(acts, brief);
      add({
        source: 'character', key: 'character:face', concept: acts.concept,
        titles: ['A friendly face', 'The house smile', 'Two dots, one curve'],
        line: `Two dots and one curve: a plain smiling face gives ${name} someone to speak for it, and a way to show ${rs.noun} without saying it.`,
        mark: `Two dots for eyes and one curve for a smile${arabic ? '' : `, or the ${initial} itself given a pair of eyes`}. Nothing else: no nose, no arms. ${ci.twist}`,
        device: 'The face changes mood from piece to piece: a wink beside a price, a wide smile under a headline, eyes shut at the foot of the page.',
        voice: `Write as the face would talk: first person, short, never cute for its own sake. ${ci.voice}`,
      });
    }
  }

  /* 7 ── no picture at all: the truth as plain geometry. */
  said.slice(0, 3).forEach((t, i) => {
    const ci = conceptIdea(t.concept);
    const rs = reasonOf(t, brief);
    const lines = [
      `No picture at all: ${ci.abs.form}, which is ${rs.noun} with everything else taken away.`,
      `${cap(ci.abs.form)}. That is all, and it is enough to say ${rs.noun}.`,
      `Strip ${rs.noun} down until only geometry is left and you get ${ci.abs.form}.`,
    ];
    add({
      source: 'abstract', key: `abstract:${t.concept}`, concept: t.concept,
      about: conceptWord(t.concept), titles: [ci.titles[3], ci.titles[2], ci.titles[0]],
      line: lines[i % lines.length],
      mark: `${cap(ci.abs.form)}, built from a few measured parts so it can be redrawn from memory. ${ci.twist}`,
    });
  });

  /* top up a thin set with the trade's remaining concepts as geometry, so the wall is never short. */
  for (const c of [...sector.concepts, 'clarity', 'openness', 'balance', 'focus', 'rhythm', 'signal', 'flow', 'light']) {
    if (drafts.length >= 14) break;
    const ci = CONCEPT_IDEAS[c];
    if (!ci) continue;
    add({
      source: 'abstract', key: `abstract:${c}`, concept: c,
      about: conceptWord(c), titles: [ci.titles[0], ci.titles[1], ci.titles[2]],
      line: `${cap(ci.abs.form)}: ${conceptWord(c)} as a shape ${name} can own outright.`,
      mark: `${cap(ci.abs.form)}, built from a few measured parts so it can be redrawn from memory. ${ci.twist}`,
    });
  }

  /* interleave the sources so a cut-off at thirty keeps every kind of idea on the wall. */
  const order: IdeaSource[] = ['name', 'truth', 'letter', 'fusion', 'trade', 'character', 'abstract'];
  const queues = order.map((s) => drafts.filter((d) => d.source === s));
  const mixed: Draft[] = [];
  while (mixed.length < 30 && queues.some((q) => q.length)) for (const q of queues) { const d = q.shift(); if (d && mixed.length < 30) mixed.push(d); }

  const titles = new Set<string>();
  const ids = new Set<string>();
  const deviceTurn = new Map<ConceptId, number>();
  const deviceFor = (d: Draft, ci: ConceptIdea): string => {
    const turn = deviceTurn.get(d.concept) ?? 0;
    deviceTurn.set(d.concept, turn + 1);
    const n = d.symbol && symbolCopy(d.symbol)?.n;
    const options = n ? [ci.device[0], ci.device[1], ...SYMBOL_DEVICES.map((f) => f(n))] : [ci.device[0], ci.device[1]];
    return options[turn % options.length];
  };
  return mixed.map((d, i) => {
    const ci = conceptIdea(d.concept);
    // Never `abs.title`: it names a shape ("Three arches") before anything has been drawn.
    const fallbacks = [...d.titles, ...ci.titles];
    let title = fallbacks.find((t) => t && !titles.has(t.toLowerCase()) && words(t) >= 2 && words(t) <= 4 && !stutters(t));
    if (!title) title = `${ci.titles[i % ci.titles.length]}, again`;
    titles.add(title.toLowerCase());
    let id = d.key.includes(':') && /^(name|letter|fusion|character|abstract):/.test(d.key) ? d.key : `${d.source}:${d.key}`;
    while (ids.has(id)) id += '+';
    ids.add(id);
    const idea: Idea = {
      id, source: d.source, title, line: d.line, concept: d.concept,
      ...(d.symbol ? { symbol: d.symbol } : {}), ...(d.partner ? { partner: d.partner } : {}), ...(d.about ? { about: d.about } : {}),
      levels: { mark: d.mark, device: d.device ?? deviceFor(d, ci), layout: d.layout ?? ci.layout, look: d.look ?? ci.look, voice: d.voice ?? ci.voice },
    };
    return idea;
  });
};
