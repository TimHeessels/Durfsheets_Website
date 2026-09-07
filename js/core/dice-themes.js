
export const DICE_THEMES = {
    default: {
        name: 'default',
        foreground: '#000000',
        background: '#FFFFFF',
        outline: '#FFFFFF',
        texture: 'none',
        material: 'glass',
    },
};

export const DEFAULT_DICE_THEME = 'default';

export function getDiceTheme(themeKey) {
    if (themeKey && DICE_THEMES[themeKey])
        return DICE_THEMES[themeKey];
    if (themeKey)
        console.warn('Unknown dice theme "' + themeKey + '", falling back to default.');
    return DICE_THEMES[DEFAULT_DICE_THEME];
}
