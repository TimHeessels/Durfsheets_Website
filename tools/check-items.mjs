// Checks that the item data files agree with each other.
//
// A belongings entry naming an item that doesn't exist does NOT fail loudly: the character
// still gets an item, just with default stats and a console warning nobody reads
// (see GetPresetItemByKey in js/app.js). This catches those before a player does.
//
// Usage: node tools/check-items.mjs
import { readFileSync } from 'fs';

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));

const items = read('JsonFiles/PresetItems.json');
const generator = read('JsonFiles/CharacterGenerator.json');
const strings = read('localisation/en.json').preset_items;

// "gold" is not an item - starting gold goes straight into the character's stored gold
// (see AddBelongingsSetTo in js/app.js).
const NON_ITEMS = new Set(['gold']);

// Entries carrying petStats become pet characters, not inventory items, so they are named
// in localisation but deliberately absent from PresetItems.json.
const pets = new Set();
for (const [table, sets] of Object.entries(read('JsonFiles/CharacterGenerator.json'))) {
    if (!table.endsWith('Belongings')) continue;
    for (const set of sets)
        for (const [key, opts] of Object.entries(set))
            if (opts && opts.petStats) pets.add(key);
}

// Categories the picker builds a filter button for (js/app.js, UpdatePresetItemList).
const CATEGORIES = new Set(['tool', 'weapon', 'armor', 'consumable', 'magic', 'oddity']);

const problems = [];

// 1. Every key a belongings table names must be a real item.
const referenced = new Set();
for (const [table, sets] of Object.entries(generator)) {
    if (!table.endsWith('Belongings')) continue;
    for (const set of sets) {
        for (const [key, opts] of Object.entries(set)) {
            if (NON_ITEMS.has(key)) continue;
            if (opts && opts.petStats) {
                // A pet still needs a name to show in the generator preview and to name the
                // character it becomes.
                if (!(`${key}_name` in strings)) problems.push(`${table}: pet "${key}" has no preset_items.${key}_name`);
                continue;
            }
            referenced.add(key);
            if (!(key in items)) problems.push(`${table}: "${key}" is not in PresetItems.json`);
        }
    }
}

// 1b. The set items each archetype starts with on top of its d6 roll.
const startingGear = generator.ArchetypeStartingGear ?? {};
for (const [archetype, gear] of Object.entries(startingGear)) {
    const entries = [...(gear.fixed ?? []), ...(gear.choice ? gear.choice.options : [])];
    for (const entry of entries) {
        const key = typeof entry === 'string' ? entry : entry.key;
        referenced.add(key);
        if (!(key in items)) problems.push(`${archetype} starting gear: "${key}" is not in PresetItems.json`);
    }
}

// 2. Every item needs a name and a description - the picker shows the raw key otherwise.
for (const key of Object.keys(items)) {
    if (!(`${key}_name` in strings)) problems.push(`${key}: no preset_items.${key}_name`);
    if (!(`${key}_info` in strings)) problems.push(`${key}: no preset_items.${key}_info`);
    const category = items[key].category;
    if (!category) problems.push(`${key}: no category`);
    else if (!CATEGORIES.has(category)) problems.push(`${key}: category "${category}" has no filter button`);
}

// 3. Localised item strings with no item behind them are dead weight.
const KEEP = new Set(['converted_supply', 'plate_armor_inherited', 'clearly_stolen', 'gold']);
for (const stringKey of Object.keys(strings)) {
    const base = stringKey.replace(/_(name|info)$/, '');
    if (base === stringKey) continue;
    if (base in items || KEEP.has(base) || pets.has(base)) continue;
    problems.push(`orphaned string: preset_items.${stringKey} has no item`);
}

if (problems.length) {
    for (const p of problems) console.error(`  ${p}`);
    console.error(`\n${problems.length} problem(s).`);
    process.exit(1);
}

const pickerOnly = Object.keys(items).filter((k) => !referenced.has(k)).length;
console.log(`OK - ${Object.keys(items).length} items, all references resolve.`);
console.log(`     ${referenced.size} reachable as starting gear, ${pickerOnly} buyable only.`);
