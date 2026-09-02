// Flags localisation keys the code asks for but en.json doesn't have.
//
// Those render to the user as "[missing] <key>" (see the parseMissingKeyHandler in
// js/core/i18n.js), which is easy to miss until someone hits that exact panel.
//
// Only keys written out in full are checked. Keys built by concatenation
// ('stat_boxes.' + statName) can't be resolved without running the app, so they
// are skipped rather than reported as false alarms.
//
// Usage: node tools/check-i18n.mjs
import { readFileSync } from 'fs';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const flatten = (obj, prefix = '') =>
    Object.entries(obj).reduce((acc, [k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        return Object.assign(acc, v && typeof v === 'object' ? flatten(v, key) : { [key]: v });
    }, {});

const keys = flatten(JSON.parse(read('localisation/en.json')));

// i18next picks a _one/_other/... variant based on the count it is passed, so a key
// with only plural forms still resolves.
const PLURALS = ['_one', '_other', '_zero', '_two', '_few', '_many'];
const resolves = (k) => k in keys || PLURALS.some((s) => (k + s) in keys);

const SOURCES = [
    'js/app.js', 'js/main.js',
    'js/features/log.js', 'js/features/dice.js', 'js/features/images.js',
    'js/lib/helpers.js', 'js/lib/dom-helpers.js', 'js/core/i18n.js',
];

const problems = [];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

for (const file of SOURCES) {
    const text = read(file);
    // The lookahead keeps us to complete keys: anything concatenated onto the
    // string ends in '+' instead of ',' or ')'.
    for (const m of text.matchAll(/i18next\.t\(\s*'([A-Za-z0-9_.]+)'\s*(?=[,)])/g)) {
        if (!resolves(m[1])) problems.push({ file, key: m[1], line: lineOf(text, m.index) });
    }
}

const html = read('index.html');
for (const m of html.matchAll(/static-i18n\s*=\s*"([^"]+)"/g)) {
    if (!resolves(m[1])) problems.push({ file: 'index.html', key: m[1], line: lineOf(html, m.index) });
}

// Other languages fall back to English for anything they are missing, so a gap there
// is not a bug - but a key they define that English no longer has is dead weight.
for (const lang of ['nl']) {
    const other = flatten(JSON.parse(read(`localisation/${lang}.json`)));
    const stale = Object.keys(other).filter((k) => !(k in keys));
    const done = Object.keys(other).filter((k) => k in keys).length;
    const pct = ((done / Object.keys(keys).length) * 100).toFixed(0);
    console.log(`${lang}.json: ${done}/${Object.keys(keys).length} keys translated (${pct}%), ${stale.length} stale`);
    for (const k of stale) console.log(`   stale (not in en.json): ${k}`);
}

if (problems.length === 0) {
    console.log('OK - every complete localisation key resolves.');
    process.exit(0);
}

for (const { file, key, line } of problems)
    console.error(`missing: ${key.padEnd(40)} ${file}:${line}`);
console.error(`\n${problems.length} unresolved key(s).`);
process.exit(1);
