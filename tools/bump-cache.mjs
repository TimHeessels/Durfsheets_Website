import { readFileSync, writeFileSync, readdirSync } from 'fs';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const check = process.argv.includes('--check');
const bump = process.argv.includes('--bump');

const CONFIG = 'js/core/config.js';
const CACHE_RE = /(export const cacheVersion\s*=\s*)(\d+)/;

let config = read(CONFIG);
let version = config.match(CACHE_RE)?.[2];
if (!version) {
    console.error(`Could not read cacheVersion from ${CONFIG}`);
    process.exit(1);
}

if (bump) {
    if (check) {
        console.error('--bump and --check cannot be combined.');
        process.exit(1);
    }
    const next = String(Number(version) + 1);
    config = config.replace(CACHE_RE, `$1${next}`);
    writeFileSync(new URL(CONFIG, root), config);
    console.log(`cacheVersion ${version} -> ${next}`);
    version = next;
}

//Walked, not listed - a hardcoded list silently misses newly added files
const SCAN_DIRS = ['js', 'css'];
const SCAN_EXT = ['.js', '.css'];
const SKIP_DIRS = ['js/vendor'];

function walk(dir, found = []) {
    const here = new URL(dir + '/', root);
    for (const entry of readdirSync(here, { withFileTypes: true })) {
        const rel = dir + '/' + entry.name;
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.includes(rel)) walk(rel, found);
        } else if (SCAN_EXT.some(e => entry.name.endsWith(e))) {
            found.push(rel);
        }
    }
    return found;
}

const TARGETS = [
    'index.html', 'generator.html',
    ...SCAN_DIRS.flatMap(d => walk(d)),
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
