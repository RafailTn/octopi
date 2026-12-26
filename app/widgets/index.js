// Widget registry. A widget module exports { name, defaults(params), derive(params, state), create(el, params, api) }.
// `defaults` and `derive` are pure (no DOM) so lessons can be validated in Node.

import fnplot from './fnplot.js';
import sim from './sim.js';
import dist from './dist.js';
import strip from './strip.js';
import table2x2 from './table2x2.js';
import ptable from './ptable.js';
import heat from './heat.js';
import code from './code.js';
import dag from './dag.js';
import chain from './chain.js';
import linmap from './linmap.js';
import contour from './contour.js';
import icons from './icons.js';

export const widgets = { fnplot, sim, dist, strip, table2x2, ptable, heat, code, dag, chain, linmap, contour, icons };
export const register = w => { widgets[w.name] = w; };
