import { inc, dec, updateSearchList } from './lib/dom-helpers.js?v=54';

window.inc = inc;
window.dec = dec;
window.updateSearchList = updateSearchList;

await import('./app.js?v=54');
