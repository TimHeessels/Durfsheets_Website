export const fb = {
    app: undefined,
    db: undefined,
    auth: undefined,
    provider: undefined,
};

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
    hasBookKeeperRef: null,
    gmNotesChangesRef: null,
    partyNotesChangesRef: null,
    sessionChangesRef: null,
    activeDiceRollChangesRef: null,
    originalTitle: "Durf Sheets",
    notificationCount: 0,
    isPageFocused: true,
    activePartySetupID: null,
    kicked: false,
};

export const character = {
    selectedCharacter: -1,
    characterButtons: {},
    firebaseCharacterBasic: [],
    firebaseCharacterBasicLastData: {},
    selecterCharTraitList: [],
};

export const inventory = {
    itemList: {},
    InventorySystem: {},
    EquippedLightItems: [],
    inventoryDivs: {},
    currentOpenInventory: "",
    itemIDInspecting: -1,
};

export const gm = {
    activeEnemies: [],
    selectedEnemy: -1,
    savedEnemies: null,
    sessionData: {},
    enemyXPPerHD: null,
    worldEvents: [],
    selectedEvent: -1,
};

export const log = {
    logList: [],
    sessionRecapList: [],
};

export const presets = {
    databasePresetItems: null,
    databasePresetEnemies: null,
    databasePresetSpells: null,
    databaseCharacterGenerator: null,
};

export const lightDice = {
    lightDiceTotal: 0,
    uniquePlayersWithLightItems: [],
    uniquePlayersThatNeedLight: 0,
    uniquePlayersExcemptFromLightDice: 0,
    exemptCharacterNames: [],
};

export const totals = {
    sessionTotalXP: 0,
    sessionTotalGold: 0,
    totalXP: 0,
    totalGold: 0,
};

export const ui = {
    currentSelectedRadioPlayer: undefined,
    madeTraitModChanges: false,
    currentTraitModifiers: {},
    currentSkillCheckIsSpell: false,
    currentSpellIsScroll: false,
    currentSpellName: null,
    currentSkillCheckIsOpposed: false,
    BuffBreakTotal: 0,
};
