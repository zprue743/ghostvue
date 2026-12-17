/* global document, window */

/*
 * Entry for the row window prototypes. The mounted prototype is exposed as
 * `window.prototypeFixture` so ../measure.mjs can place rows at exact offsets
 * before it starts pressing keys; every trace step itself uses real input.
 */

import { mountGantt } from './gantt.js'
import { mountGrid } from './grid.js'

const params = new URLSearchParams(window.location.search)
const root = document.getElementById('app')
window.prototypeFixture =
  params.get('view') === 'gantt'
    ? mountGantt(root, params)
    : mountGrid(root, params)
document.documentElement.dataset.ready = 'true'
