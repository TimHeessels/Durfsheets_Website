// DurfSheets entry point.
//
// This module exists to (a) install the window bridge that the inline handler
// attributes in index.html depend on, and (b) start the application.
//
// `inc`, `dec` and `updateSearchList` are referenced from `onclick=` / `onkeyup=`
// attributes in index.html, which resolve names against `window` only, so they
// must be exposed there explicitly.
//
// app.js is loaded with a DYNAMIC import on purpose: static `import` declarations
// are hoisted and would evaluate app.js BEFORE the assignments below, whereas the
// bridge must be in place first. Do not convert this to a static import.
import { inc, dec, updateSearchList } from './lib/dom-helpers.js?v=21';

window.inc = inc;
window.dec = dec;
window.updateSearchList = updateSearchList;

await import('./app.js?v=21');
