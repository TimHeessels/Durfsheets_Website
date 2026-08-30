// Dice themes for DurfSheets.
//
// Every roll can be given a theme so different game elements get visually
// distinct dice. A theme is a dice-box "colorset": the face/background/outline
// colours plus an optional texture and material. The dice MESHES are the same
// standard shapes (d4-d100) for every theme - this build of dice-box-threejs
// has the meshes baked in and does not load the JSON mesh files under
// assets/dice-box/themes/, so faces cannot be replaced, only styled.
//
// TO ADD A NEW THEME: add an entry here and pass its key as the `theme`
// argument to RollDice / AddDice. Nothing else needs to change.
//
//   foreground - the pip/number colour
//   background - the die body colour
//   outline    - edge colour ("" for none)
//   texture    - one of: none, cloudy, fire, marble, water, ice, paper,
//                speckles, glitter, stars, stainedglass, wood, metal, skulls,
//                leopard, tiger, cheetah, dragon, lizard, astral, bird, stone
//   material   - glass, metal, wood, plastic

export const DICE_THEMES = {
    // The standard look, used when no theme is given.
    default: {
        name: 'default',
        foreground: '#000000',
        background: '#FFFFFF',
        outline: '#FFFFFF',
        texture: 'none',
        material: 'glass',
    },

    // Light dice: warm glow, for checking whether the party still has light.
    lightdice: {
        name: 'lightdice',
        foreground: '#4A2E00',
        background: '#FFC53D',
        outline: '#8A5A00',
        texture: 'glitter',
        material: 'glass',
    },
};

/** The theme used when a roll does not ask for one. */
export const DEFAULT_DICE_THEME = 'default';

/**
 * Look up a theme by key. Unknown keys fall back to the default rather than
 * throwing, so a typo styles the dice wrongly instead of breaking the roll.
 */
export function getDiceTheme(themeKey) {
    if (themeKey && DICE_THEMES[themeKey])
        return DICE_THEMES[themeKey];
    if (themeKey)
        console.warn('Unknown dice theme "' + themeKey + '", falling back to default.');
    return DICE_THEMES[DEFAULT_DICE_THEME];
}
