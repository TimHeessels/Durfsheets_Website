// Dice appearance for DurfSheets.
//
// There are TWO independent ways to make a roll look distinct. They solve
// different problems, so pick deliberately:
//
// 1. CUSTOM DIE TYPES (custom faces)  <-- what light dice use
//    Registered in the dice systems table inside
//    js/vendor/dice-box-threejs.es.js, alongside the built-in d4..d100. Each
//    entry sets the face labels, so this is the only way to change what is
//    PRINTED on a die. DurfSheets' own types are declared in core/custom-dice.js,
//    e.g. light dice:
//
//        lightdice: {
//            name: "Light dice (1 = hit)",
//            type: "d6",
//            labels: ["X", " ", " ", " ", " ", " "],
//            values: [1, 6],
//            scale: 0.9
//        }
//
//    A die type is used by putting it straight in the notation - "3lightdice"
//    rolls three of them. Definitions live in core/custom-dice.js and are
//    injected into the vendored bundle by tools/patch-dicebox.mjs, so they
//    survive a library update - see that file for the workflow.
//
// 2. COLOUR THEMES (this file)
//    A dice-box "colorset": body/pip/outline colours plus texture and material.
//    Applied per roll via the optional `theme` argument on RollDice, AddDice
//    and RollMiniDice. This restyles dice but CANNOT change their faces - use a
//    custom die type for that.
//
// Both can be combined: roll a custom die type and pass a colour theme too.

export const DICE_THEMES = {
    // The standard look, used when a roll does not name a theme.
    // Matches dice-box's own "white" colorset so untinted rolls are unchanged.
    default: {
        name: 'default',
        foreground: '#000000',
        background: '#FFFFFF',
        outline: '#FFFFFF',
        texture: 'none',
        material: 'glass',
    },
};

/** The theme used when a roll does not ask for one. */
export const DEFAULT_DICE_THEME = 'default';

/**
 * Look up a theme by key. Unknown keys warn and fall back to the default rather
 * than throwing, so a typo restyles the dice instead of breaking the roll.
 */
export function getDiceTheme(themeKey) {
    if (themeKey && DICE_THEMES[themeKey])
        return DICE_THEMES[themeKey];
    if (themeKey)
        console.warn('Unknown dice theme "' + themeKey + '", falling back to default.');
    return DICE_THEMES[DEFAULT_DICE_THEME];
}
