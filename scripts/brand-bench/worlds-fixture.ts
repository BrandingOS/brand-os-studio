/**
 * Hand-made Worlds for the scenes department.
 *
 * Marks, words and palettes are being built by other departments, so scenes
 * are developed against these: six brands that share nothing (sector, school,
 * palette structure, type, device) plus one Arabic brand. Between them they
 * cover a 22-letter name, a 2-letter name and a right-to-left name — the three
 * cases a layout most often gets wrong.
 *
 * Wordmarks are set from the font files, so `loadWorlds()` is async: it loads
 * every face a world uses and only then builds the worlds.
 */
import { circle, combine, line, ngon, polar, rect, sector, type Shape } from '../../src/features/brand-director/core/geo';
import { contrast, mix, readable } from '../../src/features/brand-director/core/color';
import { hasArabic, loadFaces, setLine } from '../../src/features/brand-director/core/typeset';
import type {
  Brief, Couple, Device, FaceUse, Idea, Mark, MarkFamily, TypeSystem, Voice, Wordmark, World, WorldPalette,
} from '../../src/features/brand-director/core/types';

const face = (family: string, weight: number, c: FaceUse['case'] = 'as-is', tracking = 0, leading = 1): FaceUse => ({ family, weight, case: c, tracking, leading });

/** `lo` is computed, so a hand-picked ground can never ship with a supergraphic that shouts or vanishes. */
function couple(id: string, bg: string, fg: string, hi: string): Couple {
  let lo = bg;
  for (let k = 0.04; k < 0.6 && contrast(lo, bg) < 1.28; k += 0.02) lo = mix(bg, fg, k);
  return { id, bg, fg: readable(fg, bg, 4.6), hi: readable(hi, bg, 1.7), lo };
}

function wordmark(name: string, f: FaceUse): Wordmark {
  const probe = setLine(f, name, 100);
  const size = (100 * 100) / probe.capHeight;
  const l = setLine(f, name, size, 0, 0);
  return { d: l.d, width: l.width, ascent: l.ascent, descent: l.descent, xHeight: l.xHeight, treatment: 'plain', text: name };
}

function mark(id: string, family: MarkFamily, shape: Shape, unit: Shape, m: Pick<Mark, 'idea' | 'angle' | 'round' | 'weight'> & Partial<Mark>): Mark {
  const s = shape.fit(0, 0, 100, 100);
  const b = s.box;
  return { id, family, d: s.d, unit: unit.fit(4, 4, 92, 92).d, width: b.w, height: b.h, ...m };
}

interface Spec {
  id: string;
  name: string;
  about: string;
  sector: string;
  school: string;
  feel: Brief['feel'];
  idea: Pick<Idea, 'title' | 'line' | 'concept' | 'source' | 'symbol'>;
  mark: () => Mark;
  type: TypeSystem;
  palette: Omit<WorldPalette, 'couples'> & { couples: Array<[string, string, string, string]> };
  device: Device;
  voice: Voice;
}

const idea = (id: string, i: Spec['idea']): Idea => ({
  id, ...i,
  levels: { mark: 'The idea at its smallest.', device: 'The mark let out of the logo.', layout: 'The device sets the crop.', look: 'Colour and type follow the idea.', voice: 'Lines say it plainly.' },
});

