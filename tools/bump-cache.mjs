// Rewrites every `?v=` cache-busting marker to match applicationVersion.
//
// DurfSheets is served as plain static files, so a browser that already has
// css/style.css or js/app.js in its cache will happily keep using the old copy
// after a deploy. The `?v=N` query string is what makes each release look like a
// new URL. Keeping those markers correct by hand does not scale: index.html and
// the whole ES module graph each carry their own, and a marker that is merely
// STALE is worse than one that is missing, because it pins the file to an old
// version instead of just revalidating it.
//
// Module imports are the subtle part. `<script src="js/main.js?v=21">` does NOT
// pass ?v=21 down to anything main.js imports - each import specifier is its own
// URL and needs its own marker, or the browser serves cached module code beneath
// a freshly-loaded entry point.
//
// The JSON data files under JsonFiles/ are fetched at runtime from app.js and
// carry their own markers built from applicationVersion, so they are covered by
// rewriting app.js rather than by listing them here. They MUST stay busted: the
// item picker resolves each row's name through i18next, so a stale
// PresetItems.json paired with a fresh en.json renders "[missing]
// preset_items.<key>_name" for any item a release removed.
//
// Vendor files under js/vendor/ are deliberately left alone: they only change
// when the library itself is replaced, at which point the filename or contents
// change anyway.
//
// Usage: node tools/bump-cache.mjs          (rewrite to applicationVersion)
//        node tools/bump-cache.mjs --check  (report only; exit 1 if stale)
import { readFileSync, writeFileSync } from 'fs';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const check = process.argv.includes('--check');

const config = read('js/core/config.js');
const version = config.match(/export const applicationVersion\s*=\s*(\d+)/)?.[1];
if (!version) {
    console.error('Could not read applicationVersion from js/core/config.js');
    process.exit(1);
}

// Every file that can carry a marker. i18n.js builds its own marker from
// applicationVersion at runtime, so it needs no rewriting here.
const TARGETS = [
    'index.html',
    'js/main.js', 'js/app.js',
    'js/core/config.js', 'js/core/constants.js', 'js/core/custom-dice.js',
    'js/core/dice-themes.js', 'js/core/firebase.js', 'js/core/i18n.js', 'js/core/state.js',
    'js/features/dice.js', 'js/features/images.js', 'js/features/log.js',
    'js/lib/d20.js', 'js/lib/dom-helpers.js', 'js/lib/helpers.js',
];

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

let stale = 0;
let changed = 0;

for (const file of TARGETS) {
    const text = read(file);
    let fileStale = 0;

    for (const m of text.matchAll(/\?v=(\d+)/g)) {
        if (m[1] !== version) {
            console.log(`   ${file}:${lineOf(text, m.index)}  ?v=${m[1]} -> ?v=${version}`);
            fileStale++;
        }
    }

    if (fileStale === 0) continue;
    stale += fileStale;

    if (!check) {
        writeFileSync(new URL(file, root), text.replace(/\?v=\d+/g, `?v=${version}`));
        changed++;
    }
}

if (stale === 0) {
    console.log(`OK - every ?v= marker is at ${version}.`);
    process.exit(0);
}

if (check) {
    console.error(`\n${stale} stale marker(s). Run: node tools/bump-cache.mjs`);
    process.exit(1);
}

console.log(`\nUpdated ${stale} marker(s) across ${changed} file(s) to ?v=${version}.`);
