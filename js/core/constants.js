
//Stat dicts
export const intItemStatLimits = {
    "BoxSize": { min: 1, max: 99 },
    "ArmorValue": { min: 0, max: 99 },
    "DamageReduction": { min: 0, max: 99 },
    "DepletableLightDice": { min: 0, max: 99 },
    "PermanentLightDice": { min: 0, max: 99 },
    "ArcaneBlocks": { min: 0, max: 99 },
    "ArcaneStrikes": { min: 0, max: 99 },
};
export const damageDieOptions = [4, 6, 8, 10, 12, 20];
export const boolItemStatsDict = [
    "IsMagical",
    "IsBroken"
];
export const enemyStatblocks = [
    "Wounds",
    "HD",
    "Armor",
    "MaxArmor",
    "DamageReduction",
    "Skill",
    "Morale",
];
export const enemyConditions = [
    { key: "poisoned", svg: "poison-bottle.svg", emoji: "🤢" },
    { key: "on_fire", svg: "fire-silhouette.svg", emoji: "🔥" },
    { key: "drowning", svg: "drowning.svg", emoji: "🫧" },
    { key: "blinded", svg: "blindfold.svg", emoji: "🙈" },
    { key: "paralyzed", svg: "frozen-body.svg", emoji: "⚡" },
    { key: "prone", svg: "half-body-crawling.svg", emoji: "🛌" },
    { key: "confused", svg: "uncertainty.svg", emoji: "💫" },
    { key: "asleep", svg: "night-sleep.svg", emoji: "💤" },
    { key: "invisible", svg: "invisible.svg", emoji: "👻" },
    { key: "restrained", svg: "manacles.svg", emoji: "⛓️" },
    { key: "slowed", svg: "snail.svg", emoji: "🐌" },
    { key: "infected", svg: "virus.svg", emoji: "🦠" },
];

//Default values
export const defaultValues = { //Can use dice connotation, but check if code supports it
    "write_down_spells": 200,
    "write_scroll": 100,
    "critNumber": 20,
    "xpToNextLevel": 1000,
    "healingNightRest": 1,
    "stressReleaseNightRest": "1d6",
    "healingNightRestVigil": 1,
    "stressReleaseNightRestVigil": "1d3",
    "armorRestoredPerSupply": 3,
    "bookKeeperCost": 50,
    "enemyXPPerHD": 25
}

export const spellModeCapacity = {
    "scroll": 1,
    "spellbook": 3
};

//Traitmodifiers
export const traitModifiers = [
    "write_down_spells_mod",
    "write_scroll_mod",
    "crit_number_mod",
    "inventory_number_mod",
    "magic_number_mod",
    "death_die_mod",
    "xp_mod",
    "release_stress_crit_mod",
    "healing_night_rest_mod",
    "stress_night_rest_mod",
    "healing_short_rest_mod",
    "stress_short_rest_mod",
    "tax_deduction_mod"
];

//Possible character stats
export const characterStats = ['STR', 'DEX', 'WIL'];
export const maxHitDice = 9;
export const doubleStatLevels = [3, 6, 9];
export const maxStatValue = 8;

// Sizes of the randomised lookup tables held in the localisation files.
export const researchEventsAmount = 6;
export const carousingEventsAmount = 20;
export const accountingEventsAmount = 6;
export const blunderTableAmount = 36;
export const spellbookQuirksAmount = 20;
export const giantSpellbookQuirk = 10;
export const hirelingPossibleBackgrounds = 20;
export const hirelingPossibleQuirks = 20;
export const character_possible_names = 100;
