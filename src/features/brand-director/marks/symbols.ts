/**
 * The symbol library: every drawable subject the Director can name.
 *
 * Hand-drawn in code, not generated: a subject earns its place by being
 * recognisable with no label at 48px, in at most five shapes. The drawings
 * live in `symbols/` by theme; this file is the one door in.
 */
import type { SymbolDef } from '../core/contracts';
import type { SymbolId } from '../core/types';
import { CREATURES } from './symbols/creatures';
import { EXTRAS } from './symbols/extras';
import { GOODS } from './symbols/goods';
import { NATURE } from './symbols/nature';
import { PLACES } from './symbols/places';
import { THINGS } from './symbols/things';

const ALL: SymbolDef[] = [...NATURE, ...CREATURES, ...PLACES, ...THINGS, ...GOODS, ...EXTRAS];

export const SYMBOLS: Record<SymbolId, SymbolDef> = Object.fromEntries(ALL.map((s) => [s.id, s]));
