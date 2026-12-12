/**
 * The words-and-ideas department, held to its brief.
 *
 * Copy quality is read by eye (`scripts/brand-words.mts`); what CAN be pinned is pinned here:
 * every id the rest of the Director looks up exists, the reader hears what was said and not what
 * was denied, every idea fills all five levels, and no voice breaks the house rules on length,
 * borrowed words or invented facts.
 */
import { describe, expect, it } from 'vitest';
import { AUDIENCE, INDUSTRY, PERSONALITY, POSITIONING, TONE } from '@/features/onboarding/vocabulary/vocabularies';
import { CONCEPTS, SECTORS, SYMBOL_IDS } from '../core/vocab';
import type { Brief, Idea, MarkFamily, Voice } from '../core/types';
import { CONCEPTS_BY_ID } from '../brain/concepts';
import { ARABIC_COPY } from '../brain/copy/arabic';
import { CONCEPT_IDEAS } from '../brain/copy/conceptIdeas';
import { CONCEPT_COPY, STRUCTURES } from '../brain/copy/conceptLines';
import { SECTOR_COPY } from '../brain/copy/sectorLines';
import { LETTER_SUBJECTS, SYMBOL_COPY } from '../brain/copy/symbols';
import { imagineIdeas } from '../brain/ideas';
import { analyzeName, fold, isArabic, LEXICON, splitName } from '../brain/names';
import { readBrief } from '../brain/read';
import { SCHOOLS } from '../brain/schools';
import { SECTORS_BY_ID } from '../brain/sectors';
import { writeVoice } from '../brain/voice';
import { BRIEFS } from './words.briefs';

const FAMILIES: MarkFamily[] = ['initial', 'monogram', 'hybrid', 'cut', 'grid', 'stripe', 'radial', 'knot', 'overlap', 'loop', 'echo', 'tiles', 'picture', 'face', 'seal', 'blob', 'fold'];
const ids = (list: Array<{ id: string }>): string[] => list.map((m) => m.id);
const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
const read = (name: string, about: string): Brief => readBrief({ name, about, push: 1 });
const truthsOf = (b: Brief): string[] => b.truths.map((t) => t.concept);

/** Words the house never prints, and shapes it never writes. */
const BANNED = /\b(seamless(ly)?|empower(s|ed|ing)?|reimagine[ds]?|elevate[ds]?|unlock(s|ed|ing)?|unleash(es|ed)?|revolutionary|award[- ]winning|world[- ]class|welcome to the future)\b/i;
const NOT_X_BUT_Y = /\bnot\b[^.!?]{1,40}\bbut\b/i;
const INVENTED_FACT = /\b(since|est\.?|established)\s+\d{4}\b|\b\d+\s*(years|customers|clients|countries|awards)\b|#1|number one/i;

