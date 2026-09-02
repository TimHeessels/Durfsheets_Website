// Shared mutable application state for DurfSheets.
//
// WHY OBJECTS AND NOT `export let`:
// ES module bindings are live but READ-ONLY to importers - a module cannot
// assign to a binding it imported. Exporting plain `let` variables would
// therefore break every reassignment once app.js is split into feature
// modules. Grouping the state into exported objects keeps the values mutable
// from anywhere (`session.currentPartyID = x`) while still being explicit
// about where the state lives.
//
// Only state that is genuinely shared ACROSS feature modules belongs here.
// Variables used by a single feature stay private to that feature's module.
//
// Every initial value below matches what the previous single-file app.js used.

// Firebase singletons, created once in SetupApp().
export const fb = {
    app: undefined,
    db: undefined,
    auth: undefined,
    provider: undefined,
};

// The signed-in user and the party/session they are currently in.
export const session = {
    user: undefined,
    currentPartyID: undefined,
    partyName: "",
    validParty: false,
    partyOverviewOpen: false,
    activeGMIDID: "",
    previousPartyIds: [],
    activeUserList: [],
    hasBookKeeper: false,
    // Party-level Firebase listener handles, detached when leaving a party.
    hasBookKeeperRef: null,
    gmNotesChangesRef: null,
    sessionChangesRef: null,
    activeDiceRollChangesRef: null,
    // Tab-title notification bookkeeping.
    originalTitle: "Durf Sheets",
    notificationCount: 0,
    isPageFocused: true,
};

// The character currently open in the sheet.
export const character = {
    selectedCharacter: -1,
    characterButtons: {},
    firebaseCharacterBasic: [],
    firebaseCharacterBasicLastData: {},
    selecterCharTraitList: [],
};

// Inventory and item state.
export const inventory = {
    //Keyed by Firebase push-ID, so this must be an object: string keys on an array are
    //invisible to JSON/Firebase serialisation, which would write an empty node.
    itemList: {},
    InventorySystem: {},
    EquippedLightItems: [],
    inventoryDivs: {},
    currentOpenInventory: "",
    itemIDInspecting: -1,
    spellsOnItemAmount: 0,
};

// Enemies and world events shown in the GM tools.
export const gm = {
    activeEnemies: [],
    selectedEnemy: -1,
    worldEvents: [],
    selectedEvent: -1,
};

// Log and session-recap entries.
export const log = {
    logList: [],
    sessionRecapList: [],
};

// Preset data loaded from Firebase / the JSON files.
export const presets = {
    databasePresetItems: null,
    databasePresetEnemies: null,
    databasePresetSpells: null,
    databaseCharacterGenerator: null,
};

// Light-dice totals, recomputed whenever the character list updates.
export const lightDice = {
    lightDiceTotal: 0,
    uniquePlayersWithLightItems: [],
    uniquePlayersThatNeedLight: 0,
    uniquePlayersExcemptFromLightDice: 0,
};

// Running totals for the current session, plus all-time totals.
export const totals = {
    sessionTotalXP: 0,
    sessionTotalGold: 0,
    totalXP: 0,
    totalGold: 0,
};

// Cross-module UI state.
export const ui = {
    currentSelectedRadioPlayer: undefined,
    madeTraitModChanges: false,
    currentTraitModifiers: {},
    currentSkillCheckIsSpell: false,
    currentSkillCheckIsOpposed: false,
    BuffBreakTotal: 0,
};
