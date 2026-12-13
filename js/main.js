import { inc, dec, updateSearchList } from './lib/dom-helpers.js';

window.inc = inc;
window.dec = dec;
window.updateSearchList = updateSearchList;

await import('./app.js');