describe('the knowledge', () => {
  it('describes every sector the Director knows', () => {
    for (const id of SECTORS) {
      const s = SECTORS_BY_ID[id];
      expect(s, id).toBeDefined();
      expect(ids(INDUSTRY), `${id} industry`).toContain(s.industry);
      expect(s.words.length, `${id} words`).toBeGreaterThanOrEqual(id === 'general' ? 0 : 8);
      if (id !== 'general') expect(s.words.some(isArabic), `${id} Arabic words`).toBe(true);
      for (const sym of [...s.symbols, ...s.clicheSymbols]) expect(SYMBOL_IDS, `${id} symbol ${sym}`).toContain(sym);
      for (const c of s.concepts) expect(CONCEPTS, `${id} concept ${c}`).toContain(c);
      for (const h of s.clicheHues) { expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(360); }
      for (const v of Object.values(s.feel)) expect(Math.abs(v)).toBeLessThanOrEqual(1);
      for (const k of ['product', 'products', 'verb', 'place', 'moment'] as const) expect(s.copy[k], `${id} ${k}`).toBeTruthy();
      expect(s.copy.labels.length, `${id} labels`).toBeGreaterThanOrEqual(3);
    }
  });

  it('describes every concept, with symbols and mark families that exist', () => {
    for (const id of CONCEPTS) {
      const c = CONCEPTS_BY_ID[id];
      expect(c, id).toBeDefined();
      expect(c.words.some(isArabic), `${id} Arabic words`).toBe(true);
      expect(c.symbols.length, `${id} symbols`).toBeGreaterThanOrEqual(3);
      for (const sym of c.symbols) expect(SYMBOL_IDS, `${id} symbol ${sym}`).toContain(sym);
      expect(c.families.length).toBeGreaterThanOrEqual(2);
      for (const f of c.families) expect(FAMILIES, `${id} family ${f}`).toContain(f);
      expect(c.motion).toBeTruthy();
    }
  });

  it('has language for every symbol, idea rules for every concept and lines for every trade', () => {
    for (const id of SYMBOL_IDS) {
      const s = SYMBOL_COPY[id];
      expect(s, id).toBeDefined();
      for (const t of s.titles) { expect(words(t), `${id} title "${t}"`).toBeGreaterThanOrEqual(2); expect(words(t), `${id} title "${t}"`).toBeLessThanOrEqual(4); }
      expect(s.mark.length).toBeGreaterThan(20);
    }
    for (const subjects of Object.values(LETTER_SUBJECTS)) for (const s of subjects) expect(SYMBOL_IDS).toContain(s);
    for (const id of CONCEPTS) {
      const c = CONCEPT_IDEAS[id];
      expect(c, id).toBeDefined();
      for (const t of [...c.titles, c.abs.title]) { expect(words(t), `${id} "${t}"`).toBeGreaterThanOrEqual(2); expect(words(t), `${id} "${t}"`).toBeLessThanOrEqual(4); }
      for (const rule of [c.twist, c.device[0], c.device[1], c.layout, c.look, c.voice]) expect(rule.length, id).toBeGreaterThan(20);
      const copy = CONCEPT_COPY[id];
      expect(copy, id).toBeDefined();
      expect(copy.lines.length, `${id} lines`).toBeGreaterThanOrEqual(8);
      expect(ARABIC_COPY[id]?.lines.length, `${id} Arabic lines`).toBeGreaterThanOrEqual(3);
      for (const l of ARABIC_COPY[id].lines) expect(isArabic(l), l).toBe(true);
    }
    for (const id of SECTORS) {
      const c = SECTOR_COPY[id];
      expect(c, id).toBeDefined();
      expect(c.lines.length, `${id} lines`).toBeGreaterThanOrEqual(6);
      expect(isArabic(c.ar), `${id} Arabic trade noun`).toBe(true);
      for (const l of c.lines) for (const tag of l.concepts) expect(CONCEPTS, `${id} "${l.text}" tag ${tag}`).toContain(tag);
      for (const call of c.calls) { expect(words(call), call).toBeGreaterThanOrEqual(2); expect(words(call), call).toBeLessThanOrEqual(4); }
    }
  });

  it('keeps every authored line inside the house rules', () => {
    const all = [
      ...Object.values(SECTOR_COPY).flatMap((c) => c.lines.map((l) => l.text)),
      ...Object.values(CONCEPT_COPY).flatMap((c) => [...c.lines.map((l) => l.text), ...c.taglines, c.tail, c.support, c.plain, c.principle.detail, c.doThis]),
      ...STRUCTURES.map((s) => s.text),
    ];
    for (const line of all) {
      expect(BANNED.test(line), line).toBe(false);
      expect(line.includes('—'), line).toBe(false);
      expect(NOT_X_BUT_Y.test(line), line).toBe(false);
      expect(INVENTED_FACT.test(line), line).toBe(false);
    }
    for (const c of Object.values(SECTOR_COPY)) for (const l of c.lines) expect(words(l.text), l.text).toBeLessThanOrEqual(7);
    for (const c of Object.values(CONCEPT_COPY)) for (const l of c.lines) if (!l.text.includes('{')) expect(words(l.text), l.text).toBeLessThanOrEqual(7);
  });

  it('holds a meaning lexicon wide enough to read names in two scripts', () => {
    expect(LEXICON.size).toBeGreaterThanOrEqual(400);
    expect([...LEXICON.keys()].filter(isArabic).length).toBeGreaterThanOrEqual(80);
    for (const m of LEXICON.values()) {
      for (const s of m.symbols) expect(SYMBOL_IDS, s).toContain(s);
      for (const c of m.concepts) expect(CONCEPTS, c).toContain(c);
    }
  });
});

