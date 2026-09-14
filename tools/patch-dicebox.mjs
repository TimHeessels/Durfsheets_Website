
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.join(root, 'js', 'vendor', 'dice-box-threejs.es.js');
const DEFS = path.join(root, 'js', 'core', 'custom-dice.js');

const checkOnly = process.argv.includes('--check');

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

    const anchor = '  d6: {\n    name: "Six-Sided Dice (Numbers)",';
    if (!src.includes(anchor)) {
        console.error('FAIL: could not find the die table anchor in the bundle.');
        console.error('      The library layout changed - update the anchor in this script.');
        process.exit(1);
    }

    for (const key of keys) {
        const already = new RegExp('\\n  ' + key + ': \\{').test(src);
        if (already) {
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

    const debugLog = 'console.log(`clamped: depth=${P} to minDist=${s}`), ';
    if (src.includes(debugLog)) {
        src = src.split(debugLog).join('');
        report.push('removed  debug console.log in collision detection');
    }

    //Safari: canplaythrough often never fires for un-gestured audio, so the
    //promise never settles and initialize() hangs. See CLAUDE.md.
    const audioOld = 'i.oncanplaythrough = () => t(i), i.crossOrigin = "anonymous", i.src = e, i.onerror = (s) => n(s);';
    const audioNew = 'i.oncanplaythrough = i.onloadeddata = () => t(i), i.crossOrigin = "anonymous", i.preload = "auto", i.src = e, i.onerror = (s) => n(s), setTimeout(() => t(void 0), 2000);';
    if (src.includes(audioOld)) {
        src = src.split(audioOld).join(audioNew);
        report.push('patched  loadAudio for WebKit (loadeddata + 2s timeout)');
    } else if (!src.includes(audioNew)) {
        console.error('FAIL: could not find the loadAudio body to patch.');
        console.error('      The library layout changed - update audioOld in this script.');
        process.exit(1);
    }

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