const SPECS: Spec[] = [
  {
    id: 'lento', name: 'Lento', about: 'Slow coffee, roasted in small batches and poured without hurry.', sector: 'coffee', school: 'Soft Editorial',
    feel: { energy: -0.5, gravity: 0.1, order: -0.4, era: -0.3, rank: 0.3 },
    idea: { title: 'The held morning', line: 'A slow cup is a bowl that holds the morning sun.', concept: 'patience', source: 'truth', symbol: 'sun' },
    mark: () => mark('lento-mark', 'picture',
      sector(50, 46, 46, 0, 0, 180).cut(circle(50, 38, 27)).add(circle(50, 32, 20)),
      sector(50, 30, 46, 0, 0, 180),
      { idea: 'A bowl that holds the morning sun.', angle: 0, round: 0.5, weight: 0.28, symbol: 'sun' }),
    type: { structure: 'Soft editorial serif + grotesk', display: face('Fraunces', 600, 'as-is', -0.025, 0.98), text: face('Hanken Grotesk', 400, 'as-is', 0, 1.45), label: face('DM Mono', 400, 'upper', 0.07, 1.3) },
    palette: {
      structure: 'Earth and ember', brand: '#C8622D', second: '#E7C7A0', accent: '#F4B860', paper: '#F3E9DC', ink: '#2A1A14',
      names: { brand: 'Ember', second: 'Oat', accent: 'Honey', paper: 'Steamed milk', ink: 'Espresso' },
      ratio: { ink: 58, paper: 20, brand: 12, second: 7, accent: 3 },
      couples: [['espresso', '#2A1A14', '#F3E9DC', '#D9703A'], ['milk', '#F3E9DC', '#2A1A14', '#C8622D'], ['night', '#1B100C', '#E7C7A0', '#F4B860'], ['ember', '#C8622D', '#1B100C', '#F3E9DC'], ['oat', '#E7C7A0', '#2A1A14', '#C8622D']],
    },
    device: { kind: 'portal', angle: 0, count: 3, scale: 0.6, rule: 'The bowl of the mark, stood up as an arch.' },
    voice: {
      tone: 'warm', tagline: 'Coffee that takes its time',
      headlines: ['Slow mornings deserve better company', 'Nothing good was ever rushed', 'Pour. Wait. Then drink.', 'The long way round tastes better', 'Stay for the second cup', 'Roasted on Tuesdays, gone by Friday'],
      support: 'Small batches, roasted weekly and poured by people who are happy to wait with you.',
      calls: ['Find a table', 'Order beans', 'See the roast'],
      labels: ['Est. 2019', 'Batch No. 041', 'Roasted in Leith', 'Washed · Ethiopia', '250 g whole bean', 'Open 7 till 4'],
      principles: [{ title: 'Unhurried', detail: 'We say less and leave room.' }], doList: ['Leave space'], dontList: ['Shout'],
    },
  },
  {
    id: 'tally', name: 'Tally', about: 'A bank account for freelancers that counts every invoice and sets tax aside.', sector: 'bank', school: 'Chunky Pop',
    feel: { energy: 0.7, gravity: -0.3, order: 0.3, era: 0.5, rank: -0.4 },
    idea: { title: 'Count of five', line: 'Freelance money is counted one job at a time, so the bank is a tally.', concept: 'clarity', source: 'name' },
    mark: () => {
      const bars = [10, 31, 52, 73].map((x) => rect(x, 8, 14, 84, 7));
      const a: [number, number] = [0, 68], b: [number, number] = [97, 33];
      return mark('tally-mark', 'stripe',
        combine(bars).cut(line(a[0], a[1], b[0], b[1], 25)).add(line(a[0] + 5, a[1] - 1.8, b[0] - 2, b[1] + 0.7, 13, 'round')),
        rect(38, 4, 24, 92, 12),
        { idea: 'Four jobs done and the fifth struck through.', angle: -20, round: 0.5, weight: 0.14 });
    },
    type: { structure: 'Chunky display + plain sans', display: face('Bricolage Grotesque', 800, 'as-is', -0.035, 0.9), text: face('Figtree', 400, 'as-is', 0, 1.45), label: face('Figtree', 800, 'upper', 0.06, 1.3) },
    palette: {
      structure: 'Dark + acid', brand: '#C8F04A', second: '#123524', accent: '#F6C9D8', paper: '#F1F4E6', ink: '#0B2217',
      names: { brand: 'Payday lime', second: 'Ledger green', accent: 'Receipt pink', paper: 'Paper', ink: 'Late night' },
      ratio: { second: 60, brand: 22, paper: 10, accent: 5, ink: 3 },
      couples: [['ledger', '#123524', '#F1F4E6', '#C8F04A'], ['paper', '#F1F4E6', '#123524', '#1F6B45'], ['night', '#0B2217', '#C8F04A', '#F6C9D8'], ['lime', '#C8F04A', '#123524', '#1F6B45'], ['receipt', '#F6C9D8', '#123524', '#1F6B45']],
    },
    device: { kind: 'bars', angle: -20, count: 5, scale: 0.55, rule: 'The bars of the tally, each as long as the line beside it.' },
    voice: {
      tone: 'direct', tagline: 'Every job, counted',
      headlines: ['Get paid. Keep count.', 'Tax set aside before you blink', 'Invoices that chase themselves', 'One account for every odd job', 'Your accountant will be bored', 'Count on it'],
      support: 'An account built for people with five clients, three rates and no payroll department.',
      calls: ['Open an account', 'Send an invoice', 'See your tally'],
      labels: ['No. 0412', 'Paid in 2 days', 'Tax pot · 20%', 'Sort 04-00-12', 'Invoice sent', 'Free for year one'],
      principles: [{ title: 'Plain', detail: 'Numbers first.' }], doList: ['Say the number'], dontList: ['Hide fees'],
    },
  },
  {
    id: 'wobble', name: 'Wobble', about: 'A dentist for children where the first wobbly tooth is a party.', sector: 'dental', school: 'Illustrated World',
    feel: { energy: 0.5, gravity: -0.8, order: -0.5, era: 0.2, rank: -0.5 },
    idea: { title: 'The happy tooth', line: 'A wobbly tooth is good news, so the tooth is the one smiling.', concept: 'joy', source: 'character', symbol: 'tooth' },
    mark: () => mark('wobble-mark', 'face',
      rect(10, 6, 80, 62, 31).add(rect(10, 36, 35, 56, 17.5), rect(55, 36, 35, 56, 17.5))
        .cut(sector(50, 38, 22, 13, 18, 162, 'round'), circle(34, 29, 5), circle(66, 29, 5)).rotate(-8, 50, 50),
      sector(50, 30, 44, 22, 14, 166, 'round'),
      { idea: 'A tooth that is pleased to be loose.', angle: -8, round: 0.5, weight: 0.18, symbol: 'tooth' }),
    type: { structure: 'Chunky rounded display', display: face('Fredoka', 600, 'as-is', -0.02, 0.95), text: face('Outfit', 400, 'as-is', 0, 1.45), label: face('Outfit', 600, 'upper', 0.07, 1.3) },
    palette: {
      structure: 'Pastel + one saturated twin', brand: '#FFC9D6', second: '#BFEBD6', accent: '#FFE9A3', paper: '#FFF6EC', ink: '#5A1E3C',
      names: { brand: 'Gum pink', second: 'Mint rinse', accent: 'Butter', paper: 'Milk tooth', ink: 'Plum' },
      ratio: { brand: 56, paper: 18, second: 12, ink: 9, accent: 5 },
      couples: [['gum', '#FFC9D6', '#5A1E3C', '#E8507A'], ['milk', '#FFF6EC', '#5A1E3C', '#E8507A'], ['plum', '#5A1E3C', '#FFC9D6', '#FFE9A3'], ['mint', '#BFEBD6', '#0F4A45', '#17A088'], ['butter', '#FFE9A3', '#6B3F12', '#F08A24'], ['sky', '#C4E3FF', '#1D3F7A', '#3D7DE0']],
    },
    device: { kind: 'stickers', angle: -8, count: 6, scale: 0.5, rule: 'The smile of the mark, handed out as stickers.' },
    voice: {
      tone: 'playful', tagline: 'Brave little teeth',
      headlines: ['Wobbly teeth welcome', 'Open wide, giggle loud', 'First tooth out? Ring the bell', 'Brushing is a team sport', 'Nobody leaves without a sticker', 'Say aaah, then say hooray'],
      support: 'Gentle check-ups for small people, with a bell to ring when a tooth comes out.',
      calls: ['Book a visit', 'Meet the team', 'Get a sticker'],
      labels: ['Ages 0 to 12', 'Brave Club', 'Tooth No. 1', 'Two minutes, twice', 'Open Saturdays', 'Room 3'],
      principles: [{ title: 'Kind', detail: 'Never scary.' }], doList: ['Cheer'], dontList: ['Lecture'],
    },
  },
  {
    id: 'northfield', name: 'Northfield Observatory', about: 'A public observatory and museum of the night sky, open after dark.', sector: 'museum', school: 'Institutional Neon',
    feel: { energy: 0.8, gravity: 0.2, order: 0.6, era: 0.6, rank: 0.1 },
    idea: { title: 'The open dome', line: 'The dome opens one slit to the sky, and everything looks through it.', concept: 'discovery', source: 'trade', symbol: 'star' },
    mark: () => {
      const tip = polar(50, 72, 62, -62);
      return mark('northfield-mark', 'cut',
        sector(50, 72, 46, 0, 180, 360).cut(line(50, 72, tip[0], tip[1], 11)).add(circle(tip[0], tip[1], 7.5), rect(4, 79, 92, 10)),
        line(20, 88, 60, 34, 20).add(circle(79, 14, 14)),
        { idea: 'A dome with its slit open to one star.', angle: -62, round: 0.06, weight: 0.11, symbol: 'star' });
    },
    type: { structure: 'Condensed caps poster', display: face('Anton', 400, 'upper', 0.005, 0.9), text: face('Plus Jakarta Sans', 400, 'as-is', 0, 1.45), label: face('JetBrains Mono', 500, 'upper', 0.06, 1.3) },
    palette: {
      structure: 'Dark anchor + neon', brand: '#D7FF3A', second: '#6747F5', accent: '#F2F0F7', paper: '#F2F0F7', ink: '#15121F',
      names: { brand: 'Aurora', second: 'Ultraviolet', accent: 'Moonlight', paper: 'Moonlight', ink: 'New moon' },
      ratio: { brand: 55, ink: 28, second: 10, paper: 5, accent: 2 },
      couples: [['aurora', '#D7FF3A', '#15121F', '#6747F5'], ['moon', '#F2F0F7', '#15121F', '#6747F5'], ['newmoon', '#15121F', '#F2F0F7', '#D7FF3A'], ['uv', '#6747F5', '#F2F0F7', '#D7FF3A'], ['dusk', '#231E33', '#D7FF3A', '#7B5CFF']],
    },
    device: { kind: 'rays', angle: 28, count: 14, scale: 0.7, rule: 'The slit of the dome, repeated as beams from one point.' },
    voice: {
      tone: 'bold', tagline: 'Look up',
      headlines: ['The sky is open late', 'Look up. Stay up.', 'Four billion years, free on Thursdays', 'Bring your own questions', 'Tonight: Saturn, clearly', 'Dark skies ahead'],
      support: 'A working telescope, a hall of old instruments and a roof that opens when the clouds do.',
      calls: ['Book tonight', 'See what is up', 'Become a member'],
      labels: ['Open till 23:00', 'Dome 2', 'Lat 55.92° N', 'Free Thursdays', 'Est. 1894', 'Member No. 20418'],
      principles: [{ title: 'Curious', detail: 'Questions first.' }], doList: ['Invite'], dontList: ['Lecture'],
    },
  },
  {
    id: 'hale', name: 'Hale & Ward', about: 'A law firm for family businesses, three generations in the same building.', sector: 'law', school: 'Heritage Crest',
    feel: { energy: -0.6, gravity: 0.9, order: 0.7, era: -0.8, rank: 0.8 },
    idea: { title: 'The same door', line: 'Clients have walked through one door for ninety years; the H is that door.', concept: 'heritage', source: 'letter', symbol: 'door' },
    mark: () => mark('hale-mark', 'initial',
      rect(12, 5, 76, 90).cut(rect(35, 62, 30, 34).add(circle(50, 62, 15)), rect(35, 4, 30, 21).add(circle(50, 25, 15))),
      rect(27, 46, 46, 50).add(circle(50, 46, 23)),
      { idea: 'An H whose lower half is a doorway.', angle: 0, round: 0.02, weight: 0.23, letter: 'H', symbol: 'door' }),
    type: { structure: 'High-contrast serif + slab labels', display: face('Playfair Display', 700, 'as-is', -0.015, 1.02), text: face('Newsreader', 500, 'as-is', 0, 1.45), label: face('Besley', 700, 'upper', 0.12, 1.3) },
    palette: {
      structure: 'Heritage pair + metal', brand: '#5B1A27', second: '#C3A06A', accent: '#1F3A30', paper: '#F4EDE0', ink: '#1F1414',
      names: { brand: 'Chancery red', second: 'Brass plate', accent: 'Baize', paper: 'Deed paper', ink: 'Seal black' },
      ratio: { paper: 56, brand: 26, second: 9, ink: 6, accent: 3 },
      couples: [['chancery', '#5B1A27', '#F4EDE0', '#C3A06A'], ['deed', '#F4EDE0', '#1F1414', '#5B1A27'], ['seal', '#1F1414', '#F4EDE0', '#C3A06A'], ['brass', '#C3A06A', '#1F1414', '#5B1A27'], ['baize', '#1F3A30', '#F4EDE0', '#C3A06A']],
    },
    device: { kind: 'frame', angle: 0, count: 2, scale: 0.4, rule: 'The doorway of the H, drawn round the page.' },
    voice: {
      tone: 'formal', tagline: 'Counsel that stays',
      headlines: ['Same door since 1931', 'We read the small print twice', 'Good counsel keeps', 'Three generations, one handshake', 'Advice you can leave to your children', 'Quietly on your side'],
      support: 'Solicitors to family firms: succession, property and the disputes nobody planned for.',
      calls: ['Arrange a meeting', 'Our partners', 'Read the note'],
      labels: ['Est. 1931', '14 Chancery Row', 'Private client', 'Ref. HW/2207', 'Partners · Solicitors', 'By appointment'],
      principles: [{ title: 'Measured', detail: 'Few words, weighed.' }], doList: ['Be exact'], dontList: ['Sell'],
    },
  },
  {
    id: 'ox', name: 'Ox', about: 'AI security that guards a company’s models and lets one thing through at a time.', sector: 'security', school: 'Structural Mono',
    feel: { energy: 0.2, gravity: 0.7, order: 0.9, era: 0.9, rank: 0.2 },
    idea: { title: 'One way in', line: 'A guarded core with a single entry: the O is the wall, the x is the gate.', concept: 'protection', source: 'fusion', symbol: 'lock' },
    mark: () => mark('ox-mark', 'cut',
      rect(5, 5, 90, 90, 12).cut(rect(25, 25, 50, 50, 3)).cut(line(58, 42, 100, 0, 9)).add(ngon(50, 50, 15, 4, 0)),
      rect(8, 8, 84, 30).add(rect(8, 8, 30, 84)),
      { idea: 'A wall round a core, with one gate cut through it.', angle: -45, round: 0.13, weight: 0.2, symbol: 'lock' }),
    type: { structure: 'Grotesk + mono labels', display: face('Geist', 600, 'as-is', -0.04, 0.92), text: face('Geist', 400, 'as-is', 0, 1.45), label: face('Geist Mono', 500, 'upper', 0.05, 1.3) },
    palette: {
      structure: 'Black, white and one electric', brand: '#FF4A1C', second: '#D9D9D4', accent: '#8A8A86', paper: '#F5F5F2', ink: '#0E0E0F',
      names: { brand: 'Tripwire', second: 'Concrete', accent: 'Steel', paper: 'Clean room', ink: 'Vault' },
      ratio: { ink: 62, paper: 24, second: 7, brand: 5, accent: 2 },
      couples: [['vault', '#0E0E0F', '#F5F5F2', '#FF4A1C'], ['clean', '#F5F5F2', '#0E0E0F', '#FF4A1C'], ['steel', '#1A1A1C', '#F5F5F2', '#8A8A86'], ['tripwire', '#FF4A1C', '#0E0E0F', '#F5F5F2'], ['concrete', '#D9D9D4', '#0E0E0F', '#FF4A1C']],
    },
    device: { kind: 'halftone', angle: -45, count: 40, scale: 0.7, rule: 'The mark read out as a grid of signals.' },
    voice: {
      tone: 'precise', tagline: 'One way in',
      headlines: ['Nothing gets in sideways', 'Your model, under guard', 'One gate. Watched.', 'We read every prompt', 'Trust, then verify, then log', 'Quiet until it matters'],
      support: 'Ox sits between your models and the world, checks every request and keeps the record.',
      calls: ['Request access', 'Read the docs', 'See a trace'],
      labels: ['v 4.2.0', '0 breaches · 412 days', 'Gate 01 · Open', 'Latency 11 ms', 'SOC 2 · Type II', 'Region eu-west'],
      principles: [{ title: 'Exact', detail: 'Numbers, not adjectives.' }], doList: ['Show the log'], dontList: ['Scare'],
    },
  },
  {
    id: 'khubz', name: 'خبز الدار', about: 'مخبز الحي: خبز طازج كل صباح من فرن حجري.', sector: 'bakery', school: 'Kinetic Civic',
    feel: { energy: 0.3, gravity: -0.2, order: 0, era: -0.3, rank: -0.3 },
    idea: { title: 'قوس الفرن', line: 'فم الفرن قوس، والرغيف قوس، والبيت قوس.', concept: 'home', source: 'trade', symbol: 'bread' },
    mark: () => mark('khubz-mark', 'echo',
      sector(50, 82, 46, 33, 180, 360).add(sector(50, 82, 24, 11, 180, 360), rect(4, 86, 92, 9, 4.5)),
      sector(50, 76, 46, 24, 180, 360),
      { idea: 'قوس الفرن والرغيف في شكل واحد.', angle: 0, round: 0.5, weight: 0.13, symbol: 'bread' }),
    type: { structure: 'Arabic display + plain text', display: face('Tajawal', 800, 'as-is', 0, 1.25), text: face('Tajawal', 400, 'as-is', 0, 1.6), label: face('Readex Pro', 400, 'as-is', 0, 1.4) },
    palette: {
      structure: 'Owned single hue', brand: '#E8B24A', second: '#17335C', accent: '#D8452B', paper: '#FBF3E4', ink: '#1C1A17',
      names: { brand: 'قمح', second: 'ليل', accent: 'جمر', paper: 'طحين', ink: 'فحم' },
      ratio: { brand: 58, second: 20, paper: 14, accent: 5, ink: 3 },
      couples: [['wheat', '#E8B24A', '#17335C', '#D8452B'], ['flour', '#FBF3E4', '#17335C', '#D8452B'], ['night', '#17335C', '#FBF3E4', '#E8B24A'], ['coal', '#1C1A17', '#E8B24A', '#D8452B'], ['ember', '#D8452B', '#1C1A17', '#FBF3E4']],
    },
    device: { kind: 'ripple', angle: 0, count: 5, scale: 0.6, rule: 'قوس الشعار يتكرر كحرارة الفرن.' },
    voice: {
      tone: 'warm', tagline: 'خبز اليوم من فرن الحي',
      headlines: ['الخبز الطيب لا ينتظر', 'من الفرن إلى بابك', 'صباح الخير يبدأ برغيف', 'عجين الأمس خبز اليوم', 'رائحة تعرف الطريق', 'خذ رغيفا لجارك'],
      support: 'نخبز قبل الفجر في فرن حجري ونفتح الباب حين يسخن الرغيف الأول.',
      calls: ['اطلب الآن', 'زرنا اليوم', 'قائمة الخبز'],
      labels: ['منذ ١٩٨٤', 'فرن حجري', 'رغيف رقم ٠١', 'يفتح ٥ صباحا', 'طحين كامل', 'حي الروضة'],
      principles: [{ title: 'دافئ', detail: 'كلام الجيران.' }], doList: ['رحب'], dontList: ['تكلف'],
    },
  },
];

