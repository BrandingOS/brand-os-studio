/**
 * Prints what the words-and-ideas department makes of a set of briefs, for reading by eye.
 * Copy cannot be unit-tested for quality; this is the proof sheet a copy chief marks up.
 *
 *   npx vite-node --config scripts/brand-bench.vite.mjs scripts/brand-words.mts            every brief, short form
 *   npx vite-node --config scripts/brand-bench.vite.mjs scripts/brand-words.mts -- full    all five levels of every idea
 *   npx vite-node --config scripts/brand-bench.vite.mjs scripts/brand-words.mts -- law     only briefs whose name or text matches
 */
import { imagineIdeas } from '../src/features/brand-director/brain/ideas';
import { readBrief } from '../src/features/brand-director/brain/read';
import { writeVoice } from '../src/features/brand-director/brain/voice';
import { BRIEFS } from '../src/features/brand-director/__tests__/words.briefs';

const SCHOOLS = ['soft-editorial', 'chunky-pop', 'heritage-crest', 'dark-precision', 'kinetic-civic', 'institutional-neon', 'earth-collage', 'illustrated-world'];

{
  const args = process.argv.slice(2).filter((a) => a !== '--');
  const full = args.includes('full');
  const only = args.find((a) => a !== 'full')?.toLowerCase();
  BRIEFS.filter(([n, a]) => !only || `${n} ${a}`.toLowerCase().includes(only)).forEach(([name, about], i) => {
    const brief = readBrief({ name, about, push: 1 });
    console.log(`\n${'='.repeat(100)}\n${name}  |  ${about || '(nothing said)'}`);
    console.log(`  sector ${brief.sector} (${brief.industry})  audience ${brief.audience}  positioning ${brief.positioning}  personality ${brief.personality.join(', ')}`);
    console.log(`  truths ${brief.truths.map((t) => `${t.concept} ${t.weight}${t.evidence ? ` "${t.evidence}"` : ''} [${t.from}]`).join(' · ')}`);
    console.log(`  feel ${Object.entries(brief.feel).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  ')}   initials ${brief.nameTraits.initials}  name symbols ${brief.nameTraits.symbols.join(', ') || 'none'}`);
    const ideas = imagineIdeas(brief, 'bench');
    console.log(`\n  IDEAS (${ideas.length})`);
    for (const idea of ideas) {
      console.log(`   [${idea.source.padEnd(9)}] ${idea.title}  ::  ${idea.line}`);
      if (full) for (const [k, v] of Object.entries(idea.levels)) console.log(`        ${k.padEnd(6)} ${v}`);
    }
    [ideas[0], ideas[Math.min(ideas.length - 1, 5)]].forEach((idea, j) => {
      const school = SCHOOLS[(i * 2 + j) % SCHOOLS.length];
      const v = writeVoice({ brief, idea, school, seed: 'bench' });
      console.log(`\n  VOICE for "${idea.title}" (${idea.concept}) in ${school}: tone ${v.tone}`);
      console.log(`   tagline   ${v.tagline}`);
      v.headlines.forEach((h, k) => console.log(`   ${k === 0 ? 'HERO     ' : '         '} ${h}`));
      console.log(`   support   ${v.support}`);
      console.log(`   calls     ${v.calls.join(' | ')}     labels ${v.labels.join(' | ')}`);
      if (full || j === 0) {
        console.log(`   principles ${v.principles.map((p) => `${p.title}: ${p.detail}`).join('  //  ')}`);
        console.log(`   do   ${v.doList.join('  /  ')}\n   dont ${v.dontList.join('  /  ')}`);
      }
    });
  });
}