describe('reading a name', () => {
  it('splits a compound into the words it is made of', () => {
    expect(splitName('Moonwell').map((p) => p.text.toLowerCase())).toEqual(['moon', 'well']);
    expect(analyzeName('Moonwell').traits.symbols).toContain('moon');
    expect(splitName('BrightSide').map((p) => p.text.toLowerCase())).toEqual(['bright', 'side']);
  });

  it('only splits a name where both halves are words', () => {
    expect(splitName('Sunfold').map((p) => p.text.toLowerCase())).toEqual(['sun', 'fold']);
    expect(splitName('Rootwork').map((p) => p.text.toLowerCase())).toEqual(['root', 'work']);
    // "Sunf|old", "Up|ward" and "For|ward" are not compounds, and their tails mean nothing here.
    expect(analyzeName('Sunfold').truths.map((t) => t.concept)).not.toContain('heritage');
    for (const n of ['Upward', 'Forward', 'Wardrobe', 'Holder', 'Coldbrew']) expect(analyzeName(n).truths, n).toEqual([]);
    expect(analyzeName('Hale & Ward').traits.symbols).not.toContain('flower');
  });

  it('reads traits a designer would use', () => {
    const t = analyzeName('Moonwell').traits;
    expect(t.initials).toBe('M');
    expect(t.double).toBe('oo');
    expect(t.hasRound).toBe(true);
    expect(analyzeName('Hartley & Rowe').traits.initials).toBe('HR');
    expect(analyzeName('The Dog-Eared Page').traits.initials).toBe('DE');
    expect(analyzeName('Kiln').traits.hasDot).toBe(true);
  });

  it('reads Arabic names in Arabic', () => {
    const r = analyzeName('دار الياسمين');
    expect(r.script).toBe('arabic');
    expect(r.traits.initials).toBe('دي');
    expect(analyzeName('نور').truths.map((t) => t.concept)).toContain('light');
    expect(fold('أسنان')).toBe(fold('اسنان'));
  });
});