function build(s: Spec): World {
  const m = s.mark();
  const brief: Brief = {
    name: s.name, about: s.about, script: hasArabic(s.name) ? 'arabic' : 'latin', push: 1, sector: s.sector, personality: [s.voice.tone],
    truths: [{ concept: s.idea.concept, weight: 1, from: 'words' }], feel: s.feel,
    nameTraits: { words: s.name.split(/\s+/), initials: s.name[0].toUpperCase(), letters: s.name.replace(/\s/g, '').length, hasRound: /[oO0]/.test(s.name), hasDot: /[ij]/.test(s.name), symbols: [] },
  };
  return {
    id: s.id, seed: `fixture/${s.id}`, brief, idea: idea(`${s.id}-idea`, s.idea), school: s.school, mark: m,
    wordmark: wordmark(s.name, s.type.display),
    palette: { ...s.palette, couples: s.palette.couples.map(([id, bg, fg, hi]) => couple(id, bg, fg, hi)) },
    type: s.type, device: s.device, voice: s.voice,
    why: [`You said: ${s.about}`], notes: [],
  };
}

export const FIXTURE_FACES: FaceUse[] = SPECS.flatMap((s) => [s.type.display, s.type.text, s.type.label]);

/** All seven: six Latin worlds, then the Arabic one. */
export async function loadWorlds(): Promise<World[]> {
  await loadFaces(FIXTURE_FACES, true);
  return SPECS.map(build);
}
