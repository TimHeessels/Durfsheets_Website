import { readFileSync, readdirSync } from 'fs';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const flatten = (obj, prefix = '') =>
    Object.entries(obj).reduce((acc, [k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        return Object.assign(acc, v && typeof v === 'object' ? flatten(v, key) : { [key]: v });
    }, {});

const keys = flatten(JSON.parse(read('localisation/en.json')));

const PLURALS = ['_one', '_other', '_zero', '_two', '_few', '_many'];
const resolves = (k) => k in keys || PLURALS.some((s) => (k + s) in keys);

const SOURCES = [
    'js/app.js', 'js/main.js',
    'js/features/log.js', 'js/features/dice.js', 'js/features/images.js',
    'js/features/character-generator.js', 'js/features/character-sheet.js', 'js/features/character-sheet-pdf.js',
    'js/features/party-drag.js',
    'js/lib/helpers.js', 'js/lib/dom-helpers.js', 'js/lib/panel-popup.js', 'js/lib/value-controls.js', 'js/lib/rich-text.js',
    'js/core/i18n.js', 'js/offline.js',
];

const problems = [];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

for (const file of SOURCES) {
    const text = read(file);
    for (const m of text.matchAll(/i18next\.t\(\s*'([A-Za-z0-9_.]+)'\s*(?=[,)])/g)) {
        if (!resolves(m[1])) problems.push({ file, key: m[1], line: lineOf(text, m.index) });
    }
}

const html = read('index.html');
for (const m of html.matchAll(/static-i18n\s*=\s*"([^"]+)"/g)) {
    if (!resolves(m[1])) problems.push({ file: 'index.html', key: m[1], line: lineOf(html, m.index) });
}

const MARKUP = /<\/?[A-Za-z][^>]*>|&[A-Za-z]+;|&#\d+;/;
const htmlProblems = [];
for (const file of readdirSync(new URL('localisation/', root)).filter((f) => f.endsWith('.json'))) {
    const strings = flatten(JSON.parse(read(`localisation/${file}`)));
    for (const [key, value] of Object.entries(strings)) {
        const found = typeof value === 'string' && value.match(MARKUP);
        if (found) htmlProblems.push({ file: `localisation/${file}`, key, found: found[0] });
    }
}

for (const lang of ['nl']) {
    const other = flatten(JSON.parse(read(`localisation/${lang}.json`)));
    const stale = Object.keys(other).filter((k) => !(k in keys));
    const done = Object.keys(other).filter((k) => k in keys).length;
    const pct = ((done / Object.keys(keys).length) * 100).toFixed(0);
    console.log(`${lang}.json: ${done}/${Object.keys(keys).length} keys translated (${pct}%), ${stale.length} stale`);
    for (const k of stale) console.log(`   stale (not in en.json): ${k}`);
}

if (problems.length === 0 && htmlProblems.length === 0) {
    console.log('OK - every complete localisation key resolves, and no translation contains HTML.');
    process.exit(0);
}

for (const { file, key, line } of problems)
    console.error(`missing: ${key.padEnd(40)} ${file}:${line}`);
if (problems.length > 0)
    console.error(`\n${problems.length} unresolved key(s).`);

for (const { file, key, found } of htmlProblems)
    console.error(`html:    ${key.padEnd(40)} ${file} contains ${found}`);
if (htmlProblems.length > 0)
    console.error(`\n${htmlProblems.length} translation(s) with HTML. Use \\n for line breaks, **bold** and [label](https://...) instead.`);
process.exit(1);