describe('reading a brief', () => {
  it('finds the trade, taking the head noun over its modifier', () => {
    expect(read('Moonwell', 'A slow coffee roaster in Lisbon').sector).toBe('coffee');
    expect(read('Little Molars', 'A dentist for kids').sector).toBe('dental');
    expect(read('Paws & Stay', 'A pet hotel where dogs are treated like family').sector).toBe('pets');
    expect(read('Sentra', 'AI security startup that watches your cloud').sector).toBe('security');
    expect(read('فرن البلد', 'مخبز في القاهرة، عيش بلدي طازة كل يوم').sector).toBe('bakery');
    expect(read('نور', 'عيادة أسنان للأطفال في الرياض').sector).toBe('dental');
    expect(read('Hartley & Rowe', 'A law firm for founders').sector).toBe('law');
  });

  it('keeps the owner\'s own word as evidence, strongest first, five at most', () => {
    const b = read('Moonwell', 'A slow coffee roaster in Lisbon. Small batch, never rushed.');
    expect(b.truths[0]).toMatchObject({ concept: 'patience', evidence: 'slow', from: 'words' });
    expect(b.truths.length).toBeLessThanOrEqual(5);
    expect(truthsOf(b)).toEqual(expect.arrayContaining(['craft', 'place']));
    expect(b.truths.find((t) => t.concept === 'place')?.evidence).toBe('Lisbon');
    for (let i = 1; i < b.truths.length; i++) expect(b.truths[i - 1].weight).toBeGreaterThanOrEqual(b.truths[i].weight);
    for (const t of b.truths) { expect(CONCEPTS).toContain(t.concept); expect(t.weight).toBeGreaterThan(0); expect(t.weight).toBeLessThanOrEqual(1); }
  });

  it('hears a denial as the opposite, never as the thing denied', () => {
    expect(truthsOf(read('A', 'Coffee, never rushed'))).toContain('patience');
    expect(truthsOf(read('A', 'Coffee, never rushed'))).not.toContain('speed');
    const calm = read('Little Molars', 'A dentist for kids. Gentle, playful, not scary.');
    expect(calm.truths.find((t) => t.concept === 'calm')?.evidence).toBe('not scary');
    expect(truthsOf(read('Tandem Pay', 'Payments for freelancers, no jargon'))).toContain('clarity');
    expect(truthsOf(read('B', 'A bank that is not slow'))).not.toContain('patience');
    expect(truthsOf(read('Juniper', 'A therapy practice, not clinical'))).toContain('warmth');
    const quiet = read('C', 'A gym that is not fun');
    expect(truthsOf(quiet).indexOf('joy')).toBe(-1);
  });

  it('takes evidence only from a whole word that carries that sense', () => {
    const sun = read('Sunfold', 'We install solar panels on ordinary houses. Honest, practical, optimistic.');
    expect(truthsOf(sun)).not.toContain('heritage');
    expect(truthsOf(sun)).not.toContain('time');
    const law = read('Hale & Ward', 'A law firm for family businesses. Serious, discreet, plain spoken.');
    expect(truthsOf(law)).not.toContain('beauty');
    expect(truthsOf(law)).not.toContain('joy');
    const sec = read('Corvid', 'AI security for startups. Sharp, quiet, sees trouble before anyone else does. Not corporate.');
    expect(truthsOf(sec)).not.toContain('openness');
    expect(sec.truths.find((t) => t.concept === 'signal')?.evidence).toBe('sees trouble');
    expect(truthsOf(read('Tandem', 'Banking for freelancers, on your side when an invoice is late.'))).not.toContain('night');
    expect(read('Moonwell', 'A pharmacy that stays open all night').truths[0].concept).toBe('night');
    expect(read('خبز الدار', 'مخبز دافي وبسيط').truths.find((t) => t.concept === 'simplicity')?.evidence).toBe('بسيط');
  });

  it('weighs an early or repeated word above a late one', () => {
    const b = read('D', 'Fast delivery. Fast answers. Friendly drivers.');
    expect(b.truths[0].concept).toBe('speed');
    const early = read('E', 'Simple accounting software that is also fast');
    expect(truthsOf(early).indexOf('simplicity')).toBeLessThan(truthsOf(early).indexOf('speed'));
  });

  it('answers in the product\'s own vocabularies', () => {
    for (const [name, about] of BRIEFS) {
      const b = read(name, about);
      expect(SECTORS, name).toContain(b.sector);
      expect(ids(INDUSTRY), name).toContain(b.industry);
      expect(ids(AUDIENCE), `${name} audience ${b.audience}`).toContain(b.audience);
      expect(ids(POSITIONING), `${name} positioning ${b.positioning}`).toContain(b.positioning);
      expect(b.personality.length, name).toBeGreaterThanOrEqual(2);
      expect(b.personality.length, name).toBeLessThanOrEqual(4);
      for (const p of b.personality) expect(ids(PERSONALITY), `${name} personality ${p}`).toContain(p);
      for (const v of Object.values(b.feel)) { expect(v).toBeGreaterThanOrEqual(-1); expect(v).toBeLessThanOrEqual(1); }
      expect(b.truths.length, name).toBeGreaterThanOrEqual(3);
    }
  });

  it('still makes a sensible brief from nothing, or from noise', () => {
    for (const [name, about] of [['Zxqv', ''], ['', ''], ['Acme', 'we do stuff'], ['Qwrtp', 'asdf ghjk lmno']] as const) {
      const b = read(name, about);
      expect(b.sector).toBe('general');
      expect(b.name.length).toBeGreaterThan(0);
      expect(b.truths.length).toBeGreaterThanOrEqual(3);
      expect(b.nameTraits.initials.length).toBeGreaterThan(0);
      expect(imagineIdeas(b, 's').length).toBeGreaterThanOrEqual(14);
    }
  });

  it('honours overrides and is the same every time', () => {
    const o = readBrief({ name: 'Moonwell', about: 'coffee', push: 2, overrides: { sector: 'tea', audience: 'families' } });
    expect(o.sector).toBe('tea');
    expect(o.audience).toBe('families');
    expect(o.push).toBe(2);
    expect(read('Moonwell', 'A slow coffee roaster')).toEqual(read('Moonwell', 'A slow coffee roaster'));
  });
});

