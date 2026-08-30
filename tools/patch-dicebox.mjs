// Re-applies DurfSheets' local changes to the vendored dice-box-threejs bundle.
//
// WHY THIS EXISTS
// dice-box-threejs keeps its die-type table in a module-private const and gives
// no way to register new types at runtime, so DurfSheets' custom dice (light
// dice) have to be injected into the bundle itself. Dropping in a new release of
// the library therefore silently removes them, and rolls quietly fall back to
// plain numbered dice.
//
// USAGE
//     node tools/patch-dicebox.mjs            apply the patches
//     node tools/patch-dicebox.mjs --check    verify only, change nothing
//
// UPDATING THE LIBRARY
//     1. download the new bundle over js/vendor/dice-box-threejs.es.js
//     2. node tools/patch-dicebox.mjs
//     3. roll light dice and confirm the X-face dice still appear
//
// The die definitions themselves live in js/core/custom-dice.js, which is the
// source of truth. This script only injects them.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.join(root, 'js', 'vendor', 'dice-box-threejs.es.js');
const DEFS = path.join(root, 'js', 'core', 'custom-dice.js');

const checkOnly = process.argv.includes('--check');

/** Render one die definition as source, matching the bundle's own formatting. */
function renderDie(key, def) {
    const lines = [`  ${key}: {`];
    lines.push(`    name: ${JSON.stringify(def.name)},`);
    if (def.type) lines.push(`    type: ${JSON.stringify(def.type)},`);
    lines.push(`    labels: [${def.labels.map(l => JSON.stringify(l)).join(', ')}],`);
    lines.push(`    values: [${def.values.join(', ')}],`);
    if (def.scale != null) lines.push(`    scale: ${def.scale}`);
    lines.push('  },');
    return lines.join('\n');
}

async function main() {
    if (!fs.existsSync(BUNDLE)) {
        console.error('FAIL: vendor bundle not found at ' + BUNDLE);
        process.exit(1);
    }

    const { CUSTOM_DICE } = await import('file://' + DEFS.replace(/\\/g, '/'));
    const keys = Object.keys(CUSTOM_DICE);
    let src = fs.readFileSync(BUNDLE, 'utf8');
    const before = src;
    const report = [];

    // ---- Patch 1: inject the custom die types ---------------------------------
    // They are appended to the die table, which is anchored on the standard d6
    // entry. Anchoring on real library content rather than a line number means a
    // reformatted release still patches cleanly, or fails loudly if it cannot.
    const anchor = '  d6: {\n    name: "Six-Sided Dice (Numbers)",';
    if (!src.includes(anchor)) {
        console.error('FAIL: could not find the die table anchor in the bundle.');
        console.error('      The library layout changed - update the anchor in this script.');
        process.exit(1);
    }

    for (const key of keys) {
        const already = new RegExp('\\n  ' + key + ': \\{').test(src);
        if (already) {
            // Replace the existing block so edits to custom-dice.js take effect.
            const start = src.indexOf('\n  ' + key + ': {') + 1;
            const end = src.indexOf('\n  },', start) + '\n  },'.length;
            src = src.slice(0, start) + renderDie(key, CUSTOM_DICE[key]) + src.slice(end);
            report.push(`updated  ${key}`);
        } else {
            const at = src.indexOf(anchor);
            const blockEnd = src.indexOf('\n  },', at) + '\n  },'.length;
            src = src.slice(0, blockEnd) + '\n' + renderDie(key, CUSTOM_DICE[key]) + src.slice(blockEnd);
            report.push(`injected ${key}`);
        }
    }

    // ---- Patch 2: strip a debug log left in the physics inner loop -------------
    // This sat inside collision detection and fired thousands of times per roll.
    const debugLog = 'console.log(`clamped: depth=${P} to minDist=${s}`), ';
    if (src.includes(debugLog)) {
        src = src.split(debugLog).join('');
        report.push('removed  debug console.log in collision detection');
    }

    // ---- Verify ---------------------------------------------------------------
    const missing = keys.filter(k => !new RegExp('\\n  ' + k + ': \\{').test(src));
    if (missing.length) {
        console.error('FAIL: these die types are still missing after patching: ' + missing.join(', '));
        process.exit(1);
    }

    if (checkOnly) {
        const clean = src === before;
        console.log(clean
            ? `OK: bundle already carries all ${keys.length} custom die type(s): ${keys.join(', ')}`
            : 'STALE: bundle needs patching - run `node tools/patch-dicebox.mjs`');
        process.exit(clean ? 0 : 1);
    }

    if (src === before) {
        console.log(`OK: nothing to do, bundle already carries ${keys.join(', ')}`);
        return;
    }

    fs.writeFileSync(BUNDLE, src);
    report.forEach(r => console.log('  ' + r));
    console.log(`OK: patched ${path.relative(root, BUNDLE)} with ${keys.length} custom die type(s).`);
}

main().catch(e => { console.error(e); process.exit(1); });
