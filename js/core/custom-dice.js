// Custom die types for DurfSheets.
//
// These are DurfSheets' own dice, added on top of the standard d4..d100 that
// dice-box-threejs ships with. A custom die type is the only way to change what
// is PRINTED on a die's faces - colour themes (core/dice-themes.js) restyle dice
// but cannot relabel them.
//
// ---------------------------------------------------------------------------
// HOW THIS REACHES THE DICE BOX
// ---------------------------------------------------------------------------
// dice-box-threejs keeps its die table in a module-private const and exposes no
// way to register new types at runtime, so the definitions below have to be
// injected into the vendored bundle. That is what tools/patch-dicebox.mjs does.
//
// THIS FILE IS THE SOURCE OF TRUTH. To add or change a die type, edit it here
// and re-run the patcher:
//
//     node tools/patch-dicebox.mjs
//
// To update the library itself, download the new bundle over
// js/vendor/dice-box-threejs.es.js and run the patcher again. Without that step
// the custom dice silently disappear and rolls fall back to plain numbered
// dice - which is exactly how the light dice broke before.
//
// ---------------------------------------------------------------------------
// FIELDS
// ---------------------------------------------------------------------------
//   type    - the physical die shape to reuse: d2, d4, d6, d8, d10, d12, d20, d100
//   labels  - face labels, in face order. " " (a space) leaves a face blank.
//             A d4 needs a different, nested shape - see the library's own d4.
//   values  - [min, max] the numeric values the faces map to
//   scale   - relative size, 0.9 matches the standard d6
//
// A die type is rolled by putting its key straight in the notation, e.g.
// "3lightdice" rolls three light dice.

export const CUSTOM_DICE = {
    // Light dice: a d6 that is blank except for an X, which marks light burning
    // out. Rolled by the party light check; see the LightDiceCheckAll handler.
    lightdice: {
        name: 'Light dice (1 = hit)',
        type: 'd6',
        labels: ['X', ' ', ' ', ' ', ' ', ' '],
        values: [1, 6],
        scale: 0.9,
    },
};