describe('ideas', () => {
  const sets: Array<[string, Brief, Idea[]]> = BRIEFS.map(([name, about]) => { const b = read(name, about); return [name, b, imagineIdeas(b, 'seed-1')]; });

  it('pins fourteen to thirty on the wall, each with all five levels filled', () => {
    for (const [name, , ideas] of sets) {
      expect(ideas.length, name).toBeGreaterThanOrEqual(14);
      expect(ideas.length, name).toBeLessThanOrEqual(30);
      for (const i of ideas) {
        expect(CONCEPTS, `${name} ${i.id}`).toContain(i.concept);
        if (i.symbol) expect(SYMBOL_IDS, `${name} ${i.id}`).toContain(i.symbol);
        for (const [level, rule] of Object.entries(i.levels)) expect(rule.length, `${name} ${i.id} ${level}`).toBeGreaterThan(25);
        expect(/[.!?]$/.test(i.line), `${name} "${i.line}"`).toBe(true);
        expect(/undefined|\{|\}|\s{2,}/.test(`${i.title} ${i.line} ${Object.values(i.levels).join(' ')}`), `${name} ${i.id}`).toBe(false);
      }
    }
  });

  it('gives every idea its own id and a two-to-four word title no other idea has', () => {
    for (const [name, , ideas] of sets) {
      expect(new Set(ideas.map((i) => i.id)).size, name).toBe(ideas.length);
      expect(new Set(ideas.map((i) => i.title.toLowerCase())).size, name).toBe(ideas.length);
      for (const i of ideas) { expect(words(i.title), `${name} "${i.title}"`).toBeGreaterThanOrEqual(2); expect(words(i.title), `${name} "${i.title}"`).toBeLessThanOrEqual(4); }
    }
  });

  it('crosses several sources, and never opens every line the same way', () => {
    for (const [name, , ideas] of sets) {
      const sources = new Set(ideas.map((i) => i.source));
      expect(sources.size, name).toBeGreaterThanOrEqual(4);
      for (const s of ['truth', 'letter', 'abstract'] as const) expect(sources.has(s), `${name} ${s}`).toBe(true);
      const openings = new Map<string, number>();
      for (const i of ideas) { const k = i.line.split(/\s+/).slice(0, 2).join(' ').toLowerCase(); openings.set(k, (openings.get(k) ?? 0) + 1); }
      expect(Math.max(...openings.values()), name).toBeLessThanOrEqual(Math.ceil(ideas.length / 4));
    }
  });

  it('uses what the name gives, and quotes what the owner wrote', () => {
    const [, , moon] = sets.find(([n]) => n === 'Moonwell')!;
    expect(moon.some((i) => i.source === 'name' && i.symbol === 'moon')).toBe(true);
    expect(moon.some((i) => i.line.includes('"slow"'))).toBe(true);
    expect(moon.some((i) => i.title === 'The double O')).toBe(true);
    const [, , law] = sets.find(([n]) => n === 'Hartley & Rowe')!;
    expect(law.some((i) => i.source === 'character'), 'a law firm gets no mascot').toBe(false);
    expect(law.some((i) => i.title === 'H meets R')).toBe(true);
  });

  it('only promises a character the marks can draw: a named animal, or a plain face', () => {
    const animals = ['bird', 'cat', 'dog', 'horse', 'bee', 'butterfly', 'snail', 'fox', 'owl', 'whale', 'fish'];
    for (const [name, , ideas] of sets) {
      const cast = ideas.filter((i) => i.source === 'character');
      expect(cast.length, name).toBeLessThanOrEqual(2);
      for (const c of cast) {
        if (c.symbol) { expect(animals, `${name} ${c.title}`).toContain(c.symbol); expect(c.title, name).toMatch(/^(Meet the|The) /); }
        else expect(c.line, name).toMatch(/smiling face/);
      }
    }
  });

  it('keeps the dot idea for short names, and one at most', () => {
    for (const [name, b, ideas] of sets) {
      const dots = ideas.filter((i) => i.id.startsWith('letter:dot'));
      expect(dots.length, name).toBeLessThanOrEqual(1);
      if (dots.length) { expect(b.nameTraits.words.length, name).toBe(1); expect(b.nameTraits.letters, name).toBeLessThanOrEqual(5); }
    }
    expect(imagineIdeas(read('Kickback', 'A five-a-side football league'), 's').some((i) => i.id === 'letter:dot')).toBe(false);
  });

  it('describes abstract ideas in shapes the abstract families draw', () => {
    const drawn = /\b(rays?|petals?|rings?|circles?|squares?|arch(es)?|links?|bands?|planes?|line|curve|lattice|grid)\b/;
    for (const id of CONCEPTS) expect(CONCEPT_IDEAS[id].abs.form, id).toMatch(drawn);
    for (const id of CONCEPTS) expect(CONCEPT_IDEAS[id].abs.form, id).not.toMatch(/cross-hair|seal|stamp|quotation|drip|triangle|arrows passing/);
  });

  it('never says a subject does what it cannot: the trade supplies the object, a truth only how it is drawn', () => {
    for (const [name, , ideas] of sets) for (const i of ideas) {
      expect(i.line, name).not.toMatch(/\b(knot|thread|wheel|key|egg|cup) (pointing at somewhere higher|drawn like a landmark|with a grin|sending rings)/);
    }
  });

  it('isolates Arabic quoted inside an English line, so punctuation keeps its order', () => {
    const ideas = imagineIdeas(read('خبز الدار', 'مخبز في القاهرة بيعمل عيش بلدي كل يوم'), 's');
    for (const i of ideas) {
      const bare = i.line.replace(/\u2068[^\u2069]*\u2069/g, '');
      expect(isArabic(bare), i.line).toBe(false);
      expect(isArabic(i.title.replace(/\u2068[^\u2069]*\u2069/g, '')), i.title).toBe(false);
    }
    expect(ideas.some((i) => i.line.includes('\u2068القاهرة\u2069'))).toBe(true);
  });

  it('is deterministic, and a new seed changes the set', () => {
    const b = read('Moonwell', 'A slow coffee roaster in Lisbon. Small batch, never rushed.');
    expect(imagineIdeas(b, 'a')).toEqual(imagineIdeas(b, 'a'));
    expect(imagineIdeas(b, 'a').map((i) => i.line)).not.toEqual(imagineIdeas(b, 'b').map((i) => i.line));
  });
});

describe('voice', () => {
  const voices: Array<[string, Brief, Voice]> = [];
  BRIEFS.forEach(([name, about], n) => {
    const b = read(name, about);
    const ideas = imagineIdeas(b, 'seed-1');
    SCHOOLS.forEach((school, k) => voices.push([`${name} / ${school.id}`, b, writeVoice({ brief: b, idea: ideas[(n + k) % ideas.length], school: school.id, seed: 'seed-1' })]));
  });
  const textOf = (v: Voice): string[] => [v.tagline, ...v.headlines, v.support, ...v.calls, ...v.labels, ...v.principles.flatMap((p) => [p.title, p.detail]), ...v.doList, ...v.dontList];

  it('writes six to ten headlines of seven words or fewer, none twice', () => {
    for (const [who, , v] of voices) {
      expect(v.headlines.length, who).toBeGreaterThanOrEqual(6);
      expect(v.headlines.length, who).toBeLessThanOrEqual(10);
      expect(new Set(v.headlines.map((h) => h.toLowerCase())).size, who).toBe(v.headlines.length);
      for (const h of v.headlines) expect(words(h), `${who} "${h}"`).toBeLessThanOrEqual(7);
      expect(v.headlines.filter((h) => /^Every\b/.test(h)).length, who).toBeLessThanOrEqual(1);
    }
  });

  it('writes a tagline, one support sentence of sixteen words or fewer, calls, labels and rules', () => {
    for (const [who, , v] of voices) {
      expect(ids(TONE), who).toContain(v.tone);
      expect(v.tagline.length, who).toBeGreaterThan(3);
      expect(words(v.tagline), `${who} "${v.tagline}"`).toBeLessThanOrEqual(8);
      expect(words(v.support), `${who} "${v.support}"`).toBeLessThanOrEqual(16);
      expect(v.support.split(/[.!?؟]\s/).length, `${who} "${v.support}"`).toBe(1);
      expect(v.calls.length, who).toBeGreaterThanOrEqual(2);
      for (const c of v.calls) { expect(words(c), `${who} "${c}"`).toBeGreaterThanOrEqual(2); expect(words(c), `${who} "${c}"`).toBeLessThanOrEqual(4); }
      expect(v.labels.length, who).toBeGreaterThanOrEqual(3);
      expect(v.principles.length, who).toBeGreaterThanOrEqual(3);
      expect(v.doList.length, who).toBeGreaterThanOrEqual(3);
      expect(v.dontList.length, who).toBeGreaterThanOrEqual(3);
    }
  });

  it('never prints a borrowed word, an em dash, a "not X but Y", an unfilled slot or an invented fact', () => {
    for (const [who, , v] of voices) {
      for (const line of textOf(v)) {
        expect(BANNED.test(line), `${who} "${line}"`).toBe(false);
        expect(/[—{}]|undefined/.test(line), `${who} "${line}"`).toBe(false);
        expect(NOT_X_BUT_Y.test(line), `${who} "${line}"`).toBe(false);
        expect(INVENTED_FACT.test(line), `${who} "${line}"`).toBe(false);
      }
    }
  });

  it('speaks Arabic for a name written in Arabic, and only then', () => {
    for (const [who, b, v] of voices) {
      const lines = [v.tagline, ...v.headlines, v.support, ...v.calls];
      if (b.script === 'arabic') for (const l of lines) expect(isArabic(l), `${who} "${l}"`).toBe(true);
      else for (const l of lines) expect(isArabic(l), `${who} "${l}"`).toBe(false);
    }
    expect(voices.filter(([, b]) => b.script === 'arabic').length).toBeGreaterThanOrEqual(3 * SCHOOLS.length);
  });

  it('keeps a grave brand out of the playful register and a loud one out of a hush', () => {
    const law = read('Hartley & Rowe', 'A law firm for founders. Clear advice, honest fees, no surprises.');
    const lawIdea = imagineIdeas(law, 's')[0];
    for (const s of SCHOOLS) expect(['witty', 'energetic'], s.id).not.toContain(writeVoice({ brief: law, idea: lawIdea, school: s.id, seed: 's' }).tone);
    const gym = read('Pulse', 'A high-energy gym for people who hate gyms. Loud, bold, fun.');
    const gymIdea = imagineIdeas(gym, 's')[0];
    for (const s of SCHOOLS) expect(['calm', 'formal'], s.id).not.toContain(writeVoice({ brief: gym, idea: gymIdea, school: s.id, seed: 's' }).tone);
  });

  it('puts the idea first: the hero line serves the idea\'s concept', () => {
    const b = read('Moonwell', 'A slow coffee roaster in Lisbon. Small batch, never rushed.');
    const idea = imagineIdeas(b, 's').find((i) => i.concept === 'patience')!;
    const v = writeVoice({ brief: b, idea, school: 'soft-editorial', seed: 's' });
    const patient = [...SECTOR_COPY.coffee.lines.filter((l) => l.concepts.includes('patience')).map((l) => l.text), ...CONCEPT_COPY.patience.lines.map((l) => l.text.replace('{product}', 'cup'))];
    expect(patient).toContain(v.headlines[0]);
    expect(v.tone).toBe('calm');
  });

  it('signs off on what the owner said, in the trade they named', () => {
    const tag = (name: string, about: string): string[] => {
      const b = read(name, about);
      return imagineIdeas(b, 's').slice(0, 10).flatMap((idea) => SCHOOLS.slice(0, 3).map((sc) => writeVoice({ brief: b, idea, school: sc.id, seed: 's' }).tagline));
    };
    expect(tag('Hale & Ward', 'A law firm for family businesses. Serious, discreet, plain spoken.').join(' ')).not.toMatch(/beautiful/i);
    expect(tag('Sunfold', 'We install solar panels on ordinary houses. Honest, practical, optimistic.').join(' ')).not.toMatch(/taught|old way/i);
    expect(tag('Plainsong', 'A meditation and sleep app. Soft, spacious, unhurried.').join(' ')).not.toMatch(/therapy/i);
    expect(tag('Freight Union', 'Logistics for small factories. Fast, dependable, no nonsense.').join(' ')).not.toMatch(/street|chair/i);
  });

  it('is deterministic, varies with the seed, and survives an unknown school or concept', () => {
    const b = read('Tandem Pay', 'Fast invoicing and payments for freelancers, no jargon.');
    const idea = imagineIdeas(b, 's')[0];
    const a = writeVoice({ brief: b, idea, school: 'dark-precision', seed: 'one' });
    expect(writeVoice({ brief: b, idea, school: 'dark-precision', seed: 'one' })).toEqual(a);
    const seeds = ['two', 'three', 'four', 'five'].map((seed) => writeVoice({ brief: b, idea, school: 'dark-precision', seed }).headlines.join('|'));
    expect(new Set([a.headlines.join('|'), ...seeds]).size).toBeGreaterThan(1);
    const odd = writeVoice({ brief: b, idea: { ...idea, concept: 'no-such-concept' }, school: 'no-such-school', seed: 'one' });
    expect(odd.headlines.length).toBeGreaterThanOrEqual(6);
    expect(ids(TONE)).toContain(odd.tone);
  });
});
