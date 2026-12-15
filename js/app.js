import {
    initFirebase,
    child, set, update, remove, get, ref, push, onValue,
    onChildAdded, onChildChanged, off, increment, serverTimestamp, onDisconnect, runTransaction,
    sendPasswordResetEmail, updateProfile, signInWithPopup, signInAnonymously,
    GoogleAuthProvider, signOut, deleteUser, fetchSignInMethodsForEmail,
    signInWithEmailAndPassword, createUserWithEmailAndPassword,
    linkWithPopup, linkWithCredential, EmailAuthProvider
} from './core/firebase.js';

import {
    distributeAmount, GetUniqueID, SafeParseInt, SafeParseBool, LimitStringLength,
    downloadJSON, ConfirmWindowPopup, NegativeAlert, LogUpdateToast, CheckIfDiceInput,
    FormatDictionaryToReadable, FormatListToReadable, formatTimestamp,
    generateDistinctColors, isValidInt, isValidDice,
    convertToPredetermined, sleep, ItemSpellsEnabled, GetDamageRange
} from './lib/helpers.js';
import { updateSearchList, CreateElement, CreateIcon, CreateIconText } from './lib/dom-helpers.js';
import { SetMultilineText, AppendMultilineText, SetTranslatedText, AppendRichText } from './lib/rich-text.js';
import { CreateStepper, CreateToggle, CreateSegmented } from './lib/value-controls.js';
import { PanelPopup, PanelConfirm, PanelAlert, PanelForm, AddPopupRow, AddPopupText } from './lib/panel-popup.js';
import d20 from './lib/d20.js';
import { applicationVersion, IMGUR_CLIENT_ID, owlbearExtensionURL } from './core/config.js';
import {
    intItemStatLimits, damageDieOptions, boolItemStatsDict, enemyStatblocks, enemyConditions,
    defaultValues, spellModeCapacity, traitModifiers, characterStats, researchEventsAmount,
    carousingEventsAmount, accountingEventsAmount, blunderTableAmount,
    hirelingPossibleBackgrounds, hirelingPossibleQuirks, character_possible_names, maxHitDice, doubleStatLevels, maxStatValue
} from './core/constants.js';
import { fb, session, character, inventory, gm, log, presets, lightDice, totals, ui } from './core/state.js';
import { initLocalisation, onLocalisationReady } from './core/i18n.js';
import { RollDice, RollMiniDice, AddDice, RemoveDiceFromBox } from './features/dice.js';
import { BuildLog, BuildSessionRecap, BuildRumoursWindow, BuildQuestsWindow,
         AddToLog, AddRecap, InformationAlert } from './features/log.js';
import { UploadImageToImgur, DeleteCurrentCharacterImage, DeleteAllCharacterImages, DeletePartyFolder, GetCharacterImageURL } from './features/images.js';
import {
    InitCharacterGeneratorUI, SetNewCharacterType, GenerateCharacter,
    GetGeneratedCharacterInfo, GetGeneratedCharacterBasicInfo,
    GenerateRandomSpellbook, AddSpellbookQuirk, GetTraitTriggerKey, GetRandomSpell,
    GetDefaultItemClass, GetPresetItemByKey,
    dropdownsCharTypes, dropdownsHirlingProfessions, dropdownsPlayerArchetypes
} from './features/character-generator.js';
import { LoadPresetData } from './core/presets-loader.js';
import { InitPartyDrag, IsPartyDragActive, GetPlanNames, GetDetachedNames, SnapshotCardRects, AnimateCardsFrom } from './features/party-drag.js';

//VARIABLES
const itemTipInstances = [];
const itemStatControls = {};
const damageControls = {};
const harmControls = {};
const encounterControls = {};
const manualWeaponID = "manual";
const hitMultipliers = { normal: 1, critical: 2, overkill: 3 };
var encounterWeapons = [];
var encounterWeaponSelected = null;
var encounterHitType = "normal";
const gmControls = {};
var gmRewardRows = [];
const toolkitControls = {};
const userTipInstances = [];

//Inventory variables
const inventoryList = document.getElementById("Inventories");
inventory.InventorySystem['backpack'] = {};
inventory.InventorySystem['backpack'].InventorySlots = 0;
inventory.InventorySystem['backpack'].InventorySlotsInUse = 0;
inventory.InventorySystem['backpack'].InventorySlotsInUseByDuplicated = 0;
inventory.InventorySystem['backpack'].InventoryCarryingCapacity = 0;
inventory.InventorySystem['backpack'].OpenInventorySlots = 0;

var bubblerOptions;

//Firebase setup
function SetupApp() {

    // Initialize Firebase
    initFirebase();
    setTimeout(RevealApp, 4000);

    //Setup authentication
    fb.auth.onAuthStateChanged((changedUser) => {
        session.user = changedUser;
        if (session.user)
            if (session.user.displayName == null || session.user.displayName == "")
                ChangeUsernamePopup();
        UserUpdated();
    });

    bubblerOptions =
        [
            {
                icon: '<i class="fa-solid fa-hand-fist"></i>',
                label: i18next.t('str_check_title'),
                callback: function () {
                    StartSkillCheck("STR");
                }
            }, {
                icon: '<i class="fa-solid fa-running"></i>',
                label: i18next.t('dex_check_title'),
                callback: function () {
                    StartSkillCheck("DEX");
                }
            }, {
                icon: '<i class="fa-solid fa-hat-wizard"></i>',
                label: i18next.t('wil_check_title'),
                callback: function () {
                    StartSkillCheck("WIL");
                }
            }, {
                icon: '<i class="fa-solid fa-dice"></i>',
                label: 'Custom roll',
                callback: function () {
                    CustomSkillCheck();
                }
            }
        ];

    //Set credits and changelog
    const creditsVersion = document.getElementById("CreditsDurfVersion");
    const changelogLink = document.createElement("a");
    changelogLink.href = "#";
    changelogLink.id = "changeLogView";
    changelogLink.textContent = "(" + i18next.t('see_changelog_link') + ")";
    creditsVersion.replaceChildren(i18next.t('durf_sheets_version', { applicationVersion: applicationVersion }), changelogLink);
    document.getElementById("SettingsVersionText").textContent = i18next.t('durf_sheets_version', { applicationVersion: applicationVersion });
    BuildChangelogVersionList();
    ShowChangelogView(applicationVersion);
    document.getElementById('changeLogView').addEventListener('click', (e) => {
        e.preventDefault();
        OpenChangelog();
    });
    document.getElementById('OpenChangelogButton').addEventListener('click', () => {
        settingsModal.style.display = "none";
        OpenChangelog();
    });
    document.getElementById('CloseChangelogButton').addEventListener('click', CloseChangelog);

    //Setup stat boxes
    function SetupItemStatTooltip(row, statName) {
        tippy(row, {
            maxWidth: 300,
            onShow(instance) {
                var content = GetItemStatInfo(statName);
                if (content == null)
                    return false;
                instance.setContent(content);
            }
        });
    }
    for (const [key, limits] of Object.entries(intItemStatLimits)) {
        const container = document.getElementById("inspectItem" + key);
        if (!container)
            continue;
        itemStatControls[key] = CreateStepper(container, {
            min: limits.min,
            max: limits.max,
            onChange: (newValue) => SetInspectedItemStat(key, newValue)
        });
        SetupItemStatTooltip(container.parentElement, key);
    }
    for (const key of boolItemStatsDict) {
        const container = document.getElementById("inspectItem" + key);
        if (!container)
            continue;
        itemStatControls[key] = CreateToggle(container, {
            yesLabel: i18next.t('short_words.yes'),
            noLabel: i18next.t('short_words.no'),
            onChange: (newValue) => SetInspectedItemStat(key, newValue)
        });
        SetupItemStatTooltip(container.parentElement, key);
    }
    const damageChanged = () => UpdateItemDamageFromControls();
    damageControls.dice = CreateStepper(document.getElementById("inspectItemDamageDice"), { min: 0, max: 99, onChange: damageChanged });
    damageControls.die = CreateStepper(document.getElementById("inspectItemDamageDie"), {
        options: damageDieOptions,
        format: (die) => 'd' + die,
        isActive: () => damageControls.dice != null && damageControls.dice.getValue() > 0,
        onChange: damageChanged
    });
    damageControls.bonus = CreateStepper(document.getElementById("inspectItemDamageBonus"), {
        min: -99,
        max: 99,
        format: (bonus) => bonus > 0 ? '+' + bonus : String(bonus),
        isActive: (bonus) => bonus != 0,
        onChange: damageChanged
    });
    for (const id of ["inspectItemDamageDice", "inspectItemDamageDie", "inspectItemDamageBonus"])
        SetupItemStatTooltip(document.getElementById(id).parentElement, 'WeaponValue');

    //Harm page controls
    harmControls.incoming = CreateStepper(document.getElementById("toolkitDamageAmount"), { min: 1, max: 99, value: 1, isActive: () => true, onChange: toolkitDamageAmountChanged });
    harmControls.ignoreArmor = CreateToggle(document.getElementById("ignoreArmorToggle"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no'), onChange: toolkitDamageAmountChanged });
    harmControls.ignoreShields = CreateToggle(document.getElementById("ignoreShieldsToggle"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no'), onChange: toolkitDamageAmountChanged });
    harmControls.drain = {};
    for (const stat of ["STR", "DEX", "WIL", "HD"])
        harmControls.drain[stat] = CreateStepper(document.getElementById("drain" + stat + "Stepper"), { min: 0, max: 0, onChange: UpdateHarmLimits });
    harmControls.stress = CreateStepper(document.getElementById("stressStepper"), { min: 0, max: 0, onChange: UpdateHarmLimits });
    harmControls.hardStress = CreateStepper(document.getElementById("hardStressStepper"), { min: 0, max: 0, onChange: UpdateHarmLimits });
    UpdateHarmLimits();

    //Encounter controls
    encounterControls.dualWield = CreateToggle(document.getElementById("EncounterDualWield"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no'), onChange: RenderEncounterDamage });
    encounterControls.ignoreArmor = CreateToggle(document.getElementById("EncounterIgnoreArmor"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no') });

    //Downtime controls
    toolkitControls.relax = CreateToggle(document.getElementById("relaxToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (isRelaxed) => UpdateCharacterElement("IsRelaxed", isRelaxed)
    });
    toolkitControls.nightRestAwake = CreateToggle(document.getElementById("nightRestAwakeToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (value) => NightRestToggled("awake", value)
    });
    toolkitControls.nightRestWound = CreateToggle(document.getElementById("nightRestWoundToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (value) => NightRestToggled("wound", value)
    });
    toolkitControls.nightRestStress = CreateToggle(document.getElementById("nightRestStressToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (value) => NightRestToggled("stress", value)
    });
    toolkitControls.bookKeeper = CreateToggle(document.getElementById("bookKeeperToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: BookKeeperToggled
    });
    toolkitControls.researchLevel = CreateStepper(document.getElementById("toolkitSpellResearchLevel"), { min: 1, max: 5, value: 1, isActive: () => true, onChange: toolkitSpellResearchLevelChanged });

    //XP controls
    toolkitControls.xpMode = CreateSegmented(document.getElementById("xpModeToggle"), {
        options: [{ value: 'gain', label: i18next.t('mode_gain') }, { value: 'lose', label: i18next.t('mode_lose') }],
        onChange: toolkitXPAmountChanged
    });
    toolkitControls.xpAmount = CreateStepper(document.getElementById("toolkitXPAmount"), { min: 0, max: 9999999, bigSteps: [10, 100], wide: true, onChange: toolkitXPAmountChanged });

    //Gold controls
    toolkitControls.goldMode = CreateSegmented(document.getElementById("goldModeToggle"), {
        options: [{ value: 'gain', label: i18next.t('mode_gain') }, { value: 'spend', label: i18next.t('mode_spend') }],
        onChange: toolkitGoldAmountChanged
    });
    toolkitControls.goldAmount = CreateStepper(document.getElementById("toolkitGoldAmount"), { min: 0, max: 9999999, bigSteps: [10, 100], wide: true, onChange: toolkitGoldAmountChanged });
    toolkitControls.goldAsXP = CreateToggle(document.getElementById("goldGainAlsoGainXPToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: toolkitGoldAmountChanged
    });

    //Camp controls
    toolkitControls.useSupply = CreateToggle(document.getElementById("useSupplyForRepairToggle"), {
        value: true,
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: UpdateRepairArmorSupplyLock
    });
    toolkitControls.repairAmount = CreateStepper(document.getElementById("toolkitRepairArmorAmount"), { min: 1, max: 99, value: SafeParseInt(defaultValues['armorRestoredPerSupply']), isActive: () => true, onChange: UpdateRepairArmorInfo });
    UpdateRepairArmorSupplyLock();

    //GM session controls
    gmControls.manualRewards = CreateToggle(document.getElementById("manualRewardToggle"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: ManualRewardsToggled
    });
    gmControls.xpReward = CreateStepper(document.getElementById("gmToolXPRewardAmount"), { min: 0, max: 9999999, bigSteps: [100], wide: true, onChange: UpdateSessionSplit });
    gmControls.goldReward = CreateStepper(document.getElementById("gmToolGoldRewardAmount"), { min: 0, max: 9999999, bigSteps: [100], wide: true, onChange: UpdateSessionSplit });
    gmControls.bonusXP = CreateStepper(document.getElementById("sessionBonusXP"), { min: 0, max: 9999999, bigSteps: [100], wide: true, onChange: BonusXPChanged });
    gmControls.enemyXPPerHD = CreateStepper(document.getElementById("enemyXPPerHD"), {
        min: 0,
        max: 9999,
        value: GetEnemyXPPerHD(),
        wide: true,
        isActive: (value) => value != defaultValues['enemyXPPerHD'],
        onChange: EnemyXPPerHDChanged
    });
    document.getElementById('sessionRecap').placeholder = i18next.t('session_recap_placeholder');

    document.getElementById('searchItemInput').placeholder = i18next.t('search_items_placeholder');

    //GM encounter controls
    gmControls.enemyStats = {};
    for (const key of enemyStatblocks) {
        const container = document.getElementById("inspectEnemyStat" + key);
        gmControls.enemyStats[key] = CreateStepper(container, {
            min: 0,
            max: 999,
            isActive: key == "Wounds" ? null : () => false,
            onChange: (value) => EnemyStatChanged(key, value)
        });
        tippy(container.parentElement, { content: i18next.t('enemy_stat_boxes.' + key + "_description") });
    }
    gmControls.enemyDead = CreateToggle(document.getElementById("inspectEnemyStatIsKilled"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no'), onChange: ToggledEnemyDead });
    gmControls.enemyVisible = CreateToggle(document.getElementById("inspectEnemyStatVisible"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no'), onChange: ToggledEnemyVisible });

    //GM downtime controls
    gmControls.doubleHirelingRoll = CreateToggle(document.getElementById("doubleHirelingRoll"), { yesLabel: i18next.t('short_words.yes'), noLabel: i18next.t('short_words.no') });

    //GM world event controls
    gmControls.eventType = CreateSegmented(document.getElementById("eventType"), {
        options: [{ value: "Rumour", label: i18next.t('rumours_title') }, { value: "Quest", label: i18next.t('quest_title') }],
        onChange: (eventType) => EventTextChanged("EventType", eventType)
    });
    gmControls.eventVisible = CreateToggle(document.getElementById("eventIsVisible"), {
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (isVisible) => EventTextChanged("VisibleToPlayer", isVisible)
    });
    gmControls.enemySource = CreateSegmented(document.getElementById("EnemySourceFilter"), {
        options: [
            { value: "all", label: i18next.t('enemy_source_all') },
            { value: "bestiary", label: i18next.t('enemy_source_bestiary') },
            { value: "saved", label: i18next.t('enemy_source_saved') }
        ],
        onChange: UpdateEnemySearchList
    });
    document.getElementById('searchEnemyInput').placeholder = i18next.t('search_enemies_placeholder');

    //Set static tooltips
    tippy('#CharacterNameButton', { content: i18next.t('tooltips.editCharacterName') });
    tippy('#SkillTitleBox', { content: i18next.t('tooltips.skillTitle') });
    tippy('#STRTitleBox', { content: i18next.t('tooltips.strTitle') });
    tippy('#DEXTitleBox', { content: i18next.t('tooltips.dexTitle') });
    tippy('#WILTitleBox', { content: i18next.t('tooltips.wilTitle') });
    tippy('#HDTitleBox', { content: i18next.t('tooltips.hitDiceTitle') });
    tippy('#ArmorTitleBox', { content: i18next.t('tooltips.armorTitle') });
    tippy('#WoundsTitleBox', { content: i18next.t('tooltips.woundsTitle') });
    tippy('#UserNameButton', { content: i18next.t('tooltips.editUserName') });
    tippy('#SKILLString', { content: i18next.t('tooltips.editSkill') });
    tippy('#STRString', { content: i18next.t('tooltips.editStrength') });
    tippy('#DEXString', { content: i18next.t('tooltips.editDexterity') });
    tippy('#WILString', { content: i18next.t('tooltips.editWillpower') });
    tippy('#WoundsString', { content: i18next.t('tooltips.editWounds') });
    tippy('#CurrentHDString', { content: i18next.t('tooltips.editHitDice') });
    tippy('#CurrentArmorString', { content: i18next.t('tooltips.maxArmorInfo') });
    tippy('#LightDieBox', { content: i18next.t('tooltips.lightDiceInfo') });
    SetupNameListTooltip('#currentLightAmount', () => [
        { titleKey: 'tooltips.lightDiceBearerList', rows: GetLightDiceBearerRows() },
        { titleKey: 'tooltips.lightDiceExemptList', rows: lightDice.exemptCharacterNames.map(name => ({ name: name })) }
    ]);
    SetupNameListTooltip('#LightLevelInfo', () => [{ rows: GetLightLevelRows() }]);
    tippy('#XPBox', { content: i18next.t('tooltips.editXP') });
    tippy('#traitsTitle', { content: i18next.t('tooltips.traitsInfo') });
    tippy('#spellsTitle', { content: i18next.t('tooltips.spellsInfo') });
    tippy('#ChangeUsername', { content: i18next.t('tooltips.changeUsername') });
    tippy('#ArcaneBlockBox', { content: i18next.t('tooltips.arcaneBlocks') });
    tippy('#ArcaneStrikesBox', { content: i18next.t('tooltips.arcaneStrikes') });
    tippy('#SessionTreasureCollectedTitle', { content: i18next.t('tooltips.sessionTreasure') });
    tippy('#SessionEnemiesDefeatedTitle', { content: i18next.t('tooltips.sessionEnemies') });
    tippy('#EnemyXPPerHDRow', { content: i18next.t('tooltips.enemyXPPerHD', { defaultXP: defaultValues['enemyXPPerHD'] }) });
    tippy('#BonusXPRow', { content: i18next.t('tooltips.sessionBonusXP') });
    tippy('#SessionTotalTitle', { content: i18next.t('tooltips.sessionTotal') });
    tippy('#DowntimeFullRestTitle', { content: i18next.t('tooltips.downtimeFullRest') });
    tippy('#DowntimeSuppliesTitle', { content: i18next.t('tooltips.downtimeSupplies') });
    tippy('#DowntimeHirelingsTitle', { content: i18next.t('tooltips.downtimeHirelings') });
    tippy('#HirelingAdvertisedRow', { content: i18next.t('tooltips.downtimeAdvertised') });
    tippy('#WorldEventsTitle', { content: i18next.t('tooltips.worldEvents') });
    tippy('#StoredGoldBox', { content: i18next.t('tooltips.storedGold') });
    tippy('#toolkitTabButtonHD', { content: i18next.t('tooltips.toolkitTabButtonHD') });
    tippy('#toolkitTabButtonRestore', { content: i18next.t('tooltips.toolkitTabButtonRestore') });
    tippy('#toolkitTabButtonDownTime', { content: i18next.t('tooltips.toolkitTabButtonDownTime') });
    tippy('#toolkitTabButtonXP', { content: i18next.t('tooltips.toolkitTabButtonXP') });
    tippy('#toolkitTabButtonGold', { content: i18next.t('tooltips.toolkitTabButtonGold') });
    tippy('#toolkitTabButtonItems', { content: i18next.t('tooltips.toolkitTabButtonItems') });
    tippy('#toolkitTabButtonCharacterSettings', { content: i18next.t('tooltips.toolkitTabButtonCharacterSettings') });
    tippy('#toolkitTabButtonNotes', { content: i18next.t('tooltips.toolkitTabButtonNotes') });

    //Setup bubbler
    var context = new Bubbler(bubblerOptions);

    LoadPresetData();

    InitCharacterGeneratorUI();

    ResetDiceRollInfo(true);
}

function SetupActiveParty() {

    //Only set up a party once
    if (session.activePartySetupID == session.currentPartyID)
        return;
    session.activePartySetupID = session.currentPartyID;

    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/PartyName'), (snapshot) => {
        if (snapshot != null)
            session.partyName = snapshot.val();
        document.getElementById('PartyNameString').textContent = session.partyName;
        document.getElementById('partyNameTitle').textContent = session.partyName;

        const REF = ref(fb.db, "Users/" + session.user.uid + "/PreviousParties/" + session.currentPartyID);
        set(REF, session.partyName);
    });

    document.getElementById('PartyIDString').textContent = session.currentPartyID;

    //Check entire party list
    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic'), (snapshot) => {

        if (snapshot != null) {
            if (character.firebaseCharacterBasic != null)
                character.firebaseCharacterBasicLastData = character.firebaseCharacterBasic;
            character.firebaseCharacterBasic = snapshot.val();
            session.validParty = true;

            //Selected character was removed elsewhere. WatchCharacterExists owns the
            //notification, so this only closes the race when it lands first.
            if (character.selectedCharacter != -1 && character.firebaseCharacterBasic?.[character.selectedCharacter] == null) {
                OffAllCharacterListeners();
                lastKnownVariables['Stats'] = null;
                SelectCharacter(-1);
            }

            UpdateCharacterList(snapshot);
            SetActiveClasses();
            RevealApp();
        }
        else {
            character.firebaseCharacterBasic = [];
            character.firebaseCharacterBasicLastData = {};
            NoPartyFound();
        }
    });

    //Log
    session.notificationCount = 0;
    session.isPageFocused = true;
    window.addEventListener("focus", () => {
        session.isPageFocused = true;
        resetTitle();
    });
    window.addEventListener("blur", () => {
        session.isPageFocused = false;
    });
    const logRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Log');
    log.logList = [];
    session.originalTitle = "Durf Sheets";
    get(logRef).then((snapshot) => {

        //Build initial log
        const existingKeys = new Set();
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                existingKeys.add(childSnapshot.key);
                log.logList.push(childSnapshot.val());
            });
        }
        log.logList = log.logList.reverse();
        BuildLog();

        // Now listen for new children being added to the log and show toast
        onChildAdded(logRef, (snapshot) => {
            if (!existingKeys.has(snapshot.key)) {
                var element = snapshot.val();
                log.logList.unshift(element);
                LogUpdateToast(element['Change']); //Show log updates  
                BuildLog();
                if (!session.isPageFocused) {
                    session.originalTitle = element['Change'];
                    document.title = element['Change'];
                    session.notificationCount++;
                    updateTitle();
                }
            }
        });
    });

    //Session recap    
    const sessionRecapRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/SessionRecaps');
    log.sessionRecapList = [];
    get(sessionRecapRef).then((snapshot) => {

        //Build initial log
        const existingKeys = new Set();
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                existingKeys.add(childSnapshot.key);
                log.sessionRecapList.push(childSnapshot.val());
            });
        }
        log.sessionRecapList = log.sessionRecapList.reverse();
        BuildSessionRecap();

        // Now listen for new children being added to the log and show toast
        onChildAdded(sessionRecapRef, (snapshot) => {
            if (!existingKeys.has(snapshot.key)) {
                var element = snapshot.val();
                log.sessionRecapList.unshift(element);
                BuildSessionRecap();
            }
        });
    });

    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/WorldEvents'), (snapshot) => {
        gm.worldEvents = snapshot.val();
        UpdateGMActiveEventList();
        BuildRumoursWindow();
        BuildQuestsWindow();
    });

    onValue(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/GMID"), (snapshot) => {
        if (!snapshot.exists())
            return;
        session.activeGMIDID = snapshot.val();
        UpdateActiveUserList();
        RenderEncounterPanel();
    });

    //Update active users
    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers'), (snapshot) => {
        session.activeUserList = snapshot.exists() ? snapshot.val() : {};
        UpdateActiveUserList();

        //Removed while still in the party, so re-register rather than leave a partial node
        if (session.user != null && !session.kicked && session.activeUserList[session.user.uid] == null)
            RegisterActiveUser();
    });

    //Kicked by the GM
    if (session.user != null)
        onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/KickedUsers/' + session.user.uid), (snapshot) => {
            if (snapshot.val())
                KickedFromParty();
        });

    //Update active monsters
    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveEnemies'), (snapshot) => {
        gm.activeEnemies = snapshot.val();
        UpdateActiveEnemylist();
    });

    //Update saved monsters
    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/SavedEnemies'), (snapshot) => {
        gm.savedEnemies = snapshot.val();
        UpdateAddEnemyList();
    });

    LoadPresetData().then(() => {
        if (presets.databasePresetItems != null)
            UpdatePresetItemList();
        if (presets.databasePresetEnemies != null)
            UpdateAddEnemyList();
        if (presets.databasePresetSpells != null)
            UpdatePresetSpellList();
        if (presets.databaseCharacterGenerator != null)
            UpdatePresetTraitList();
    });

    //Update the game master notes
    gmNoteQuill.setSelection(null);
    gmNoteQuill.root.dataset.placeholder = i18next.t('enter_notes_here_explain');
    gmNoteQuill.setText('');

    if (session.gmNotesChangesRef)
        off(session.gmNotesChangesRef);
    session.gmNotesChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Notes');
    onValue(session.gmNotesChangesRef, (snapshot) => {
        if (snapshot.exists()) {
            if (!isGMNoteCursorActive())
                gmNoteQuill.setContents(snapshot.val());
        }
    });

    //Update the party notes
    partyNoteQuill.setSelection(null);
    partyNoteQuill.root.dataset.placeholder = i18next.t('enter_notes_here_explain');
    partyNoteQuill.setText('');

    if (session.partyNotesChangesRef)
        off(session.partyNotesChangesRef);
    session.partyNotesChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/PartyNotes');
    onValue(session.partyNotesChangesRef, (snapshot) => {
        if (snapshot.exists() && !IsQuillCursorActive(partyNoteQuill))
            partyNoteQuill.setContents(snapshot.val());
    });

    //Update the enemy XP rate
    onValue(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/EnemyXPPerHD'), (snapshot) => {
        gm.enemyXPPerHD = snapshot.val();
        gmControls.enemyXPPerHD.setValue(GetEnemyXPPerHD());
        UpdateSessionLists();
    });

    //Setup session info
    console.log("Session");
    if (session.sessionChangesRef)
        off(session.sessionChangesRef);
    session.sessionChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session');
    onValue(session.sessionChangesRef, (snapshot) => {
        gm.sessionData = snapshot.val() ?? {};
        UpdateSessionLists();
    });

    //Setup mirror dice for when other users roll
    if (session.activeDiceRollChangesRef)
        off(session.activeDiceRollChangesRef);
    session.activeDiceRollChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll');
    onValue(session.activeDiceRollChangesRef, (snapshot) => {
        if (snapshot.exists() && session.user != null) {
            var data = snapshot.val();
            if (session.user.uid != data.UID)
                RollMiniDice(data.DiceToRoll, data.Reason, data.Theme);
        }
    });

    //Bookkeeper    
    if (session.hasBookKeeperRef)
        off(session.hasBookKeeperRef);
    session.hasBookKeeperRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/HasBookKeeper');
    onValue(session.hasBookKeeperRef, (snapshot) => {
        if (snapshot.exists() && session.user != null) {
            session.hasBookKeeper = snapshot.val() || false;
        }
        else
            session.hasBookKeeper = false;
        toolkitControls.bookKeeper.setValue(session.hasBookKeeper);
        UpdateTaxCost();
    });

    //Trait modifiers
    const container = document.getElementById("modifiersContainer");

    const onModifierChange = (id, sign, value) => {
        TraitModifierChanged(id, sign, value);
    };

    traitModifiers.forEach(id => {
        const signEl = document.createElement("select");
        signEl.name = signEl.id = `${id}_sign`;
        [["-", 'short_words.less'], ["+", 'short_words.more']].forEach(([value, key]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = i18next.t(key);
            signEl.appendChild(option);
        });

        const valueEl = document.createElement("input");
        valueEl.style.width = "70px";
        valueEl.name = valueEl.id = `${id}_value`;
        valueEl.value = "0";

        //Set default values
        var defaultValue = 0;
        if (id == "write_down_spells_mod") defaultValue = defaultValues['write_down_spells'];
        if (id == "write_scroll_mod") defaultValue = defaultValues['write_scroll'];
        if (id == "crit_number_mod") defaultValue = defaultValues['critNumber'];
        if (id == "xp_mod") defaultValue = defaultValues['xpToNextLevel'];
        if (id == "healing_night_rest_mod") defaultValue = defaultValues['healingNightRest'];
        if (id == "stress_night_rest_mod") defaultValue = defaultValues['stressReleaseNightRest'];

        const wrapper = document.createElement("div");
        wrapper.id = id + "_div";
        SetTranslatedText(wrapper, `trait_modifier.${id}`, { signToggle: signEl, valueInput: valueEl, defaultValue });
        container.appendChild(wrapper);

        const triggerChange = () => {
            const sign = signEl.value;
            ui.madeTraitModChanges = true;
            onModifierChange(id, sign, valueEl.value);
        };

        signEl.addEventListener("change", triggerChange);
        valueEl.addEventListener("input", triggerChange);
    });

    //Set user as active
    RegisterActiveUser();

    //Set latest activity for this party
    var timestamp = Date.now();
    var timestampReadable = formatTimestamp(timestamp);
    set(ref(fb.db, 'Parties/' + session.currentPartyID + '/LastActivityDate'), timestamp);
    set(ref(fb.db, 'Parties/' + session.currentPartyID + '/LastActivityDateReadable'), timestampReadable);

    TogglePartyOverview(true);
}

function TraitModifierChanged(id, sign, value) {
    if (value == "0" || value == 0 || value == "") {
        document.getElementById(id + '_div').style.color = "unset";
        delete ui.currentTraitModifiers[id];
        return;
    }

    var newMod = {};
    newMod['value'] = value;
    newMod['sign'] = sign;
    ui.currentTraitModifiers[id] = newMod;
    console.log(`Modifier '${id}' changed: ${sign}${value} entry ${ui.currentTraitModifiers[id]}`);
    document.getElementById(id + '_div').style.color = (isValidDice(value) || isValidInt(value)) ? "green" : "red";
}

function resetTitle() {
    session.notificationCount = 0;
    updateTitle();
}

function updateTitle() {
    if (session.notificationCount > 0) {
        document.title = `(${session.notificationCount}) ${session.originalTitle}`;
    } else {
        document.title = "Durf Sheets";
    }
}

//Anonymous accounts are upgraded in place so the uid and its data survive
function IsAnonymousSession() {
    return fb.auth.currentUser != null && fb.auth.currentUser.isAnonymous;
}

const anonymousLinkConflictCodes = [
    'auth/credential-already-in-use',
    'auth/email-already-in-use',
    'auth/provider-already-linked',
    'auth/account-exists-with-different-credential'
];

function ConfirmAbandonAnonymousAccount() {
    return new Promise(resolve => {
        ConfirmWindowPopup(i18next.t('popups.anon_account_not_transferable'),
            function () { resolve(true); },
            function () { resolve(false); });
    });
}

document.getElementById("GoogleLoginButton").addEventListener("click", async function (event) {
    fb.provider = new GoogleAuthProvider();
    try {
        if (IsAnonymousSession()) {
            try {
                const linked = await linkWithPopup(fb.auth.currentUser, fb.provider);
                session.user = linked.user;
                console.log("Anonymous account upgraded:", session.user);
                return;
            } catch (error) {
                if (!anonymousLinkConflictCodes.includes(error.code))
                    throw error;

                //That Google account already exists, so the two cannot be merged here
                if (!await ConfirmAbandonAnonymousAccount())
                    return;
            }
        }
        const result = await signInWithPopup(fb.auth, fb.provider);
        session.user = result.user;
        console.log("User signed in:", session.user);
    } catch (error) {
        console.error("Sign-in error:", error);
    }
});

document.getElementById("AnonLoginButton").addEventListener("click", async function (event) {
    signInAnonymously(fb.auth)
        .then(() => {
            // Signed in..
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            NegativeAlert(errorCode + ": " + errorMessage);
            // ...
        });
});

document.getElementById("EmailLoginButton").addEventListener("click", () => {
    DisplayEmailLogin();
});

document.getElementById("closeLoginButton").addEventListener("click", () => {
    document.getElementById("EmailBackground").style.display = "none";
});

function DisplayEmailLogin() {
    document.getElementById("usernameInput").value = "";
    document.getElementById('emailInput').style.display = "";
    document.getElementById('passwordInput').style.display = "";
    document.getElementById('usernameInput').style.display = "none";
    document.getElementById("EmailBackground").style.display = "block";
}

document.getElementById("forgotPasswordButton").addEventListener("click", async () => {
    const email = document.getElementById("emailInput").value.trim();

    sendPasswordResetEmail(fb.auth, email)
        .then(() => {
            InformationAlert(i18next.t('popups.password_reset_send'));
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.log("errorCode: " + errorCode + " error message: " + errorMessage);
            InformationAlert(i18next.t('popups.password_reset_send_error'));
            // ..
        });
});

document.getElementById("submitEmailLogin").addEventListener("click", async () => {
    const email = document.getElementById("emailInput").value.trim();
    const password = document.getElementById("passwordInput").value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert("Please enter a valid email address.");
        return;
    }

    if (!password) {
        alert("Password required.");
        return;
    }

    try {
        const methods = await fetchSignInMethodsForEmail(fb.auth, email);
        let user;

        if (methods.includes("google.com")) {
            alert("This email is registered with Google. Please use the 'Login with Google' button.");
            return;
        }

        if (methods.length > 0) {
            //Existing account, so an anonymous session cannot be carried over
            if (IsAnonymousSession())
                if (!await ConfirmAbandonAnonymousAccount())
                    return;
            const result = await signInWithEmailAndPassword(fb.auth, email, password);
            user = result.user;
        } else {
            //Show displayname panel
            document.getElementById('emailInput').style.display = "none";
            document.getElementById('passwordInput').style.display = "none";
            document.getElementById('usernameInput').style.display = "";

            var username = document.getElementById("usernameInput").value.trim();
            if (!username) {
                alert("Welcome, please enter a username.");
                return;
            }
            if (IsAnonymousSession()) {
                const credential = EmailAuthProvider.credential(email, password);
                try {
                    const linked = await linkWithCredential(fb.auth.currentUser, credential);
                    user = linked.user;
                } catch (error) {
                    if (!anonymousLinkConflictCodes.includes(error.code))
                        throw error;
                    if (!await ConfirmAbandonAnonymousAccount())
                        return;
                    const result = await createUserWithEmailAndPassword(fb.auth, email, password);
                    user = result.user;
                }
            }
            else {
                const result = await createUserWithEmailAndPassword(fb.auth, email, password);
                user = result.user;
            }
            await updateProfile(user, { displayName: username });
        }
        document.getElementById("EmailBackground").style.display = "none";
        console.log("User signed in:", user);

    } catch (error) {
        console.error("Email sign-in error:", error);
        alert(error.message);
        DisplayEmailLogin();
    }
});

document.getElementById("LogoutButton").addEventListener("click", function (event) {
    settingsModal.style.display = "none";
    handleSignOut();
});
const handleSignOut = async () => {
    try {
        await signOut(fb.auth);
    } catch (error) {
        console.error("Sign-out error:", error);
    }
};

document.getElementById("DeleteAccount").addEventListener("click", function (event) {
    ConfirmWindowPopup(i18next.t('popups.confirm_delete_account'), function () {
        remove(ref(fb.db, "Users/" + session.user.uid));
        deleteUser(session.user).then(() => {
            alert(i18next.t('popups.delete_succes'));
        }).catch((error) => {
            alert("error: " + error);
        });
    });
});

document.getElementById("ChangeUsername").addEventListener("click", function (event) {

    ChangeUsernamePopup();
});

async function ChangeUsernamePopup() {
    const form = await PanelForm({
        title: i18next.t('popups.username_title'),
        fields: [{ key: 'name', label: i18next.t('short_words.name'), placeholder: i18next.t('popups.enter_username'), value: session.user?.displayName ?? '', required: true }]
    });
    if (!form) {
        if (session.user.displayName == null || session.user.displayName == "")
            ChangeUsernamePopup();
        return;
    }
    var value = form.name;
    if (value) {
        if (value.length > 0 && value.length < 100) {
            updateProfile(fb.auth.currentUser, {
                displayName: value
            }).then(() => {
                InformationAlert(i18next.t('popups.username_updated', { username: value }), i18next.t('popups.username_update_title'), false);
                UserUpdated();
            }).catch((error) => {
                NegativeAlert("Error: " + error, i18next.t('popups.username_update_error'));
            });
        }
    }
}

document.querySelectorAll('.LightDiceCheckAll').forEach(button => {
    button.addEventListener('click', async function () {
        var charNames = [];
        for (const [key, value] of Object.entries(lightDice.uniquePlayersWithLightItems)) {
            charNames.push(value['CharacterName']);
        }
        if (charNames.length < 1) {
            NegativeAlert(i18next.t('popups.no_light_dice_error'), i18next.t('popups.no_light_title'));
            return;
        }

        var depletableAvailable = 0;
        for (const [key, value] of Object.entries(lightDice.uniquePlayersWithLightItems)) {
            depletableAvailable += SafeParseInt(value['DepletableLightDiceActive']);
        }
        if (depletableAvailable < 1) {
            InformationAlert(i18next.t('popups.only_permanent_light_info'), i18next.t('popups.only_permanent_light_title'), false);
            return;
        }

        const lockRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/LDRollActive');
        const lockSnapshot = await get(lockRef);
        if (SafeParseBool(lockSnapshot.val())) {
            ShowLightDiceLockedAlert();
            return;
        }

        ConfirmWindowPopup(i18next.t('popups.want_to_roll_title', { listofcharacters: FormatListToReadable(charNames) }), async function () {

            const claim = await runTransaction(lockRef, current => SafeParseBool(current) ? undefined : true);
            if (!claim.committed) {
                ShowLightDiceLockedAlert();
                return;
            }
            onDisconnect(lockRef).set(false);

            //Get all characters with light dice
            var lightDiceToRoll = 0;
            var dyingDice = 0;
            var anyLightDied = false;
            //const themeColors = generateDistinctColors(Object.entries(uniquePlayersWithLightItems).length); 
            var count = 0;
            for (const [key, value] of Object.entries(lightDice.uniquePlayersWithLightItems)) {
                lightDiceToRoll += SafeParseInt(value['DepletableLightDiceActive']);
                count++;
            }

            RollDice(lightDiceToRoll + "lightdice", i18next.t('popups.light_dice_check_title', { listofcharacters: FormatListToReadable(charNames) }), async function (rollResult) {

                if (rollResult == null) {
                    ReleaseLightDiceLock(lockRef);
                    return;
                }

                const updates = {};

                rollResult.sets[0].rolls.forEach(die => {
                    if (die.value == 1) {
                        dyingDice++;
                        anyLightDied = true;
                    }
                });

                var allLightDiceRolledOne = lightDiceToRoll > 0 && dyingDice >= lightDiceToRoll;

                var totalResultText = i18next.t('popups.light_dice_rolled_title', { listofcharacters: FormatListToReadable(charNames) });
                if (anyLightDied) {
                    count = 0;
                    for (const [characterKey, characterValue] of Object.entries(lightDice.uniquePlayersWithLightItems)) {

                        //Loop through all this characters items and randomly remove light dice from the items that have light dice and are equipped.
                        await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + characterKey + "/Items")).then(async (snapshot) => {
                            if (snapshot.exists()) {
                                var newLightDiceTotal = 0;
                                for (const [itemKey, itemValue] of Object.entries(snapshot.val())) {
                                    if (!SafeParseBool(itemValue['IsEquipped']))
                                        continue;
                                    var itemLightDice = SafeParseInt(itemValue['DepletableLightDice']);
                                    if (itemLightDice <= 0)
                                        continue;
                                    var newLightDiceResult = itemLightDice - dyingDice;
                                    if (newLightDiceResult < 0)
                                        newLightDiceResult = 0;
                                    var difference = itemLightDice - newLightDiceResult;
                                    dyingDice -= difference;
                                    newLightDiceTotal += newLightDiceResult;

                                    if (newLightDiceResult == 0) {
                                        totalResultText += " ";
                                        totalResultText += i18next.t('popups.light_dice_item_went_out_title', { characterName: characterValue['CharacterName'], itemName: itemValue['ItemName'] });
                                    }
                                    else if (difference <= 0) {
                                        //totalResultText += " No light dice went out on " + characterValue['CharacterName'] + "'s " + itemValue['ItemName'] + ".";
                                        continue;
                                    }
                                    else {
                                        totalResultText += " ";
                                        totalResultText += i18next.t('popups.light_dice_item_lost_charges_title', { characterName: characterValue['CharacterName'], itemName: itemValue['ItemName'], lightDiceLost: difference, lightDiceRemaining: newLightDiceResult });
                                    }
                                    //Update the new light dice amount on this item
                                    updates['Parties/' + session.currentPartyID + '/Characters/' + characterKey + "/Items/" + itemKey + "/DepletableLightDice"] = newLightDiceResult;

                                    await sleep(50);
                                }
                                await sleep(50);
                                //Update new total light dice for this character
                                updates['Parties/' + session.currentPartyID + '/CharactersBasic/' + characterKey + "/DepletableLightDiceActive"] = newLightDiceTotal;
                            }
                        });
                        count++;
                        await sleep(50);
                    }
                }
                else {
                    totalResultText += " ";
                    totalResultText += i18next.t('popups.light_dice_no_light_went_out_title');
                }

                if (allLightDiceRolledOne) {
                    totalResultText += " ";
                    totalResultText += i18next.t('popups.light_dice_all_rolled_one_title');
                }
                sleep(100);
                updates['Parties/' + session.currentPartyID + '/LDRollActive'] = false;
                SetupRollAcceptData(CreateRollText(totalResultText, "white"), function () {
                    //When pressing the accept button
                    onDisconnect(lockRef).cancel();
                    update(ref(fb.db), updates);
                    AddToLog(totalResultText);
                });
            });
        });
    });
});

function ShowLightDiceLockedAlert() {
    NegativeAlert(i18next.t('popups.someone_alright_light_error'), i18next.t('popups.someone_alright_light_error'));
}

function ReleaseLightDiceLock(lockRef) {
    onDisconnect(lockRef).cancel();
    set(lockRef, false);
}

var acceptButtonRef = document.getElementById("acceptAndCloseDiceRollButton");
function CreateRollText(text, color) {
    const element = CreateElement("span");
    AppendMultilineText(element, text);
    element.style.color = color;
    return element;
}

function CreateRollHeading(iconClass, text) {
    const heading = CreateElement("h1");
    heading.append(" ", CreateIcon(iconClass), String(text));
    return heading;
}

function SetupRollAcceptData(rollResultPreviewText, buttonCallback) {
    const resultElement = document.getElementById('RollResultSmallText');
    if (rollResultPreviewText instanceof Node)
        resultElement.replaceChildren(rollResultPreviewText);
    else
        SetMultilineText(resultElement, rollResultPreviewText);

    //Replace accept button effect with new callback
    acceptButtonRef.onclick = function () {
        buttonCallback();
        CloseDiceRollPanel();
    };
}

CloseDiceRollPanel();
function CloseDiceRollPanel() {
    document.getElementById('DiceBoxBackground').style.opacity = "0";
    document.getElementById('DiceBoxBackground').style.pointerEvents = "none";
    document.getElementById('RollResults').className = "RollingCurrentResult";
    document.getElementById('RollResultLargeText').replaceChildren();
    document.getElementById('OpposedRollResultText').textContent = "";
    document.getElementById('RollResultBuffs').replaceChildren();
    document.getElementById('RollResultSmallText').replaceChildren();
    ui.currentSkillCheckIsSpell = false;
    ui.currentSpellIsScroll = false;
    ui.currentSpellName = null;
    ui.currentSkillCheckIsOpposed = false;
}

function ForgetSavedParty(partyID, partyName) {
    ConfirmWindowPopup(i18next.t('popups.want_to_forget_party', { partyName, partyName }), function () {
        remove(ref(fb.db, "Users/" + session.user.uid + "/PreviousParties/" + partyID));
    });
}

function UserUpdated() {
    console.log("user: " + session.user);

    if (session.user) { //A user has logged in or changer their info       

        //Setup active party
        var captured = /partyID=([^&]+)/.exec(window.location.href);
        if (captured != null)
            captured = captured[1];
        session.currentPartyID = captured ? captured : '';

        //Setup active party
        if (session.currentPartyID != '') {
            SetupActiveParty();
        }
        else {
            NoPartyFound();
        }

        document.getElementById('UserNameString').textContent = session.user.displayName;
        document.getElementById('LoggedInAsText').textContent = i18next.t('loggedin_as_text', { userName: session.user.displayName });
        document.getElementById('LoggedOut').style.display = "none";
        document.getElementById('LoggedIn').style.display = "flex";

        onValue(ref(fb.db, 'Users/' + session.user.uid + "/PreviousParties"), (snapshot) => {
            if (snapshot.exists()) {
                session.previousPartyIds = snapshot.val();
                document.getElementById('PartySelectMenuButtons').innerHTML = "";
                

                for (const [key, value] of Object.entries(session.previousPartyIds)) {
                    var newButtonholder = document.createElement("div");
                    newButtonholder.style.textAlign = "left";
                    document.getElementById('PartySelectMenuButtons').appendChild(newButtonholder);
                    var newButton = document.createElement("button");
                    newButton.className = "ModuleButton";
                    newButton.style.maxWidth = "80%";
                    newButton.style.maxWidth = "80%";
                    newButton.id = "OpenExistingParty" + key;
                    newButton.textContent = value;

                    var removeFromListButton = document.createElement("button");
                    removeFromListButton.textContent = "X";
                    removeFromListButton.className = "ModuleButton";
                    removeFromListButton.style.marginLeft = "5px";
                    removeFromListButton.id = "ForgetParty" + key;
                    newButtonholder.appendChild(newButton);
                    newButtonholder.appendChild(removeFromListButton);
                }
                for (const [key, value] of Object.entries(session.previousPartyIds)) {
                    document.getElementById('OpenExistingParty' + key).onclick = function () { SetRoomNameAndReload(key); }
                    document.getElementById('ForgetParty' + key).onclick = function () { ForgetSavedParty(key, value); }
                }

                //TODO: Remove any deleted parties
            } else {
                console.log("No data available");
                //TODO: Show none text
            }
        });

        get(ref(fb.db, 'Users/' + session.user.uid + "/LastSeenVersion")).then((snapshot) => {
            if (snapshot.exists()) {
                var userLastSeen = SafeParseInt(snapshot.val());
                if (userLastSeen < applicationVersion)
                    OpenChangelogUpdate(userLastSeen);
            }
            set(ref(fb.db, 'Users/' + session.user.uid + "/LastSeenVersion"), applicationVersion);
        });
        var timestamp = Date.now();
        var timestampReadable = formatTimestamp(timestamp);
        console.log("timestamp: " + timestamp);
        console.log("timestampReadable: " + timestampReadable);
        set(ref(fb.db, 'Users/' + session.user.uid + "/IsAnonymousAccount"), session.user.isAnonymous);
        set(ref(fb.db, 'Users/' + session.user.uid + "/LastActive"), timestamp);
        set(ref(fb.db, 'Users/' + session.user.uid + "/LastActiveReadable"), formatTimestamp(timestamp));
    } else {
        document.getElementById('LoggedOut').style.display = "flex";
        document.getElementById('LoggedIn').style.display = "none";
        session.validParty = false;
        //Release the setup guard so signing back in re-runs SetupActiveParty
        session.activePartySetupID = null;
        TogglePartyOverview(true);
        RevealApp();
    }
}

//Load fade
function RevealApp() {
    if (!document.body.classList.contains("appLoading"))
        return;
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            document.body.classList.remove("appLoading");
        });
    });
}

function DoesPartyIDExist(keyToCheck) {
    // Suppose you want to check if the key "inventory" exists
    get(child(ref(fb.db, "Parties"), keyToCheck)).then((snapshot) => {
        return (snapshot.exists());
    });
}

var quilFormats = [
    'background',
    'bold',
    'color',
    'font',
    'code',
    'italic',
    'link',
    'size',
    'strike',
    'script',
    'underline',
    'blockquote',
    'header',
    'indent',
    'list',
    'align',
    'direction',
    // 'image'
    // 'video'
];
//Notes editor with the text / heading toggle and clear button in its toolbar
function CreateNotesQuill(editorSelector, toolbarSelector, textModeButtonId, headingModeButtonId) {
    const quill = new Quill(editorSelector, {
        theme: 'snow',
        formats: quilFormats,
        modules: {
            toolbar: {
                container: toolbarSelector,
                handlers: {
                    textmode: function () {
                        this.quill.format('header', false, 'user');
                        UpdateModeButtons();
                    },
                    headingmode: function () {
                        this.quill.format('header', 2, 'user');
                        UpdateModeButtons();
                    },
                    clearformat: function () {
                        var range = this.quill.getSelection();
                        if (range == null)
                            return;
                        if (range.length > 0)
                            this.quill.removeFormat(range.index, range.length, 'user');
                        else {
                            ['bold', 'italic', 'underline', 'link'].forEach(format => this.quill.format(format, false, 'user'));
                            this.quill.formatLine(range.index, 1, { header: false, list: false }, 'user');
                        }
                        UpdateModeButtons();
                    }
                }
            }
        }
    });

    //Text / heading toggle follows the line the cursor is on
    function UpdateModeButtons() {
        var range = quill.getSelection();
        var isHeading = range != null && quill.getFormat(range)['header'] != null;
        document.getElementById(textModeButtonId).setAttribute('aria-pressed', !isHeading);
        document.getElementById(headingModeButtonId).setAttribute('aria-pressed', isHeading);
    }
    quill.on('editor-change', UpdateModeButtons);
    UpdateModeButtons();

    return quill;
}

// Initialize GM note Quill
const gmNoteQuill = CreateNotesQuill('#GMnote-editor-container', '#gmNoteToolbar', 'gmNotesTextModeButton', 'gmNotesHeadingModeButton');

let gmNameSaveTimeout;
gmNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(gmNameSaveTimeout);
        gmNameSaveTimeout = setTimeout(() => {
            if (session.gmNotesChangesRef != null)
                set(session.gmNotesChangesRef, gmNoteQuill.getContents());
        }, 1000); // Save 1 second after user stops typing
    }
});
//Party notes, editable by everyone in the party
const partyNoteQuill = CreateNotesQuill('#PartyNote-editor-container', '#partyNoteToolbar', 'partyNotesTextModeButton', 'partyNotesHeadingModeButton');

let partyNoteSaveTimeout;
partyNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(partyNoteSaveTimeout);
        partyNoteSaveTimeout = setTimeout(() => {
            if (session.partyNotesChangesRef != null)
                set(session.partyNotesChangesRef, partyNoteQuill.getContents());
        }, 1000);
    }
});

function IsQuillCursorActive(quill) {
    const selection = quill.getSelection();
    return selection && selection.index !== -1;
}

function isGMNoteCursorActive() {
    const selection = gmNoteQuill.getSelection();
    return selection && selection.index !== -1;  // If index is not -1, there's a selection or cursor
}

//Session page
function CreateSessionRow(name, value, onRemove, onClick = null) {
    const row = document.createElement('div');
    row.className = 'ItemStatRow';

    const nameLabel = document.createElement('span');
    nameLabel.textContent = name;

    const valueLabel = document.createElement('b');
    valueLabel.className = 'SessionRowValue';
    valueLabel.textContent = value;

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'BlockButton isSmall isSquare';
    removeButton.textContent = '×';
    removeButton.addEventListener('click', (event) => {
        event.stopPropagation();
        onRemove();
    });

    row.append(nameLabel, valueLabel, removeButton);
    if (onClick != null) {
        row.classList.add('isClickable');
        row.addEventListener('click', onClick);
    }
    return row;
}

function CreateSessionEmptyText(text) {
    const emptyText = document.createElement('div');
    emptyText.className = 'ItemStatText isMuted';
    emptyText.textContent = text;
    return emptyText;
}

function GetEnemyXPPerHD() {
    return gm.enemyXPPerHD ?? defaultValues['enemyXPPerHD'];
}

function EnemyXPPerHDChanged(value) {
    const xpRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/EnemyXPPerHD');
    if (value == defaultValues['enemyXPPerHD'])
        remove(xpRef);
    else
        set(xpRef, value);
}

function BonusXPChanged(value) {
    const bonusRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/BonusXP');
    if (value == 0)
        remove(bonusRef);
    else
        set(bonusRef, value);
}

function UpdateSessionLists() {
    const enemyList = document.getElementById("SessionEnemiesDefeatedList");
    const treasureList = document.getElementById("TreasureCollectedList");
    enemyList.innerHTML = "";
    treasureList.innerHTML = "";

    //Enemies
    var enemyXP = 0;
    const xpPerHD = GetEnemyXPPerHD();
    for (const [key, value] of Object.entries(gm.sessionData['DefeatedEnemies'] ?? {})) {
        var xp = SafeParseInt(value['HD']) * xpPerHD;
        enemyXP += xp;
        enemyList.append(CreateSessionRow(value['EnemyName'], i18next.t('session_xp_amount', { xp: xp }), () => RemoveDeadEnemyFromSession(value['EnemyName'], key)));
    }
    if (enemyList.childElementCount == 0)
        enemyList.append(CreateSessionEmptyText(i18next.t('session_no_enemies')));

    //Treasure
    var treasureGold = 0;
    for (const [key, value] of Object.entries(gm.sessionData['Treasure'] ?? {})) {
        treasureGold += SafeParseInt(value['ItemValue']);
        treasureList.append(CreateSessionRow(value['ItemName'], i18next.t('price_gp', { price: value['ItemValue'] }), () => RemoveTreasureFromPile(value['ItemName'], key), () => ChangeTreasureValue(value['ItemName'], key, value['ItemValue'])));
    }
    if (treasureList.childElementCount == 0)
        treasureList.append(CreateSessionEmptyText(i18next.t('session_no_treasure')));

    //Bonus
    const bonusXP = SafeParseInt(gm.sessionData['BonusXP']);
    if (gmControls.bonusXP.getValue() != bonusXP)
        gmControls.bonusXP.setValue(bonusXP);

    //Total
    totals.totalGold = treasureGold;
    totals.totalXP = enemyXP + treasureGold + bonusXP;
    totals.sessionTotalXP = totals.totalXP;
    totals.sessionTotalGold = totals.totalGold;

    document.getElementById("SessionEnemiesTotal").textContent = i18next.t('session_xp_amount', { xp: enemyXP });
    document.getElementById("SessionTreasureTotal").textContent = i18next.t('price_gp', { price: treasureGold });
    UpdateSessionSplit();
}

function GetSessionRewards() {
    if (gmControls.manualRewards.getValue())
        return { gold: gmControls.goldReward.getValue(), xp: gmControls.xpReward.getValue() };
    return { gold: totals.sessionTotalGold, xp: totals.sessionTotalXP };
}

function GetRewardSplit(rewards, rows) {
    return {
        gold: distributeAmount(rewards.gold, rows.map(row => row.isHireling ? 0.5 : 1)),
        xp: distributeAmount(rewards.xp, rows.map(row => row.isHireling ? 0 : 1))
    };
}

function ManualRewardsToggled(isManual) {
    if (isManual) {
        gmControls.xpReward.setValue(totals.sessionTotalXP);
        gmControls.goldReward.setValue(totals.sessionTotalGold);
    }
    document.getElementById("gmToolXPRewardAmount").style.display = isManual ? "" : "none";
    document.getElementById("gmToolGoldRewardAmount").style.display = isManual ? "" : "none";
    document.getElementById("BonusXPRow").style.display = isManual ? "none" : "";
    document.getElementById("SessionRewardXP").style.display = isManual ? "none" : "";
    document.getElementById("SessionRewardGold").style.display = isManual ? "none" : "";
    UpdateSessionSplit();
}

function UpdateSessionSplit() {
    var rewards = GetSessionRewards();
    document.getElementById("SessionRewardXP").textContent = rewards.xp;
    document.getElementById("SessionRewardGold").textContent = i18next.t('price_gp', { price: rewards.gold });
    document.getElementById("SplitRewardsTotal").textContent = i18next.t('session_split_amount', { xp: rewards.xp, gold: rewards.gold });

    var selectedRows = gmRewardRows.filter(row => row.toggle.getValue());
    var split = GetRewardSplit(rewards, selectedRows);
    gmRewardRows.forEach(row => {
        var index = selectedRows.indexOf(row);
        var gold = index < 0 ? 0 : split.gold[index];
        var xp = index < 0 ? 0 : split.xp[index];
        row.shareElement.textContent = row.isHireling ? i18next.t('price_gp', { price: gold }) : i18next.t('session_split_amount', { xp: xp, gold: gold });
        row.shareElement.classList.toggle('isMuted', index < 0);
    });
}

function ResetSessionPage() {
    document.getElementById('sessionRecap').value = "";
    gmControls.manualRewards.setValue(false);
    ManualRewardsToggled(false);
}

function RemoveTreasureFromPile(name, key) {
    ConfirmWindowPopup(i18next.t('popups.want_to_remove_from_treasurepile', { itemName: name }), function () {
        remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/Treasure/' + key));
    });
}

function RemoveDeadEnemyFromSession(name, key) {
    ConfirmWindowPopup(i18next.t('popups.want_to_remove_from_dead_enemies', { enemyName: name }), function () {
        remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/DefeatedEnemies/' + key));
    });
}

async function ChangeTreasureValue(name, key, currentValue) {
    const form = await PanelForm({
        title: name,
        message: i18next.t('popups.how_much_is_item_worth_title', { itemName: name }),
        fields: [{ key: 'value', label: i18next.t('popups.treasure_value_title'), type: 'number', value: SafeParseInt(currentValue, 0, 9999999), min: 0, max: 9999999, bigSteps: [10, 100], wide: true }]
    });
    if (form) {
        var treasureValue = form.value;
        set(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/Treasure/' + key + '/ItemValue'), treasureValue);
    }
}

const existingIcons = {};

//update() rather than set() so a re-register keeps the user's InspectingItem lock
function RegisterActiveUser() {
    if (session.user == null || session.kicked || session.currentPartyID == '' || session.currentPartyID == -1)
        return;
    var userStatusRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers/' + session.user.uid);
    update(userStatusRef, { userName: session.user.displayName, ImageURL: session.user.photoURL, online: true, lastActive: serverTimestamp(), SelectedCharacter: character.selectedCharacter });
    onDisconnect(userStatusRef).update({ online: false });
}

//Leave under our own power - only we can cancel our onDisconnect, which would
//otherwise resurrect the node as a nameless {online:false}
async function KickedFromParty() {
    if (session.kicked || session.user == null)
        return;
    session.kicked = true;

    var partyID = session.currentPartyID;
    var selfRef = ref(fb.db, 'Parties/' + partyID + '/activeUsers/' + session.user.uid);
    try {
        await onDisconnect(selfRef).cancel();
    } catch (error) {
        console.error("Kick cleanup error:", error);
    }
    //Clear the flag so rejoining is an ordinary join
    remove(ref(fb.db, 'Parties/' + partyID + '/KickedUsers/' + session.user.uid));
    remove(selfRef);

    //Awaited, not InformationAlert - the reload would tear the popup down unseen
    await PanelAlert(i18next.t('popups.kicked_from_party'), {
        title: i18next.t('popups.kicked_from_party_title'),
        allowOutsideClick: false
    });
    SetRoomNameAndReload('');
}

//Kicking is the active GM's, and never your own icon
function CanKickActiveUser(uid) {
    return session.user != null && uid != session.user.uid && session.user.uid == session.activeGMIDID;
}

//Flag then remove - the kicked client reads the flag to tell a kick from a clobbered node
function RemoveActiveUser(uid) {
    if (!CanKickActiveUser(uid))
        return;
    var userData = session.activeUserList[uid];
    if (userData == null)
        return;
    var partyID = session.currentPartyID;
    var userName = userData.userName || i18next.t('unknown_user');
    ConfirmWindowPopup(i18next.t('popups.confirm_remove_active_user', { userName }), function () {
        //One update so the flag cannot land after the removal, which would let them re-register
        var kick = {};
        kick['KickedUsers/' + uid] = true;
        kick['activeUsers/' + uid] = null;
        update(ref(fb.db, 'Parties/' + partyID), kick);
    });
}

function CreateUserInitialsTag(userName, className) {
    const nameText = document.createElement("div");
    nameText.className = className;
    if (userName == null)
        nameText.textContent = "??";
    else
        nameText.textContent = userName.substr(0, 2).toUpperCase();
    return nameText;
}

function AttachAvatarFallback(icon, userName, tagClassName, appendTo) {
    icon.addEventListener('error', function () {
        if (icon.dataset.avatarFailed) return;
        icon.dataset.avatarFailed = "1";
        icon.removeAttribute('src');
        icon.style.backgroundColor = "black";
        if (appendTo && !appendTo.querySelector('.' + tagClassName))
            appendTo.appendChild(CreateUserInitialsTag(userName, tagClassName));
    });
}

function UpdateActiveUserList() {
    const container = document.getElementById("ActiveUsers");

    //Drop icons whose user is no longer listed
    for (const uid of Object.keys(existingIcons)) {
        if (session.activeUserList != null && session.activeUserList[uid] != null)
            continue;
        if (userTipInstances[uid] != null) {
            userTipInstances[uid].destroy();
            delete userTipInstances[uid];
        }
        existingIcons[uid]['wrapper'].remove();
        delete existingIcons[uid];
    }

    for (const [uid, userData] of Object.entries(session.activeUserList)) {
        const existing = existingIcons[uid];

        // Create wrapper
        if (!existing) {
            existingIcons[uid] = {};
            existingIcons[uid]['wrapper'] = document.createElement("div");
            existingIcons[uid]['wrapper'].addEventListener("click", function () { RemoveActiveUser(uid); });
        }
        //Re-evaluated per pass - the GM id can land after the list is first built
        existingIcons[uid]['wrapper'].style.cursor = CanKickActiveUser(uid) ? "pointer" : "";
        existingIcons[uid]['wrapper'].className = "active-user-wrapper";
        existingIcons[uid]['wrapper'].setAttribute("data-uid", uid);
        existingIcons[uid]['wrapper'].id = "UserIcon_" + uid;

        if (userTipInstances[uid] != null)
            userTipInstances[uid].destroy();
        userTipInstances[uid] = tippy('#UserIcon_' + uid, { content: userData.userName + (userData.online ? "" : " - " + i18next.t('last_online_text', { activeDate: formatTimestamp(userData.lastActive) })), })[0];

        // Create icon
        if (!existing)
            existingIcons[uid]['icon'] = document.createElement("img");
        existingIcons[uid]['icon'].src = userData.ImageURL || "";
        existingIcons[uid]['icon'].className = "user-icon-static active-user-icon";
        AttachAvatarFallback(existingIcons[uid]['icon'], userData.userName, "nameTagIcon", existingIcons[uid]['wrapper']);
        if (userData.ImageURL == null) {
            existingIcons[uid]['icon'].dataset.avatarFailed = "1";
            existingIcons[uid]['icon'].style.backgroundColor = "black";
            if (!existing)
                existingIcons[uid]['wrapper'].appendChild(CreateUserInitialsTag(userData.userName, "nameTagIcon"));
        }
        if (!existing)
            existingIcons[uid]['wrapper'].appendChild(existingIcons[uid]['icon']);

        // Add GM badge if this is the GM
        if (!existing) {
            existingIcons[uid]['badge'] = document.createElement("div");
            existingIcons[uid]['wrapper'].appendChild(existingIcons[uid]['badge']);
            existingIcons[uid]['badge'].className = "gm-badge";
            existingIcons[uid]['badge'].textContent = i18next.t('game_master_abbreviation');
        }

        existingIcons[uid]['badge'].style.display = (uid === session.activeGMIDID) ? "block" : "none";
        existingIcons[uid]['icon'].style.border = (uid === session.activeGMIDID) ? "2px solid gold" : "2px solid white";

        if (!existing)
            container.appendChild(existingIcons[uid]['wrapper']);

        existingIcons[uid]['wrapper'].style.display = userData.online ? "" : "none";
    }

    UpdateCharacterButtons();
}

function NoPartyFound() {
    document.getElementById('BasicPartyInfo').style.display = "none";
    document.getElementById('PartyList').style.display = "none";
    document.getElementById('playersListTitle').style.display = "none";
    document.getElementById('ListPanels').style.display = "none";

    session.validParty = false;
    TogglePartyOverview(true);
    RevealApp();
}

//Party menu
const partyMenu = document.getElementById("PartyMenu");
const partyMenuButton = document.getElementById("PartyMenuButton");
function SetPartyMenuOpen(open) {
    partyMenu.classList.toggle("isOpen", open);
    partyMenuButton.setAttribute("aria-expanded", open);
}
partyMenuButton.addEventListener("click", function (event) {
    event.stopPropagation();
    SetPartyMenuOpen(!partyMenu.classList.contains("isOpen"));
});
document.getElementById("PartyMenuList").addEventListener("click", function () {
    SetPartyMenuOpen(false);
});
document.addEventListener("click", function (event) {
    if (!partyMenu.contains(event.target))
        SetPartyMenuOpen(false);
});
document.addEventListener("keydown", function (event) {
    if (event.key == "Escape" && partyMenu.classList.contains("isOpen")) {
        SetPartyMenuOpen(false);
        partyMenuButton.focus();
    }
});

document.getElementById("PartyOverviewButtonMobile").addEventListener("click", function (event) {
    SelectCharacter(-1);
});
document.getElementById("PartyOverviewButton").addEventListener("click", function (event) {
    SelectCharacter(-1);
});

function TogglePartyOverview(open) {
    session.partyOverviewOpen = open;
    SetPanelScale();
    SetActiveClasses();
}

function SetPanelScale() {
    var width = (window.innerWidth > 0) ? window.innerWidth : screen.width;
    if (width < 1200 && !session.partyOverviewOpen) {
        document.getElementById('SideBar').style.width = "0px";
    }
    else {
        document.getElementById('SideBar').style.width = session.partyOverviewOpen ? "100%" : "280px";
    }
}

function SetActiveClasses() {
    document.body.classList.toggle("partyOverviewOpen", session.partyOverviewOpen);

    document.getElementById('CreditsPanel').style.display = session.partyOverviewOpen ? "block" : "none";
    UpdateSideBarCompact();
    document.getElementById('CenterPageContent').style.display = session.partyOverviewOpen ? "none" : "inline";
    document.getElementById('BasicPartyInfo').style.display = session.validParty ? "flex" : "none";
    const listPanels = document.getElementById('ListPanels');
    if (!session.partyOverviewOpen || !session.validParty)
        listPanels.style.display = "none";
    else if (listPanels.style.display == "none")
        AfterSideBarTransition(function () {
            if (session.partyOverviewOpen && session.validParty)
                listPanels.style.display = "grid";
        });
    document.getElementById('playersListTitle').style.display = (session.partyOverviewOpen && session.validParty) ? "block" : "none";
    document.getElementById('PartyButtons').style.display = (!session.validParty) ? "block" : "none";
    document.getElementById('OfflinePlayMenuLoggedIn').style.display = (!session.validParty) ? "block" : "none";
    document.getElementById('PartySelectMenu').style.display = (session.partyOverviewOpen && !session.validParty) ? "block" : "none";
    UpdateCollapsibleGroups();
}

//Sidebar layout swap
var sideBarSwapToken = 0;
var sideBarCompactSet = false;
var sideBarCompactTarget = null;

function UpdateSideBarCompact() {
    const compact = !session.partyOverviewOpen;
    const body = document.body;
    if (sideBarCompactSet && compact == sideBarCompactTarget)
        return;
    sideBarCompactTarget = compact;

    const token = ++sideBarSwapToken;
    if (!sideBarCompactSet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        sideBarCompactSet = true;
        body.classList.remove("sideBarSwapping");
        body.classList.toggle("sideBarCompact", compact);
        return;
    }

    body.classList.add("sideBarSwapping");
    body.classList.toggle("sideBarCompact", compact);
    AfterSideBarTransition(function () {
        if (token == sideBarSwapToken)
            body.classList.remove("sideBarSwapping");
    });
}


//Party list order
const characterTypeOrder = ["Player", "Hireling", "Pet", "Storage", "Vehicle", "Other"];

function GetCharacterListType(characterInfo) {
    let charType = characterInfo?.['characterType'];
    return (charType == null || charType == "") ? "Player" : charType;
}

function CompareCharacterListOrder(keyA, infoA, keyB, infoB) {
    const typeIndexA = characterTypeOrder.indexOf(GetCharacterListType(infoA));
    const typeIndexB = characterTypeOrder.indexOf(GetCharacterListType(infoB));
    const typeA = typeIndexA < 0 ? 99 : typeIndexA;
    const typeB = typeIndexB < 0 ? 99 : typeIndexB;
    if (typeA != typeB)
        return typeA - typeB;
    const orderA = infoA?.['ListOrder'];
    const orderB = infoB?.['ListOrder'];
    const hasOrderA = typeof orderA == "number";
    const hasOrderB = typeof orderB == "number";
    if (hasOrderA && hasOrderB && orderA != orderB)
        return orderA - orderB;
    if (hasOrderA != hasOrderB)
        return hasOrderA ? -1 : 1;
    return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
}

//Collapsible groups
const groupsCollapsedByDefault = ["Away", "Retired", "Dead"];
var groupOpenState = LoadGroupOpenState();

function LoadGroupOpenState() {
    try {
        return JSON.parse(localStorage.getItem("partyGroupsOpen")) || {};
    } catch {
        return {};
    }
}

function IsGroupOpen(key) {
    return groupOpenState[key] ?? !groupsCollapsedByDefault.includes(key);
}

function SetupCollapsibleGroup(group, title, list, key) {
    group.classList.add("CollapsibleGroup");
    group.dataset.groupKey = key;
    title.classList.add("CollapsibleGroupTitle");
    title.tabIndex = 0;
    title.setAttribute("role", "button");
    list.classList.add("CollapsibleGroupList");

    var arrow = document.createElement("i");
    arrow.className = "fa-solid fa-chevron-right CollapsibleGroupArrow";
    arrow.setAttribute("aria-hidden", "true");
    title.appendChild(arrow);

    const toggle = function () {
        groupOpenState[key] = !group.classList.contains("isOpen");
        try {
            localStorage.setItem("partyGroupsOpen", JSON.stringify(groupOpenState));
        } catch { }
        UpdateCollapsibleGroups();
    };
    title.addEventListener("click", toggle);
    title.addEventListener("keydown", function (event) {
        if (event.key != "Enter" && event.key != " ")
            return;
        event.preventDefault();
        toggle();
    });
}

function GetCollapsibleGroupList(key, titleText) {
    var list = document.getElementById("Type" + key);
    if (list != null)
        return list;

    var parent = document.createElement("Div");
    parent.id = "Type" + key + "Parent";
    var group = document.createElement("Div");
    var title = document.createElement("H3");
    var titleSpan = document.createElement("span");
    titleSpan.textContent = titleText;
    title.appendChild(titleSpan);
    list = document.createElement("Div");
    list.id = "Type" + key;
    list.dataset.emptyText = i18next.t('short_words.none');
    group.append(title, list);
    parent.appendChild(group);
    SetupCollapsibleGroup(group, title, list, key);
    document.getElementById("PartyListOther").appendChild(parent);
    return list;
}

function GetTypeGroupList(charType, characterInfo) {
    var extraText = charType == "Hireling" ? (characterInfo['HirelingProffesion'] ?? "") : "";
    var list = document.getElementById("Type" + charType + extraText);
    if (list != null)
        return list;
    var groupTitle = extraText == ""
        ? i18next.t('type_' + charType.toLowerCase() + '_title_other')
        : i18next.t('profession_' + extraText.toLowerCase() + '_title') + " " + i18next.t('type_hireling_title_other');
    return GetCollapsibleGroupList(charType + extraText, groupTitle);
}

function UpdateCollapsibleGroups() {
    document.querySelectorAll(".CollapsibleGroup").forEach(group => {
        var key = group.dataset.groupKey;
        var selectedInside = character.selectedCharacter != -1 && group.querySelector('[id="' + character.selectedCharacter + '"]') != null;
        var titleHidden = key == "Player" && !session.partyOverviewOpen;
        var isOpen = IsGroupOpen(key) || selectedInside || titleHidden;
        group.classList.toggle("isOpen", isOpen);
        group.querySelector(".CollapsibleGroupTitle")?.setAttribute("aria-expanded", isOpen);
    });
}

SetupCollapsibleGroup(document.getElementById("PlayersGroup"), document.getElementById("playersListTitle"), document.getElementById("PartyList"), "Player");

//Party drag and drop
var deferredCharacterList = null;

InitPartyDrag({
    getStatusGroupList: key => GetCollapsibleGroupList(key, i18next.t('status_' + key.toLowerCase())),
    getTypeGroupList: GetTypeGroupList,
    compareOrder: CompareCharacterListOrder,
    applyPlan: ApplyPartyDragPlan,
    onDragEnd: function (openGroup) {
        if (openGroup != null && !IsGroupOpen(openGroup)) {
            groupOpenState[openGroup] = true;
            try {
                localStorage.setItem("partyGroupsOpen", JSON.stringify(groupOpenState));
            } catch { }
        }
        if (deferredCharacterList != null) {
            const characterList = deferredCharacterList;
            deferredCharacterList = null;
            UpdateCharacterList(characterList);
        }
        UpdateCollapsibleGroups();
    }
});

async function ApplyPartyDragPlan(plan) {
    if (plan.kind == "loyalty") {
        const plannedName = character.firebaseCharacterBasic?.[plan.id]?.['CharacterName'];
        const ownerName = character.firebaseCharacterBasic?.[plan.ownerId]?.['CharacterName'];
        const charType = character.firebaseCharacterBasic?.[plan.id]?.['characterType'];
        const isOwned = charType == "Vehicle" || charType == "Storage";
        const confirmed = await PanelConfirm(isOwned
            ? i18next.t('party_drag.confirm_owner', { characterName: plannedName, newUser: ownerName })
            : i18next.t('party_drag.confirm_loyalty', { characterName: plannedName, newUser: ownerName }),
            { title: i18next.t('party_drag.confirm_loyalty_title') });
        if (!confirmed || character.firebaseCharacterBasic?.[plan.id] == null || character.firebaseCharacterBasic?.[plan.ownerId] == null)
            return;
        set(ref(fb.db, "Parties/" + session.currentPartyID + "/CharactersBasic/" + plan.id + "/CharacterLoyalty"), plan.ownerId);
        return;
    }

    const names = GetPlanNames(plan);
    if (plan.stateChanged && plan.newState == "Dead") {
        var message = i18next.t('party_drag.confirm_dead', { names: names });
        if (plan.detached.length > 0)
            message += " " + i18next.t('party_drag.confirm_dead_detach', { names: GetDetachedNames(plan) });
        if (!await PanelConfirm(message, { title: i18next.t('party_drag.confirm_dead_title') }))
            return;
    }

    const updates = {};
    for (const [id, changes] of Object.entries(plan.changes)) {
        if (character.firebaseCharacterBasic?.[id] == null)
            continue;
        for (const [key, value] of Object.entries(changes))
            updates[id + "/" + key] = value;
    }
    if (Object.keys(updates).length == 0)
        return;
    update(ref(fb.db, "Parties/" + session.currentPartyID + "/CharactersBasic"), updates);
}

async function UpdateCharacterList(characterList) {
    if (IsPartyDragActive()) {
        deferredCharacterList = characterList;
        return;
    }

    const cardRectsBefore = SnapshotCardRects();
    removeElementsByClass("CharacterButton");
    character.characterButtons = {};

    if (characterList == null)
        return;

    lightDice.lightDiceTotal = 0;
    lightDice.uniquePlayersWithLightItems = [];
    lightDice.uniquePlayersThatNeedLight = 0;
    lightDice.uniquePlayersExcemptFromLightDice = 0;
    lightDice.exemptCharacterNames = [];

    document.getElementById('PartyList').innerHTML = "";
    document.getElementById('PartyListOther').innerHTML = "";

    const sortedCharacters = [];
    characterList.forEach(element => {
        sortedCharacters.push(element);
    });
    sortedCharacters.sort((a, b) => CompareCharacterListOrder(a.key, a.val(), b.key, b.val()));

    sortedCharacters.forEach(element => {
        addCharacterButton(element.key, element.val());
    });
    ["Away", "Retired", "Dead"].forEach(key => {
        const list = GetCollapsibleGroupList(key, i18next.t('status_' + key.toLowerCase()));
        list.parentElement.parentElement.classList.toggle("isEmptyGroup", list.children.length == 0);
    });
    UpdateCharacterButtons();
    AnimateCardsFrom(cardRectsBefore);

    UpdateLightDicePanel();
}

//Party bar light dice
const lightLevelKeys = { dark: 'light_level_dark', dim: 'light_level_dim', bright: 'light_level_bright' };

function GetLightLevel() {
    if (lightDice.lightDiceTotal <= 0)
        return "dark";
    return lightDice.lightDiceTotal >= lightDice.uniquePlayersThatNeedLight ? "bright" : "dim";
}

function GetLightLevelHint(level) {
    const total = lightDice.lightDiceTotal;
    const needed = lightDice.uniquePlayersThatNeedLight;
    if (level == "bright")
        return total > needed ? i18next.t('light_hint_spare', { count: total - needed }) : i18next.t('light_hint_exact');
    return i18next.t('light_hint_needed', { count: needed - total });
}

function UpdateLightDicePanel() {
    const needsLight = lightDice.uniquePlayersThatNeedLight > 0;
    const panel = document.getElementById('LightDicePanel');
    panel.style.display = needsLight ? "" : "none";
    document.getElementById('BasicPartyInfo').classList.toggle("hasLight", needsLight);
    if (!needsLight)
        return;

    const level = GetLightLevel();
    panel.dataset.lightLevel = level;
    document.getElementById('currentLightAmount').replaceChildren(CreateIconText("fa-solid fa-sun", lightDice.lightDiceTotal));
    document.getElementById('LightLevelName').textContent = i18next.t(lightLevelKeys[level]);
    document.getElementById('LightLevelHint').textContent = GetLightLevelHint(level);
}

function GetLightLevelRows() {
    const needed = lightDice.uniquePlayersThatNeedLight;
    const current = GetLightLevel();
    const rows = [{ level: "dark", range: "0" }];
    if (needed > 1)
        rows.push({ level: "dim", range: needed == 2 ? "1" : "1–" + (needed - 1) });
    rows.push({ level: "bright", range: needed + "+" });
    return rows.map(row => ({
        name: i18next.t(lightLevelKeys[row.level]),
        detail: CreateIconText("fa-solid fa-sun", row.range),
        isCurrent: row.level == current
    }));
}

function UpdateCharacterButtons() {
    UpdateCollapsibleGroups();
    for (var key in character.characterButtons)
        character.characterButtons[key].classList.toggle("isSelectedCard", key == character.selectedCharacter);

    UpdateViewerBadges();
}

//Viewer badges
const viewerBadgeMax = 2;
var shownViewers = {};

function UpdateViewerBadges() {
    document.querySelectorAll(".ViewerStack").forEach(stack => stack.remove());

    const viewersPerTarget = {};
    for (const [uid, userData] of Object.entries(session.activeUserList)) {
        if (uid == session.user.uid || !userData.online || !character.characterButtons[userData.SelectedCharacter])
            continue;
        (viewersPerTarget[userData.SelectedCharacter] ??= []).push([uid, userData]);
    }

    const nowShown = {};
    for (const [target, viewers] of Object.entries(viewersPerTarget)) {
        const button = character.characterButtons[target];
        const stack = document.createElement("span");
        stack.className = "ViewerStack";
        const shownCount = viewers.length > viewerBadgeMax ? viewerBadgeMax - 1 : viewers.length;
        nowShown[target] = new Set();
        viewers.slice(0, shownCount).forEach(([uid, userData]) => {
            const avatar = CreateViewerAvatar(userData, uid == session.activeGMIDID);
            if (!shownViewers[target]?.has(uid))
                avatar.classList.add("isNew");
            nowShown[target].add(uid);
            stack.appendChild(avatar);
        });
        if (viewers.length > shownCount) {
            const more = document.createElement("span");
            more.className = "ViewerAvatar isMore";
            more.textContent = "+" + (viewers.length - shownCount);
            more.title = viewers.slice(shownCount).map(([uid, userData]) => userData.userName ?? "??").join(", ");
            stack.appendChild(more);
        }
        button.appendChild(stack);
    }
    shownViewers = nowShown;
}

function CreateViewerAvatar(userData, isGM) {
    const avatar = document.createElement("span");
    avatar.className = "ViewerAvatar" + (isGM ? " isGM" : "");
    avatar.title = userData.userName ?? "??";
    const showInitials = function () {
        avatar.replaceChildren(CreateUserInitialsTag(userData.userName, "ViewerInitials"));
    };
    if (userData.ImageURL == null) {
        showInitials();
        return avatar;
    }
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.addEventListener('error', showInitials, { once: true });
    image.src = userData.ImageURL;
    avatar.appendChild(image);
    return avatar;
}

//Create new party
document.getElementById("CreateNewParty").addEventListener("click", function (event) {
    let partyName = prompt(i18next.t('popups.new_party_name_title'));

    if (partyName == "" | partyName == null) {
        NegativeAlert(i18next.t('popups.name_cannot_be_empty_title'));
        return;
    }
    if (partyName.length > 30) {
        NegativeAlert(i18next.t('popups.name_too_long_title'));
        return;
    }

    ConfirmWindowPopup(i18next.t('popups.confirm_delete_party', { partyName: partyName }), function () {
        let partyID = GetUniqueID();

        //Add new entry to firebase
        const REF = ref(fb.db, "Parties/" + partyID);
        var newParty = {};
        newParty['Characters'] = {};
        newParty['PartyName'] = partyName;
        set(REF, newParty);
        SetRoomNameAndReload(partyID);
    });
});

//Join existing party
["ClosePartyButton", "SwitchPartyButton"].forEach(id => document.getElementById(id).addEventListener("click", function () {
    SetRoomNameAndReload("");
}));

//Delete party
document.getElementById("DeletePartyButton").addEventListener("click", function (event) {

    ConfirmWindowPopup(i18next.t('popups.confirm_party_delete', { partyName: session.partyName }), function () {
        ConfirmWindowPopup(i18next.t('popups.confirm_party_delete2'), function () {
            ConfirmWindowPopup(i18next.t('popups.confirm_party_delete3', { partyName: session.partyName }), function () {

                get(ref(fb.db, "Users")).then((snapshot) => {
                    var userList = snapshot.val();
                    var allUsers = Object.keys(userList);
                    for (let i = 0; i < allUsers.length; i++) {
                        var rememberedParties = Object.keys(userList[allUsers[i]]);
                        for (let index = 0; index < rememberedParties.length; index++) {
                            if (rememberedParties[index] == session.currentPartyID) {
                                remove(ref(fb.db, "Users/" + allUsers[i] + "/PreviousParties/" + rememberedParties[index]))
                            }
                        }
                    }
                    DeletePartyFolder();
                    remove(ref(fb.db, "Parties/" + session.currentPartyID));
                    SetRoomNameAndReload("");
                });
            });
        });
    });
});

//Download backup of party
document.getElementById("BackupButton").addEventListener("click", function (event) {
    get(ref(fb.db, "Parties/" + session.currentPartyID)).then((snapshot) => {
        if (snapshot.exists()) {
            ConfirmWindowPopup(i18next.t('popups.confirm_backup_download'), function () {
                var jsonString = JSON.stringify(snapshot.val(), null, 2);
                downloadJSON(jsonString, "backup_" + session.currentPartyID + ".json");
            });
        }
    });
});

//Import backup of party
document.getElementById("ImportButton").addEventListener("click", function (event) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.style.display = "none";

    input.addEventListener("change", handleFileUpload);
    document.body.appendChild(input);
    input.click();
    document.body.removeChild(input);
});

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const jsonData = JSON.parse(e.target.result); // Parse JSON file
            uploadToFirebase(jsonData); // Upload to Firebase
        } catch (error) {
            console.error("Invalid JSON file:", error);
        }
    };
    reader.readAsText(file);
}

function uploadToFirebase(data) {

    if (data == null) {
        NegativeAlert(i18next.t('popups.upload_firebase_failed'));
        return;
    }
    if (data['Characters'] == null || data['CharactersBasic'] == null || data['PartyName'] == null) {
        NegativeAlert(i18next.t('popups.upload_firebase_failed'));
        return;
    }

    ConfirmWindowPopup(i18next.t('popups.confirm_firebase_upload'), function () {

        set(ref(fb.db, "Parties/" + session.currentPartyID), data)
            .then(() => console.log("Data replaced successfully!"))
            .catch((error) => console.error("Error updating Firebase:", error));
    });
}

document.getElementById("RemoveCharacterButton").addEventListener("click", function (event) {
    if (character.selectedCharacter == -1)
        return;

    var charName = lastKnownVariables['CharacterName'];
    ConfirmWindowPopup(i18next.t('popups.confirm_remove_character', { charName: charName }), function () {
        var characterToDelete = character.selectedCharacter;
        DeleteAllCharacterImages();
        SelectCharacter(-1);

        const updates = {};
        updates["Parties/" + session.currentPartyID + "/Characters/" + characterToDelete] = null;
        updates["Parties/" + session.currentPartyID + "/CharactersBasic/" + characterToDelete] = null;
        update(ref(fb.db), updates);
        InformationAlert(i18next.t('popups.remove_character_success', { charName: charName }));
    });
});

//Settings
var settingsModal = document.getElementById("SettingsModal");
var settingsTabs = ["Party", "Account", "Help"];
var activeSettingsTab = "Party";

function OpenSettings(tab) {
    document.getElementById("settingsTabButtonParty").style.display = session.validParty ? "" : "none";
    if (tab == "Party" && !session.validParty)
        tab = "Account";
    OpenSettingsTab(tab);
    settingsModal.style.display = "block";
}

function OpenSettingsTab(tab) {
    activeSettingsTab = tab;
    settingsTabs.forEach(element => {
        var isActive = element == tab;
        var tabButton = document.getElementById("settingsTabButton" + element);
        tabButton.classList.toggle("isSelected", isActive);
        tabButton.setAttribute('aria-selected', isActive);
        document.getElementById("settingsTab" + element).style.display = isActive ? "block" : "none";
    });
}

settingsTabs.forEach(element => {
    document.getElementById("settingsTabButton" + element).addEventListener("click", function () {
        OpenSettingsTab(element);
    });
});

document.getElementById("OpenSettingsButton").addEventListener("click", function () {
    OpenSettings(activeSettingsTab);
});

document.querySelectorAll('.OpenUserSettingsButton').forEach(button => {
    button.addEventListener('click', function () {
        OpenSettings("Account");
    });
});

var createCharacterModal = document.getElementById("createCharacterModal");
//Add new character
document.getElementById("AddNewCharacterButton").addEventListener("click", async function (event) {
    if (!session.validParty) {
        NegativeAlert(i18next.t('popups.adding_character_to_not_active_party'));
        return;
    }
    await LoadPresetData();
    SetNewCharacterType("Player");
    createCharacterModal.style.display = "block";
});

document.getElementById("CancelCreateCharacterButton").addEventListener("click", function () {
    createCharacterModal.style.display = "none";
});

document.getElementById("ActuallyCreateCharacterButton").addEventListener("click", function (event) {

    var characterName = document.getElementById('modalCharacterName').textContent;
    var playerName = document.getElementById('modalPlayerName').textContent;

    console.log("characterName: " + characterName + ", playerName: " + playerName);

    if (characterName == "" || playerName == "") {
        NegativeAlert(i18next.t('popups.name_cannot_be_empty_title'));
        return;
    }

    var generatedCharacterInfo = GetGeneratedCharacterInfo();
    var generatedCharacterBasicInfo = GetGeneratedCharacterBasicInfo();

    generatedCharacterBasicInfo['CharacterName'] = characterName;
    generatedCharacterInfo['User'] = playerName;

    createCharacterModal.style.display = "none";

    const updates = {};

    var randomCharacterID = GetUniqueID();

    var petsList = [];
    var keysToRemove = [];

    for (const [itemKey, value] of Object.entries(generatedCharacterInfo['Items'])) {
        if (value['PetStats']) {
            keysToRemove.push(itemKey)

            var newPetBasicInfo = {};
            newPetBasicInfo['CharacterName'] = value['ItemName'];
            petsList.push(value['ItemName']);
            //newPetBasicInfo['CurrentArmor'] = 0;
            //newPetBasicInfo['MaxArmor'] = 0;
            newPetBasicInfo['HD'] = SafeParseInt(value['PetStats']['HD']);
            //newPetBasicInfo['Wounds'] = 0;
            newPetBasicInfo['characterType'] = value['PetStats']['characterType'] ?? "Pet";
            if (value['PetStats']['profession'])
                newPetBasicInfo['HirelingProffesion'] = value['PetStats']['profession'];
            newPetBasicInfo['characterState'] = "Active";
            //newPetBasicInfo['DepletableLightDiceActive'] = 0;
            //newPetBasicInfo['PermanentLightDiceActive'] = 0;
            newPetBasicInfo['CharacterLoyalty'] = randomCharacterID; //Set the pet to be loyal to this character

            var newPetInfo = {};
            newPetInfo['User'] = session.user.displayName ?? "Party";
            //newPetInfo['Gold'] = 0;

            newPetInfo['Stats'] = {};
            newPetInfo['Stats']['DEX'] = SafeParseInt(value['PetStats']['Skill']);
            newPetInfo['Stats']['STR'] = SafeParseInt(value['PetStats']['Skill']);
            newPetInfo['Stats']['WIL'] = SafeParseInt(value['PetStats']['Skill']);
            //newPetInfo['XP'] = 0;

            newPetInfo['Items'] = {};
            for (const [attackName, attackData] of Object.entries(value['PetStats']['Items'] ?? {})) {
                var petAttack = GetDefaultItemClass(attackName);
                petAttack['WeaponValue'] = SafeParseInt(attackData['WeaponValue']);
                petAttack['IsEquipped'] = true;
                newPetInfo['Items'][GetUniqueID()] = petAttack;
            }

            var randomPetID = GetUniqueID();
            updates["Parties/" + session.currentPartyID + "/Characters/" + randomPetID] = newPetInfo;
            updates["Parties/" + session.currentPartyID + "/CharactersBasic/" + randomPetID] = newPetBasicInfo;
        }
    }
    keysToRemove.forEach(element => {
        generatedCharacterInfo['Items'][element] = null;
    });

    updates["Parties/" + session.currentPartyID + "/Characters/" + randomCharacterID] = generatedCharacterInfo;
    updates["Parties/" + session.currentPartyID + "/CharactersBasic/" + randomCharacterID] = generatedCharacterBasicInfo;

    update(ref(fb.db), updates);

    SelectCharacter(randomCharacterID);
    if (petsList.length > 0)
        AddToLog(i18next.t('welcome_message_new_character_with_pets' + (petsList.length > 1 ? "_other" : "_one"), { characterName: generatedCharacterBasicInfo['CharacterName'], petsNames: FormatListToReadable(petsList) }));
    else
        AddToLog(i18next.t('welcome_message_new_character', { characterName: generatedCharacterBasicInfo['CharacterName'] }));
});

function ArcaneBlockTicksChanged() {
    var checkedCount = Array.from(document.querySelectorAll("#ArcaneBlockTicks input[type='checkbox']")).filter(checkbox => checkbox.checked).length;
    UpdateCharacterElement("ArcaneBlocksRemaining", checkedCount);
}

function ArcaneStrikesTicksChanged() {
    var checkedCount = Array.from(document.querySelectorAll("#ArcaneStrikesTicks input[type='checkbox']")).filter(checkbox => checkbox.checked).length;
    UpdateCharacterElement("ArcaneStrikesRemaining", checkedCount);
}

let playerSelectOption = "";
let playerSelectToken = 0;
var playerSelectModal = document.getElementById("playerSelectModal");
const playerSelectTypes = ["Player", "Hireling", "Pet", "Vehicle", "Storage"];

function GetTransferInventoryType(item, inventorySystem) {
    let inventoryType = item['InventoryType'];
    if (inventoryType == null || inventorySystem?.[inventoryType] == null)
        inventoryType = 'backpack';
    return inventoryType;
}

function UpdateCurrentSelectedRadioPlayer() {
    const selectedID = ui.currentSelectedRadioPlayer;
    document.querySelectorAll('#PlayerSelectModal .GiveToRow').forEach(row => {
        row.setAttribute('aria-pressed', row.dataset.characterId == selectedID);
    });

    const confirmButton = document.getElementById('ConfirmPlayerButton');
    if (selectedID == null) {
        confirmButton.disabled = true;
        confirmButton.textContent = i18next.t('give_to.pick_character');
        return;
    }

    const characterName = character.firebaseCharacterBasic[selectedID]?.['CharacterName'] ?? i18next.t('everyone_title');
    confirmButton.disabled = false;
    if (playerSelectOption == "transferItem")
        confirmButton.textContent = i18next.t('transfer_item_to_player_button', { characterName: characterName, itemName: inventory.itemList[inventory.itemIDInspecting]?.['ItemName'] });
    if (playerSelectOption == "transferGold")
        confirmButton.textContent = i18next.t('transfer_gold_to_player_button', { characterName: characterName, goldAmount: toolkitControls.goldAmount.getValue() });
    if (playerSelectOption == "selectNewLoyalty")
        confirmButton.textContent = i18next.t('transfer_loyalty_to_player_button', { characterName: characterName });
}

function CreatePlayerSelectRow(id, name, subText, thumbUrl) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'GiveToRow';
    row.dataset.characterId = id;
    row.setAttribute('aria-pressed', 'false');

    if (thumbUrl !== undefined) {
        const thumb = document.createElement('img');
        thumb.className = 'GiveToThumb';
        thumb.alt = '';
        thumb.addEventListener('error', function () {
            if (thumb.dataset.avatarFailed) return;
            thumb.dataset.avatarFailed = "1";
            thumb.src = "img/DefaultCharImg.png";
        });
        thumb.src = thumbUrl ?? "img/DefaultCharImg.png";
        row.appendChild(thumb);
    }

    const nameElement = document.createElement('span');
    nameElement.className = 'GiveToName';
    nameElement.textContent = name;
    if (subText) {
        const small = document.createElement('small');
        small.textContent = subText;
        nameElement.appendChild(small);
    }

    const infoElement = document.createElement('span');
    infoElement.className = 'GiveToInfo';
    row.append(nameElement, infoElement);

    row.addEventListener('click', function () {
        if (row.disabled) return;
        ui.currentSelectedRadioPlayer = id;
        UpdateCurrentSelectedRadioPlayer();
    });
    return row;
}

function CreatePlayerSelectGroup(title, rows, collapsible = false) {
    const group = document.createElement('div');
    group.className = 'ItemStatGroup';

    const heading = document.createElement('h4');
    heading.textContent = title;
    const count = document.createElement('span');
    count.className = 'GiveToCount';
    count.textContent = rows.length;
    heading.appendChild(count);

    const list = document.createElement('div');
    list.className = 'GiveToList';
    list.append(...rows);
    group.append(heading, list);

    if (collapsible) {
        group.classList.add('GiveToCollapse', 'isFullWidth');
        heading.tabIndex = 0;
        heading.setAttribute('role', 'button');
        heading.setAttribute('aria-expanded', 'false');
        const toggle = () => heading.setAttribute('aria-expanded', group.classList.toggle('isOpen'));
        heading.addEventListener('click', toggle);
        heading.addEventListener('keydown', function (event) {
            if (event.key != 'Enter' && event.key != ' ') return;
            event.preventDefault();
            toggle();
        });
    }
    return group;
}

function SetPlayerSelectSubject(subject) {
    const subjectElement = document.getElementById("PlayerSelectSubject");
    subjectElement.replaceChildren();
    if (subject == null) return;
    const name = document.createElement('span');
    name.className = 'BlueFont';
    name.textContent = subject.name;
    const tag = document.createElement('span');
    tag.className = 'GiveToSubjectTag';
    tag.textContent = subject.tag;
    subjectElement.append(name, tag);
}

async function FillPlayerSelectInfo(rows, token) {
    const hint = document.getElementById("PlayerSelectHint");
    hint.textContent = "";

    if (playerSelectOption == "transferGold") {
        hint.textContent = i18next.t('give_to.you_have_gold', { gold: SafeParseInt(lastKnownVariables['Gold']) });
        await Promise.all([...rows].map(async ([id, row]) => {
            const snapshot = await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + id + '/Gold'));
            if (token != playerSelectToken) return;
            row.querySelector('.GiveToInfo').textContent = i18next.t('price_gp', { price: SafeParseInt(snapshot.val()) });
        }));
        return;
    }

    if (playerSelectOption != "transferItem")
        return;

    const item = inventory.itemList[inventory.itemIDInspecting];
    if (item == null) return;
    const itemSize = SafeParseInt(item['BoxSize']);
    let blockedCount = 0;

    await Promise.all([...rows].map(async ([id, row]) => {
        const snapshot = await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + id + '/InventorySystem'));
        if (token != playerSelectToken) return;

        const info = row.querySelector('.GiveToInfo');
        const inventorySystem = snapshot.val();
        const openSlots = inventorySystem?.[GetTransferInventoryType(item, inventorySystem)]?.OpenInventorySlots;
        const fits = openSlots != null && openSlots >= itemSize;

        if (openSlots == null)
            info.textContent = i18next.t('give_to.unavailable');
        else
            info.textContent = openSlots <= 0 ? i18next.t('give_to.full') : i18next.t('give_to.slots_free', { count: openSlots });

        if (fits) return;
        blockedCount++;
        info.classList.add('isFull');
        if (openSlots != null) {
            const needs = document.createElement('small');
            needs.textContent = i18next.t('give_to.needs_slots', { count: itemSize });
            info.appendChild(needs);
        }
        row.disabled = true;
        if (ui.currentSelectedRadioPlayer == id) {
            ui.currentSelectedRadioPlayer = null;
            UpdateCurrentSelectedRadioPlayer();
        }
    }));

    if (token == playerSelectToken && blockedCount > 0)
        hint.textContent = i18next.t('give_to.cannot_carry', { count: blockedCount });
}

function OpenCharacterSelectScreen(titleText, selectionOption, playerOnlySelection = false, subject = null) {
    playerSelectModal.style.display = "block";
    document.getElementById("PlayerSelectTitle").textContent = titleText;
    SetPlayerSelectSubject(subject);

    ui.currentSelectedRadioPlayer = null;
    playerSelectOption = selectionOption;
    const token = ++playerSelectToken;

    const groupedRows = {};
    const awayRows = [];
    const rows = new Map();

    const sortedCharacters = Object.entries(character.firebaseCharacterBasic).sort(([keyA, a], [keyB, b]) => {
        const orderA = a['ListOrder'] ?? Infinity;
        const orderB = b['ListOrder'] ?? Infinity;
        if (orderA != orderB) return orderA < orderB ? -1 : 1;
        return keyA < keyB ? -1 : 1;
    });

    for (const [id, value] of sortedCharacters) {
        if (id == character.selectedCharacter)
            continue;
        const characterType = value['characterType'] || "Player";
        const characterState = value['characterState'];

        if (characterType != "Player" && playerOnlySelection)
            continue;
        if (characterState === "Dead" || characterState === "Retired")
            continue;
        if (characterType === "Hireling" && value['HirelingProffesion'] == null)
            continue;

        const subText = characterType === "Hireling" ? i18next.t("profession_" + value['HirelingProffesion'].toLowerCase() + "_title") : "";
        const row = CreatePlayerSelectRow(id, value['CharacterName'], subText, GetCharacterImageURL(value));
        rows.set(id, row);

        if (characterState === "Away")
            awayRows.push(row);
        else
            (groupedRows[characterType] ??= []).push(row);
    }

    const characterContainer = document.getElementById("PlayerSelectModal");
    characterContainer.replaceChildren();

    for (const type of playerSelectTypes) {
        if (groupedRows[type] == null) continue;
        characterContainer.appendChild(CreatePlayerSelectGroup(i18next.t("type_" + type.toLowerCase() + "_title", { count: groupedRows[type].length }), groupedRows[type]));
    }

    if (playerOnlySelection)
        characterContainer.appendChild(CreatePlayerSelectGroup(i18next.t("type_other_title", { count: 1 }), [CreatePlayerSelectRow("Everyone", i18next.t('everyone_title'))]));

    if (awayRows.length > 0)
        characterContainer.appendChild(CreatePlayerSelectGroup(i18next.t('status_away'), awayRows, true));

    UpdateCurrentSelectedRadioPlayer();
    FillPlayerSelectInfo(rows, token);
}

document.getElementById("ConfirmPlayerButton").addEventListener("click", async function (event) {
    if (ui.currentSelectedRadioPlayer != null) {
        var tradingPlayerID = ui.currentSelectedRadioPlayer;
        var oldOwnerCharacterName = lastKnownVariables['CharacterName'];
        var newOwnerCharacterName = character.firebaseCharacterBasic[tradingPlayerID] == null ? i18next.t('everyone_title') : character.firebaseCharacterBasic[tradingPlayerID]['CharacterName'];
        //Item transfer
        if (inventory.itemIDInspecting != -1 && playerSelectOption == 'transferItem') {

            inspectItemModal.style.display = "none";
            var tempItem = inventory.itemList[inventory.itemIDInspecting];
            var itemIDToRemove = inventory.itemIDInspecting;

            get(ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + tradingPlayerID + "/InventorySystem")).then((snapshot) => {
                var tradingPlayerOpenInventorySlots = snapshot.val();
                var inventoryTypeToCheck = GetTransferInventoryType(tempItem, tradingPlayerOpenInventorySlots);

                if (tradingPlayerOpenInventorySlots?.[inventoryTypeToCheck] == null) {
                    NegativeAlert(i18next.t('popups.cannot_trade'));
                    return;
                }

                var newInventorysize = tradingPlayerOpenInventorySlots[inventoryTypeToCheck].OpenInventorySlots - SafeParseInt(tempItem['BoxSize']);
                if (newInventorysize >= 0) {
                    AddToLog(i18next.t('popups.trade_successful', { oldOwnerCharacterName: oldOwnerCharacterName, itemName: tempItem['ItemName'], newOwnerCharacterName: newOwnerCharacterName }));

                    //Add item to trading player, they may have this item already but we're just letting the fallback combiner handle this
                    tempItem['InventoryType'] = inventoryTypeToCheck;
                    set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + tradingPlayerID + "/Items/" + GetUniqueID()), tempItem);

                    //Also update their inventory space left premature
                    set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + tradingPlayerID + "/InventorySystem/" + inventoryTypeToCheck + "/OpenInventorySlots"), newInventorysize);

                    //Remove item from giving player
                    RemoveItem(itemIDToRemove);
                }
                else
                    NegativeAlert(i18next.t('popups.trader_not_enough_space', { newOwnerCharacterName: newOwnerCharacterName }));
            });
            CloseConfirmPlayerMenu();
        }

        //Gold transfer
        if (playerSelectOption == 'transferGold') {
            var goldSpendAmount = toolkitControls.goldAmount.getValue();
            if (goldSpendAmount > 0) {
                var newGoldAmount = lastKnownVariables['Gold'] - goldSpendAmount;
                SetStatistic("GivenGold", goldSpendAmount);
                UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));
                set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + tradingPlayerID + "/Gold"), increment(goldSpendAmount));
                AddToLog(i18next.t('popups.give_gold_success', { oldOwnerCharacterName: oldOwnerCharacterName, goldSpendAmount: goldSpendAmount, newOwnerCharacterName: newOwnerCharacterName }));
                CloseConfirmPlayerMenu();
                ResetGoldPage();
            }
        }

        //Select new loyalty
        if (playerSelectOption == 'selectNewLoyalty') {
            var newLoyalty = ui.currentSelectedRadioPlayer;
            if (lastKnownVariables['CharacterType'] == "Vehicle" || lastKnownVariables['CharacterType'] == "Storage")
                AddToLog(i18next.t('character_new_owner', { characterName: lastKnownVariables['CharacterName'], newUser: newLoyalty == -1 ? i18next.t('everyone_title') : newOwnerCharacterName }));
            else
                AddToLog(i18next.t('character_new_loyalty', { characterName: lastKnownVariables['CharacterName'], newUser: newLoyalty == -1 ? i18next.t('everyone_title') : newOwnerCharacterName }));
            UpdateCharacterElement("CharacterLoyalty", newLoyalty, true);
            CloseConfirmPlayerMenu();
        }
    }
    else
        NegativeAlert(i18next.t('popups.no_character_selected'));
});

function CloseConfirmPlayerMenu() {
    playerSelectModal.style.display = "none";
    ui.currentSelectedRadioPlayer = -1;
    playerSelectOption = "";
    playerSelectToken++;
}

document.getElementById("PlayerSelectCancel").addEventListener("click", CloseConfirmPlayerMenu);

document.getElementById("transferGoldButton").addEventListener("click", function (event) {
    var goldSpendAmount = toolkitControls.goldAmount.getValue();
    if (goldSpendAmount < 1)
        return;
    if ((lastKnownVariables['Gold'] - goldSpendAmount < 0)) {
        NegativeAlert(i18next.t('spend_gold_failed'));
        return;
    }
    OpenCharacterSelectScreen(i18next.t('give_to.title'), "transferGold", false, { name: goldSpendAmount, tag: i18next.t('give_to.gold_tag') });
});

document.getElementById("MoveItemButton").addEventListener("click", function (event) {
    var item = inventory.itemList[inventory.itemIDInspecting];
    var itemSize = SafeParseInt(item['BoxSize']);
    OpenCharacterSelectScreen(i18next.t('give_to.title'), "transferItem", false, { name: item['ItemName'], tag: i18next.t('give_to.slots_tag', { count: itemSize }) });
});

document.getElementById("ConvertItem").addEventListener("click", function (event) {
    var convertedItem = inventory.itemList[inventory.itemIDInspecting];
    convertedItem.ItemName = i18next.t('preset_items.converted_supply_name');
    convertedItem.ExtraInfo = i18next.t('preset_items.converted_supply_info');
    delete convertedItem.SpecialItemTag;
    SetStatistic("SuppliesUsed", 1);
    UpdateCharacterElement("Items/" + inventory.itemIDInspecting, convertedItem);
    InspectItem(inventory.itemIDInspecting);
});

document.getElementById("AddSpellButton").addEventListener("click", function (event) {

    if (inventory.itemIDInspecting == -1)
        return;

    if (inventory.itemList[inventory.itemIDInspecting]['Spells'] == null)
        inventory.itemList[inventory.itemIDInspecting]['Spells'] = {};

    var newSpell = {};
    newSpell["SpellName"] = i18next.t('spell_name_title');
    newSpell["SpellEffect"] = i18next.t('spell_effect_title');
    newSpell["SpellLevel"] = 0;
    var spellID = GetUniqueID();
    inventory.itemList[inventory.itemIDInspecting]['Spells'][spellID] = newSpell;
    RebuildItemSpellList();
    EditSpellButton(spellID);
});

//Spell mode toggle
function SetSpellMode(spellMode) {
    var item = inventory.itemList[inventory.itemIDInspecting];
    if (item == null)
        return;
    if (spellMode == null)
        delete item['SpellMode'];
    else
        item['SpellMode'] = spellMode;
    RebuildItemSpellList();
}
document.getElementById("SpellModeNone").addEventListener("click", () => SetSpellMode(null));
document.getElementById("SpellsEnabledSwitch").addEventListener("click", function () {
    var item = inventory.itemList[inventory.itemIDInspecting];
    if (item == null)
        return;
    item['SpellsEnabled'] = !ItemSpellsEnabled(item);
    RebuildItemSpellList();
});
document.getElementById("SpellModeScroll").addEventListener("click", () => SetSpellMode("scroll"));
document.getElementById("SpellModeSpellbook").addEventListener("click", () => SetSpellMode("spellbook"));

function GetSpellCastBlock(item, spell) {
    var spellMode = item['SpellMode'];
    if (spellMode != "scroll" && spellMode != "spellbook")
        return i18next.t('spell_cast_blocked_mode');
    var spellLevel = SafeParseInt(spell['SpellLevel']);
    if (spellLevel > 0 && GetSpellPower(lastKnownVariables['Stats']?.['WIL']) < spellLevel)
        return i18next.t('spell_cast_blocked_level');
    return null;
}

function AddSpellToInspectItem(item, spell, spellID, slotNumber) {
    var spellMode = item['SpellMode'];
    var capacity = spellModeCapacity[spellMode];

    var slot = document.createElement("div");
    slot.className = "SpellItemSlot" + (capacity != null && slotNumber > capacity ? " OverCapacity" : "");

    var slotHeader = document.createElement("div");
    slotHeader.className = "SpellSlotHeader";
    slot.appendChild(slotHeader);

    var slotLabel = document.createElement("p");
    slotLabel.className = "SpellSlotLabel";
    slotLabel.textContent = i18next.t('spell_slot_label', { number: slotNumber }) + (capacity != null ? " / " + capacity : "");

    var spellTitle = document.createElement("p");
    spellTitle.className = "BlueFont SpellSlotName";
    spellTitle.textContent = spell['SpellName'];
    var spellLevel = SafeParseInt(spell['SpellLevel']);
    if (spellLevel > 0) {
        var levelBadge = document.createElement("span");
        levelBadge.className = "SpellLevelBadge";
        levelBadge.textContent = i18next.t('short_words.level_condensed') + " " + spellLevel;
        spellTitle.appendChild(levelBadge);
    }
    slotHeader.appendChild(spellTitle);
    slotHeader.appendChild(slotLabel);

    var spellEffect = document.createElement("p");
    spellEffect.className = "BlueFont SpellSlotEffect";
    AppendSpellEffect(spellEffect, spell['SpellEffect'] ?? "", lastKnownVariables['Stats']?.['WIL']);
    slot.appendChild(spellEffect);

    var buttons = document.createElement("div");
    buttons.className = "SpellSlotButtons";
    slot.appendChild(buttons);

    var editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "SpellEditButton";
    editButton.textContent = i18next.t('spell_edit_button');
    editButton.addEventListener("click", () => EditSpellButton(spellID));
    buttons.appendChild(editButton);

    var removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "SpellEditButton SpellRemoveButton";
    removeButton.textContent = i18next.t('spell_remove_button');
    removeButton.addEventListener("click", () => RemoveSpellFromItem(spellID));
    buttons.appendChild(removeButton);

    var castButton = document.createElement("button");
    castButton.type = "button";
    castButton.className = "SpellCastButton";
    castButton.textContent = i18next.t(spellMode == "spellbook" ? 'spell_roll_to_cast_button' : 'spell_cast_button');
    var castBlock = GetSpellCastBlock(item, spell);
    castButton.disabled = castBlock != null;
    castButton.title = castBlock ?? "";
    castButton.addEventListener("click", () => CastSpellFromItem(spellID));
    buttons.appendChild(castButton);

    document.getElementById('SpellsOnItemList').insertBefore(slot, document.getElementById('AddSpellButton'));
}

function CastSpellFromItem(spellID) {
    var itemID = inventory.itemIDInspecting;
    var item = inventory.itemList[itemID];
    var spell = item?.['Spells']?.[spellID];
    if (spell == null || GetSpellCastBlock(item, spell) != null)
        return;

    var spellName = spell['SpellName'];
    if (item['SpellMode'] == "spellbook") {
        SaveItem();
        StartSpellCheck(spellName, false);
        return;
    }

    var itemName = item['ItemName'];
    var scrollNeedsCheck = GetTraitTriggerKey('scroll_check_trigger') != null;
    if (!scrollNeedsCheck)
        AddToLog(i18next.t('popups.spell_cast_scroll', { characterName: lastKnownVariables['CharacterName'], spellName, itemName }));
    PanelConfirm(i18next.t('popups.spell_cast_scroll_destroy_explain', { itemName }), {
        title: i18next.t('popups.spell_cast_scroll_destroy_title'),
        confirmText: i18next.t('popups.spell_cast_scroll_destroy_button'),
        cancelText: i18next.t('popups.spell_cast_scroll_keep_button')
    }).then((isConfirmed) => {
        if (isConfirmed && inventory.itemList[itemID] != null) {
            if (inventory.itemIDInspecting == itemID)
                inspectItemModal.style.display = "none";
            RemoveItem(itemID);
            AddToLog(i18next.t('popups.destroy_item_success', { characterName: lastKnownVariables['CharacterName'], itemName }));
        }
        if (scrollNeedsCheck)
            StartSpellCheck(spellName, true);
    });
}

function StartSpellCheck(spellName, fromScroll) {
    currentSkillCheck = "WIL";
    ui.currentSkillCheckIsSpell = true;
    ui.currentSpellIsScroll = fromScroll;
    ui.currentSkillCheckIsOpposed = false;
    ui.currentSpellName = spellName;
    SkillCheckStart(0, 0);
}

var spellInspecting = -1;
function EditSpellButton(spellKey) {
    if (inventory.itemList[inventory.itemIDInspecting]['Spells'][spellKey] == null)
        return;
    editSpellModal.style.display = "block";
    spellInspecting = spellKey;

    document.getElementById("inspectSpellName").textContent = inventory.itemList[inventory.itemIDInspecting]['Spells'][spellKey]['SpellName'];
    document.getElementById("inspectSpellEffect").textContent = inventory.itemList[inventory.itemIDInspecting]['Spells'][spellKey]['SpellEffect'];
    document.getElementById("inspectSpellLevel").textContent = SafeParseInt(inventory.itemList[inventory.itemIDInspecting]['Spells'][spellKey]['SpellLevel']);
}

var traitInspecting = -1;
function EditTraitButton(traitKey) {
    if (character.selecterCharTraitList[traitKey] == null)
        return;
    ui.madeTraitModChanges = false;
    traitInspecting = traitKey;
    editTraitModal.style.display = "block";
    document.getElementById("inspectTraitName").textContent = character.selecterCharTraitList[traitKey]['TraitName'];
    document.getElementById("inspectTraitEffect").textContent = character.selecterCharTraitList[traitKey]['TraitEffect'];

    //Reset all the 0 first

    traitModifiers.forEach(mod => {
        const signEl = document.getElementById(`${mod}_sign`);
        const valueEl = document.getElementById(`${mod}_value`);
        if (signEl && valueEl) {
            signEl.value = "-";
            valueEl.value = "0";
            TraitModifierChanged(mod, signEl.value, valueEl.value);
        }
    });

    ui.currentTraitModifiers = {};
    if (character.selecterCharTraitList[traitKey]['TraitModifiers'] != null)
        for (const [key, value] of Object.entries(character.selecterCharTraitList[traitKey]['TraitModifiers'])) {
            const signEl = document.getElementById(`${key}_sign`);
            const valueEl = document.getElementById(`${key}_value`);
            if (signEl && valueEl) {
                signEl.value = value['sign'];
                valueEl.value = value['value'];
                TraitModifierChanged(key, value['sign'], value['value']);
            }
        }

    document.getElementById('death_save_xp_trigger').checked = false;
    document.getElementById('combine_buffs_trigger').checked = false;
    document.getElementById('no_lightdice_check_trigger').checked = false;
    document.getElementById('lone_wolf_trigger').checked = false;
    document.getElementById('scroll_check_trigger').checked = false;
    if (character.selecterCharTraitList[traitKey]['TraitTriggers'] != null) {
        document.getElementById('death_save_xp_trigger').checked = SafeParseBool(character.selecterCharTraitList[traitKey]['TraitTriggers']['death_save_xp_trigger']);
        document.getElementById('combine_buffs_trigger').checked = SafeParseBool(character.selecterCharTraitList[traitKey]['TraitTriggers']['combine_buffs_trigger']);
        document.getElementById('no_lightdice_check_trigger').checked = SafeParseBool(character.selecterCharTraitList[traitKey]['TraitTriggers']['no_lightdice_check_trigger']);
        document.getElementById('lone_wolf_trigger').checked = SafeParseBool(character.selecterCharTraitList[traitKey]['TraitTriggers']['lone_wolf_trigger']);
        document.getElementById('scroll_check_trigger').checked = SafeParseBool(character.selecterCharTraitList[traitKey]['TraitTriggers']['scroll_check_trigger']);
    }
}
document.getElementById('death_save_xp_trigger').addEventListener("change", function () { ui.madeTraitModChanges = true; });
document.getElementById('lone_wolf_trigger').addEventListener("change", function () { ui.madeTraitModChanges = true; });
document.getElementById('scroll_check_trigger').addEventListener("change", function () { ui.madeTraitModChanges = true; });
document.getElementById('combine_buffs_trigger').addEventListener("change", function () { ui.madeTraitModChanges = true; });
document.getElementById('no_lightdice_check_trigger').addEventListener("change", function () { ui.madeTraitModChanges = true; });

document.getElementById("RemoveTraitButton").addEventListener("click", function (event) {
    if (traitInspecting == -1)
        return;
    if (character.selecterCharTraitList[traitInspecting] == null)
        return;
    ConfirmWindowPopup(i18next.t('popups.remove_trait_confirm', { traitName: character.selecterCharTraitList[traitInspecting]['TraitName'] }), function () {
        AddToLog(i18next.t('popups.remove_trait_success', { characterName: lastKnownVariables['CharacterName'], traitName: character.selecterCharTraitList[traitInspecting]['TraitName'] }));
        RemoveCharacterElement("Traits/" + traitInspecting);
        SyncLightDiceExemption();
        editTraitModal.style.display = "none";
    });
});

function SyncLightDiceExemption() {
    if ((GetTraitTriggerKey('no_lightdice_check_trigger') != null))
        UpdateCharacterElement('exemptFromLightDice', true, true);
    else
        RemoveCharacterElement('exemptFromLightDice', true);
}

//Adds a new spell to the spell list and updates in database
function AddTrait(traitToAdd, inspectAfter = false) {
    var newTraitID = GetUniqueID();
    character.selecterCharTraitList[newTraitID] = traitToAdd;
    UpdateCharacterElement("Traits/" + newTraitID, traitToAdd);
    SyncLightDiceExemption();
    if (inspectAfter)
        EditTraitButton(newTraitID);
    else {
        AddToLog(i18next.t('popups.character_new_trait', { characterName: lastKnownVariables['CharacterName'], traitName: character.selecterCharTraitList[traitInspecting]['TraitName'] }));
    }
}

function RemoveSpellFromItem(spellID) {
    var spells = inventory.itemList[inventory.itemIDInspecting]?.['Spells'];
    if (spells?.[spellID] == null)
        return;
    ConfirmWindowPopup(i18next.t("popups.remove_spell_confirm", { spellName: spells[spellID]['SpellName'] }), function () {
        delete spells[spellID];
        RebuildItemSpellList();
    });
}

function SaveEdittedSpell() {
    if (spellInspecting == -1)
        return;
    if (inventory.itemList[inventory.itemIDInspecting] == null)
        return;
    if (inventory.itemList[inventory.itemIDInspecting]['Spells'] == null)
        return;
    if (inventory.itemList[inventory.itemIDInspecting]['Spells'][spellInspecting] == null)
        return;

    var spellName = LimitStringLength(document.getElementById("inspectSpellName").textContent, 250);
    if (spellName == null || spellName == "")
        return;
    var spellEffect = LimitStringLength(document.getElementById("inspectSpellEffect").textContent, 500);
    if (spellEffect == null || spellEffect == "")
        return;

    inventory.itemList[inventory.itemIDInspecting]['Spells'][spellInspecting]['SpellName'] = spellName;
    inventory.itemList[inventory.itemIDInspecting]['Spells'][spellInspecting]['SpellEffect'] = spellEffect;
    var spellLevel = SafeParseInt(document.getElementById("inspectSpellLevel").textContent);
    inventory.itemList[inventory.itemIDInspecting]['Spells'][spellInspecting]['SpellLevel'] = spellLevel

    var spellMode = inventory.itemList[inventory.itemIDInspecting]['SpellMode'];
    if (spellLevel > 0 && (spellMode == "scroll" || spellMode == "spellbook"))
        AskSpellWritingCost(spellLevel, spellName, inventory.itemList[inventory.itemIDInspecting]['ItemName'], spellMode);
    spellInspecting = -1;
    RebuildItemSpellList();
}

//Price follows the spell mode
function AskSpellWritingCost(spellLevel, spellName, spellHoldingItem, spellMode) {
    var isScroll = spellMode == "scroll";
    var defaultCost = defaultValues[isScroll ? 'write_scroll' : 'write_down_spells'];
    var costMod = GetTraitModifier(isScroll ? 'write_scroll_mod' : 'write_down_spells_mod');
    var spellCost = spellLevel * Math.max(0, defaultCost + costMod['Result']);
    var gold = SafeParseInt(lastKnownVariables['Gold']);

    var explainText = i18next.t(isScroll ? 'popups.spell_cost_explain_scroll' : 'popups.spell_cost_explain_spellbook', { spellCost, gold });
    if (costMod['Result'] != 0)
        explainText += " " + i18next.t('trait_modifier.modified_explain', { defaultValue: defaultCost, traitName: costMod['TraitName'] });

    PanelConfirm(explainText, {
        title: i18next.t('popups.spell_cost_title'),
        confirmText: i18next.t(isScroll ? 'popups.spell_cost_scroll_button' : 'popups.spell_cost_spellbook_button', { spellCost }),
        cancelText: i18next.t('popups.spell_cost_free_button'),
        confirmDisabled: gold < spellCost
    }).then((isConfirmed) => {
        if (!isConfirmed || spellCost <= 0)
            return;
        UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] - spellCost));
        SetStatistic("SpendOnSpells", spellCost);
        InformationAlert(i18next.t('popups.spell_cost_success', { characterName: lastKnownVariables['CharacterName'], spellCost, spellName, spellHoldingItem }));
    });
}

function SavePresetTrait(characterTraitReference) {
    var traitEffect = i18next.t('character_generation.character_traits.trait_' + characterTraitReference + '_description');
    var traitName = i18next.t('character_generation.character_traits.trait_' + characterTraitReference + '_title');
    document.getElementById("inspectTraitName").textContent = traitName;
    document.getElementById("inspectTraitEffect").textContent = traitEffect;

    ui.currentTraitModifiers = {};

    if (presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitModifiers'] != null) {
        console.log("Add " + presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitModifiers']);
        ui.currentTraitModifiers = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitModifiers'];
    }

    if (presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers'] != null) {
        // add databaseCharacterGenerator['TraitList'][newPresetTraitIndex]['TraitTriggers']
        console.log("Add " + presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']);
        document.getElementById('death_save_xp_trigger').checked = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']['death_save_xp_trigger'] != null;
        document.getElementById('combine_buffs_trigger').checked = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']['combine_buffs_trigger'] != null;
        document.getElementById('no_lightdice_check_trigger').checked = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']['no_lightdice_check_trigger'] != null;
        document.getElementById('lone_wolf_trigger').checked = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']['lone_wolf_trigger'] != null;
        document.getElementById('scroll_check_trigger').checked = presets.databaseCharacterGenerator['TraitList'][characterTraitReference]['TraitTriggers']['scroll_check_trigger'] != null;
    }

    ui.madeTraitModChanges = true;
    SaveEdittedTrait();
    editTraitModal.style.display = "none";
}

function GetTraitModifier(modifier) {
    var totalNumber = 0;
    var resultDict = {};
    resultDict['TraitName'] = "";
    for (const [key, value] of Object.entries(character.selecterCharTraitList)) {
        if (!value['TraitModifiers'])
            continue;
        var asd = value['TraitModifiers'][modifier];
        if (asd) {
            //Add or subtract numbers from the total result
            if (asd['sign'] == "-")
                totalNumber -= isValidInt(asd['value']) ? SafeParseInt(asd['value']) : d20.roll(asd['value']);
            else
                totalNumber += isValidInt(asd['value']) ? SafeParseInt(asd['value']) : d20.roll(asd['value']);
            if (resultDict['TraitName'] != "")
                resultDict['TraitName'] += " & " + value['TraitName'];
            else
                resultDict['TraitName'] = value['TraitName'];
        }
    }
    resultDict['Result'] = SafeParseInt(totalNumber, -999999999, 999999999);
    return resultDict;
}

function SaveEdittedTrait() {
    if (traitInspecting == -1)
        return;
    if (character.selecterCharTraitList[traitInspecting] == null)
        return;

    var traitName = LimitStringLength(document.getElementById("inspectTraitName").textContent, 250);
    if (traitName == null || traitName == "")
        return;
    var traitEffect = LimitStringLength(document.getElementById("inspectTraitEffect").textContent, 500);
    if (traitEffect == null || traitEffect == "")
        return;

    var hasChanges = false;

    if (traitName != character.selecterCharTraitList[traitInspecting]['TraitName']) {
        character.selecterCharTraitList[traitInspecting]['TraitName'] = traitName;
        hasChanges = true;
    }
    if (traitEffect != character.selecterCharTraitList[traitInspecting]['TraitEffect']) {
        character.selecterCharTraitList[traitInspecting]['TraitEffect'] = traitEffect;
        hasChanges = true;
    }
    if (ui.madeTraitModChanges) {
        character.selecterCharTraitList[traitInspecting]['TraitModifiers'] = ui.currentTraitModifiers;
        hasChanges = true;
    }
    var previousTriggers = JSON.stringify(character.selecterCharTraitList[traitInspecting]['TraitTriggers'] ?? {});
    character.selecterCharTraitList[traitInspecting]['TraitTriggers'] = {};
    if (document.getElementById('death_save_xp_trigger').checked)
        character.selecterCharTraitList[traitInspecting]['TraitTriggers']['death_save_xp_trigger'] = true;
    if (document.getElementById('combine_buffs_trigger').checked)
        character.selecterCharTraitList[traitInspecting]['TraitTriggers']['combine_buffs_trigger'] = true;
    if (document.getElementById('no_lightdice_check_trigger').checked)
        character.selecterCharTraitList[traitInspecting]['TraitTriggers']['no_lightdice_check_trigger'] = true;
    if (document.getElementById('lone_wolf_trigger').checked)
        character.selecterCharTraitList[traitInspecting]['TraitTriggers']['lone_wolf_trigger'] = true;
    if (document.getElementById('scroll_check_trigger').checked)
        character.selecterCharTraitList[traitInspecting]['TraitTriggers']['scroll_check_trigger'] = true;
    if (JSON.stringify(character.selecterCharTraitList[traitInspecting]['TraitTriggers']) != previousTriggers)
        hasChanges = true;

    if (hasChanges) {
        AddToLog(i18next.t('popups.trait_updated_title', { characterName: lastKnownVariables['CharacterName'], traitName: character.selecterCharTraitList[traitInspecting]['TraitName'] }));
        UpdateCharacterElement("Traits/" + traitInspecting, character.selecterCharTraitList[traitInspecting]);
    }

    traitInspecting = -1;
    SyncLightDiceExemption();
    if (ui.madeTraitModChanges)
        SelectCharacter(character.selectedCharacter);
}

function SetRoomNameAndReload(_newRoomName) {
    if ('URLSearchParams' in window) {
        var searchParams = new URLSearchParams(window.location.search);
        searchParams.set("partyID", _newRoomName);
        window.location.search = searchParams.toString();
    }
}

//This rebuilds the list of preset spells
function UpdatePresetTraitList() {
    //Add all preset items to the search list
    var ul = document.getElementById("searchTraitList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (const [key, value] of Object.entries(presets.databaseCharacterGenerator['TraitList'])) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var traitEffect = i18next.t('character_generation.character_traits.trait_' + key + '_description');
        var traitName = i18next.t('character_generation.character_traits.trait_' + key + '_title');
        var traitType = i18next.t('trait_type.' + presets.databaseCharacterGenerator['TraitList'][key]['type']);
        //Trait name, effect and type
        const traitRow = li.appendChild(document.createElement("a"));
        traitRow.appendChild(CreateElement("div", "SearchRowWide")).appendChild(CreateElement("b", "BoldTitle", traitName));
        traitRow.appendChild(CreateElement("div", "SearchRowWide", traitEffect ?? "-"));
        traitRow.appendChild(CreateElement("div", "SearchRowNarrow", traitType ?? "-"));

        li.addEventListener("click", function (event) {
            SavePresetTrait(key);
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    UpdateSearchListItems();
}

function GetSpellPower(currentWil) {
    var spellPower = Math.ceil(SafeParseInt(currentWil) * .5);
    spellPower += GetTraitModifier('magic_number_mod')['Result'];
    return spellPower;
}

function AppendSpellEffect(parent, stringToConvert, currentWil) {
    var convertedWil = GetSpellPower(currentWil);
    String(stringToConvert ?? "").split('$').forEach((part, index) => {
        if (index > 0)
            parent.appendChild(CreateElement("i", "", "X(" + convertedWil + ")"));
        AppendMultilineText(parent, part);
    });
}

function AppendItemEffect(parent, iconClass, value, trailingSpace = true) {
    const effect = parent.appendChild(CreateElement("i", iconClass, " " + value));
    effect.setAttribute("aria-hidden", "true");
    if (trailingSpace)
        parent.append(" ");
}

document.getElementById("createNewItemButton").addEventListener("click", function (event) {

    var emptyItem = {};
    emptyItem['ItemName'] = i18next.t('custom_item_title');
    emptyItem['ExtraInfo'] = "";
    emptyItem['BoxSize'] = 1;
    emptyItem['IsBroken'] = false;
    emptyItem['WeaponValue'] = 0;
    emptyItem['ArmorValue'] = 0;
    emptyItem['DamageReduction'] = 0;
    emptyItem['DepletableLightDice'] = 0;
    emptyItem['PermanentLightDice'] = 0;
    emptyItem['ArcaneBlocks'] = 0;
    emptyItem['ArcaneStrikes'] = 0;
    emptyItem['IsMagical'] = false;
    emptyItem['IsEquipped'] = false;
    AddItemPopup(emptyItem, true);
    //AddItem(emptyItem, 1, false, true, true);
});

function AddCategoryButton(categoryName) {
    allItemPresetCategories.push(categoryName);
    var newButton = document.createElement("button");
    newButton.type = "button";
    newButton.id = "SelectPresetItemCategory_" + categoryName;
    newButton.textContent = i18next.t('item_category_' + categoryName);
    newButton.addEventListener("click", function (event) {
        SelectPresetItemCategory(categoryName);
    });
    document.getElementById('ItemSearchCategoryButtons').appendChild(newButton);
}

var presetItemCategoriesActive = [];
var allItemPresetCategories = [];
function SelectPresetItemCategory(categoryName) {
    if (categoryName == "all") {
        presetItemCategoriesActive = ["all"];
    }
    else {
        // Remove "all" if it exists
        presetItemCategoriesActive = presetItemCategoriesActive.filter(c => c !== "all");

        // Toggle category
        if (presetItemCategoriesActive.includes(categoryName)) {
            presetItemCategoriesActive = presetItemCategoriesActive.filter(c => c !== categoryName);
        } else {
            presetItemCategoriesActive.push(categoryName);
        }
    }
    if (presetItemCategoriesActive.length <= 0)
        presetItemCategoriesActive = ["all"];

    allItemPresetCategories.forEach(element => {
        document.getElementById('SelectPresetItemCategory_' + element).setAttribute('aria-pressed', presetItemCategoriesActive.includes(element));
    });

    UpdateSearchListItems();
}

//Filter the preset item table on search text and categories
function UpdateSearchListItems() {
    var filter = document.getElementById('searchItemInput').value.toUpperCase();
    var showAll = presetItemCategoriesActive.includes("all");
    var shownCount = 0;
    document.querySelectorAll('#searchItemList .ItemTableRow').forEach(row => {
        var visible = row.dataset.name.toUpperCase().includes(filter)
            && (showAll || presetItemCategoriesActive.includes(row.dataset.presetcategory));
        row.style.display = visible ? "" : "none";
        if (visible)
            shownCount++;
    });
    document.getElementById('presetItemCount').textContent = i18next.t('item_count', { count: shownCount });
}

//This rebuilds the list of preset items
function UpdatePresetItemList() {

    //Add all preset items to the table
    var list = document.getElementById("searchItemList");
    list.innerHTML = "";

    var presetRows = {};

    for (const [presetItemKey, presetItemData] of Object.entries(presets.databasePresetItems)) {

        if (presetItemData.table != "shop")
            continue;

        let presetItem = GetPresetItemByKey(presetItemKey);

        var row = document.createElement("div");
        row.className = "ItemTableRow";
        row.dataset.name = presetItem.ItemName;
        row.dataset.presetcategory = presetItemData.category;

        var nameCell = document.createElement("b");
        nameCell.textContent = presetItem.ItemName;

        var effectCell = document.createElement("span");
        effectCell.className = "ItemTableEffect";
        SetMultilineText(effectCell, presetItem['ExtraInfo'] ? presetItem['ExtraInfo'] : "—");

        var itemSize = SafeParseInt(presetItem.BoxSize);
        if (itemSize <= 0) itemSize = 1;
        var sizeCell = document.createElement("b");
        sizeCell.className = "ItemTableNumber";
        sizeCell.textContent = itemSize;

        var priceCell = document.createElement("b");
        priceCell.className = "ItemTableNumber";
        priceCell.textContent = i18next.t('price_gp', { price: SafeParseInt(presetItem.ItemValue) });

        var addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "BlockButton isSmall";
        addButton.textContent = i18next.t('short_words.add');
        addButton.addEventListener("click", function (event) {
            if (presetItemKey == "spellbook")
                NewSpellbookPopup(presetItem);
            else
                AddItemPopup(presetItem, false);
        });

        row.append(nameCell, effectCell, sizeCell, priceCell, addButton);
        presetRows[presetItem.ItemName] = row;
    }

    // Add them alphabetically
    Object.keys(presetRows).sort((a, b) => a.localeCompare(b)).forEach(name => list.appendChild(presetRows[name]));

    //Setup preset item categories
    allItemPresetCategories = [];
    document.getElementById('ItemSearchCategoryButtons').innerHTML = "";
    AddCategoryButton("all");
    AddCategoryButton("tool");
    AddCategoryButton("weapon");
    AddCategoryButton("armor");
    AddCategoryButton("consumable");
    AddCategoryButton("magic");
    AddCategoryButton("oddity");
    SelectPresetItemCategory("all");
}

//New spellbook options
async function NewSpellbookPopup(presetItem) {
    const form = await PanelForm({
        title: i18next.t('popups.generate_spellbook_title'),
        fields: [
            { key: 'randomSpells', label: i18next.t('popups.generate_spellbook_spells'), type: 'toggle', value: true },
            { key: 'quirk', label: i18next.t('popups.generate_spellbook_quirk'), type: 'toggle', value: false }
        ]
    });
    if (!form)
        return;
    var spellBook = form.randomSpells ? GenerateRandomSpellbook() : Object.assign({}, presetItem);
    if (form.quirk)
        AddSpellbookQuirk(spellBook);
    AddItemPopup(spellBook, false);
}

document.getElementById('searchItemInput').addEventListener("input", function (event) {
    UpdateSearchListItems();
});

async function AddItemPopup(presetItem, isCustomItem) {
    var amount = 1;
    var slots = SafeParseInt(presetItem.BoxSize, intItemStatLimits.BoxSize.min, intItemStatLimits.BoxSize.max);
    var suggestedPrice = SafeParseInt(presetItem.ItemValue, 0, 9999);
    var price = suggestedPrice;
    var payment = 'free';
    var itemName = isCustomItem ? '' : presetItem.ItemName;
    var inventoryType = inventory.InventorySystem[inventory.currentOpenInventory] != null ? inventory.currentOpenInventory : 'backpack';
    var suppliesOwned = CountSpecialItems("supply");

    const { isConfirmed } = await PanelPopup({
        title: isCustomItem ? i18next.t('new_item_group') : presetItem.ItemName,
        confirmText: i18next.t('short_words.add'),
        cancelText: i18next.t('short_words.cancel'),
        build: (body, popup) => {
            //Name or effect
            if (isCustomItem) {
                const nameInput = document.createElement('input');
                nameInput.type = 'text';
                nameInput.className = 'PanelPopupInput';
                nameInput.placeholder = i18next.t('custom_item_title');
                nameInput.addEventListener('input', () => { itemName = nameInput.value.trim(); UpdateUI(); });
                AddPopupRow(body, i18next.t('item_name_title')).append(nameInput);
                setTimeout(() => nameInput.focus());
            }
            else if (presetItem.ExtraInfo)
                SetMultilineText(AddPopupText(body, 'isEffect'), presetItem.ExtraInfo);

            //Amount and slots
            CreateStepper(AddPopupRow(body, i18next.t('short_words.amount')), {
                min: 1, max: 10, value: amount,
                onChange: (newValue) => { amount = newValue; UpdateUI(); }
            });
            CreateStepper(AddPopupRow(body, i18next.t('slots_title')), {
                min: intItemStatLimits.BoxSize.min, max: intItemStatLimits.BoxSize.max, value: slots,
                onChange: (newValue) => { slots = newValue; UpdateUI(); }
            });

            //Inventory
            const inventoryKeys = Object.keys(inventory.InventorySystem);
            if (inventoryKeys.length > 1) {
                const inventoryControl = AddPopupRow(body, i18next.t('add_item_inventory_title'));
                CreateSegmented(inventoryControl, {
                    options: inventoryKeys.map(key => ({
                        value: key,
                        label: key == 'backpack' ? i18next.t('short_words.backpack') : inventory.InventorySystem[key].InventoryTypeName
                    })),
                    value: inventoryType,
                    onChange: (newValue) => { inventoryType = newValue; UpdateUI(); }
                });
                inventoryControl.classList.add('isWrapping');
            }

            //Payment
            CreateSegmented(AddPopupRow(body, i18next.t('add_item_payment_title')), {
                options: [
                    { value: 'free', label: i18next.t('add_item_payment_free') },
                    { value: 'buy', label: i18next.t('short_words.buy') },
                    { value: 'supply', label: i18next.t('add_item_payment_supply'), disabled: suppliesOwned < 1 }
                ],
                value: payment,
                onChange: (newValue) => { payment = newValue; UpdateUI(); }
            });
            const priceRow = AddPopupRow(body, i18next.t('add_item_price_title'), isCustomItem ? null : i18next.t('add_item_suggested_price', { price: suggestedPrice }));
            CreateStepper(priceRow, {
                min: 0, max: 9999, value: price, bigSteps: [10], wide: true,
                isActive: () => true,
                onChange: (newValue) => { price = newValue; UpdateUI(); }
            });

            const errorText = AddPopupText(body, 'isError');

            function UpdateUI() {
                priceRow.parentElement.style.display = payment === 'buy' ? '' : 'none';

                const totalCost = amount * price;
                const slotsFreedBySupplies = payment === 'supply' ? GetSupplySlotsFreedIn(PickSuppliesToUse(amount, inventoryType), inventoryType) : 0;
                const availableSlots = inventory.InventorySystem[inventoryType].OpenInventorySlots + slotsFreedBySupplies;
                const missingSlots = amount * slots - availableSlots;

                var error = '';
                if (isCustomItem && itemName.length < 1)
                    error = ' ';
                else if (payment === 'buy' && totalCost > lastKnownVariables.Gold)
                    error = i18next.t('item_buy_cannot_afford_title');
                else if (payment === 'supply' && amount > suppliesOwned)
                    error = i18next.t('item_add_use_supply_error', { count: amount - suppliesOwned, itemName: itemName });
                else if (missingSlots > 0)
                    error = i18next.t('item_add_no_space_error', { count: missingSlots });
                errorText.textContent = error.trim();

                var confirmText = i18next.t('short_words.add');
                if (payment === 'buy')
                    confirmText = i18next.t('add_item_confirm_buy', { total: totalCost });
                else if (payment === 'supply')
                    confirmText = i18next.t('add_item_confirm_supply', { count: amount });
                popup.setConfirm({ text: confirmText, disabled: error !== '' });
            }
            UpdateUI();
        }
    });

    if (!isConfirmed)
        return;

    var itemValue = payment === 'buy' ? price : 0;
    if (payment === 'supply') {
        itemValue = -1;
        var suppliesToRemove = PickSuppliesToUse(amount, inventoryType);
        if (suppliesToRemove.length < amount) {
            NegativeAlert(i18next.t('popups.not_enough_supplies_exchange'));
            return;
        }
        var freeSlots = inventory.InventorySystem[inventoryType].OpenInventorySlots + GetSupplySlotsFreedIn(suppliesToRemove, inventoryType);
        if (freeSlots < amount * slots) {
            NegativeAlert(i18next.t('popups.adding_item_failed_space'));
            return;
        }
        SetStatistic("SuppliesUsed", suppliesToRemove.length);
        RemoveItems(suppliesToRemove);
    }

    var newItem = { ...presetItem };
    newItem.ItemName = itemName.length > 0 ? itemName : i18next.t('custom_item_title');
    newItem.BoxSize = slots;
    newItem.InventoryType = inventoryType;
    AddItem(newItem, amount, itemValue, false, true);
}

//Supplies in the target inventory first, so paying frees room there
function PickSuppliesToUse(count, inventoryType) {
    return Object.keys(inventory.itemList)
        .filter(key => inventory.itemList[key]['SpecialItemTag'] == "supply")
        .sort((a, b) => ItemStoredIn(b, inventoryType) - ItemStoredIn(a, inventoryType))
        .slice(0, count);
}

function ItemStoredIn(itemKey, inventoryType) {
    return (inventory.itemList[itemKey]['InventoryType'] ?? 'backpack') == inventoryType ? 1 : 0;
}

function GetSupplySlotsFreedIn(supplyKeys, inventoryType) {
    return supplyKeys
        .filter(key => ItemStoredIn(key, inventoryType))
        .reduce((total, key) => total + SafeParseInt(inventory.itemList[key]['BoxSize']), 0);
}

function CountSpecialItems(specialItemTag) {
    var count = 0;
    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (value['SpecialItemTag'] == specialItemTag)
            count++;
    }
    return count;
}

function CreateAddEnemyRow(source, name, stats, onAdd, onDelete = null) {
    var row = document.createElement("div");
    row.className = "ItemTableRow";
    row.dataset.name = name;
    row.dataset.source = source;

    var nameCell = document.createElement("b");
    nameCell.textContent = name;
    row.appendChild(nameCell);

    for (const statValue of stats) {
        var statCell = document.createElement("b");
        statCell.className = "ItemTableNumber";
        statCell.textContent = SafeParseInt(statValue);
        row.appendChild(statCell);
    }

    var sourceCell = document.createElement("span");
    sourceCell.className = "ItemTableEffect";
    sourceCell.textContent = i18next.t('enemy_source_' + source);
    row.appendChild(sourceCell);

    var actions = document.createElement("div");
    actions.className = "GMEnemyTableActions";
    if (onDelete != null) {
        var deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "BlockButton isSmall";
        deleteButton.textContent = "×";
        deleteButton.addEventListener("click", onDelete);
        actions.appendChild(deleteButton);
    }
    var addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "BlockButton isSmall";
    addButton.textContent = i18next.t('short_words.add');
    addButton.addEventListener("click", onAdd);
    actions.appendChild(addButton);
    row.appendChild(actions);

    return row;
}

//This rebuilds the merged list of bestiary and saved npcs
function UpdateAddEnemyList() {
    var rows = [];

    for (const [presetEnemyKey, presetEnemy] of Object.entries(presets.databasePresetEnemies ?? {})) {
        rows.push(CreateAddEnemyRow("bestiary", i18next.t('preset_enemies.' + presetEnemyKey + "_name"),
            [presetEnemy['HD'], presetEnemy['Armor'], presetEnemy['Skill'], presetEnemy['Morale']],
            () => AddEnemyFromDatabase(presetEnemyKey)));
    }

    for (const [savedEnemyKey, savedEnemy] of Object.entries(gm.savedEnemies ?? {})) {
        rows.push(CreateAddEnemyRow("saved", savedEnemy['EnemyName'],
            [savedEnemy['HD'], savedEnemy['MaxArmor'], savedEnemy['Skill'], savedEnemy['Morale']],
            () => AddEnemyFromSaved(savedEnemyKey),
            () => ConfirmWindowPopup(i18next.t('popups.saved_enemy_delete_confirm', { enemyName: savedEnemy['EnemyName'] }), function () {
                remove(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/SavedEnemies/" + savedEnemyKey));
            })));
    }

    rows.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
    document.getElementById("searchEnemyList").replaceChildren(...rows);
    UpdateEnemySearchList();
}

//Filter the add npc table on search text and source
function UpdateEnemySearchList() {
    var filter = document.getElementById('searchEnemyInput').value.toUpperCase();
    var source = gmControls.enemySource.getValue();
    var shownCount = 0;
    document.querySelectorAll('#searchEnemyList .ItemTableRow').forEach(row => {
        var visible = row.dataset.name.toUpperCase().includes(filter) && (source == "all" || row.dataset.source == source);
        row.style.display = visible ? "" : "none";
        if (visible)
            shownCount++;
    });

    var emptyText = document.getElementById('enemyListEmpty');
    emptyText.style.display = shownCount == 0 ? "" : "none";
    emptyText.textContent = i18next.t(source == "saved" && filter == "" ? 'saved_enemies_empty' : 'enemy_search_empty');
}
document.getElementById('searchEnemyInput').addEventListener("input", UpdateEnemySearchList);

//This rebuilds the list of preset spells
function UpdatePresetSpellList(addAsScroll) {
    //Add all preset items to the search list
    var searchSpellList = Object.keys(presets.databasePresetSpells);
    var ul = document.getElementById("searchSpellList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (let i = 0; i < searchSpellList.length; i++) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var spellName = presets.databasePresetSpells[i]['SpellName'];
        var spellEffect = presets.databasePresetSpells[i]['SpellEffect'];
        var spellLevel = SafeParseInt(presets.databasePresetSpells[i]['SpellLevel']);
        //Spell name and effect
        const spellRow = li.appendChild(document.createElement("a"));
        spellRow.appendChild(CreateElement("div", "SearchRowWide")).appendChild(CreateElement("b", "BoldTitle", spellName + ' (lvl ' + spellLevel + ')'));
        spellRow.appendChild(CreateElement("div", "SearchRowWide", spellEffect ?? "-"));

        li.addEventListener("click", function () {
            EditAndSavePresetSpell(i);
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    updateSearchList("searchSpellInput", "searchSpellList", null);
}

function EditAndSavePresetSpell(i) {
    document.getElementById("inspectSpellName").textContent = presets.databasePresetSpells[i]['SpellName'];
    document.getElementById("inspectSpellEffect").textContent = presets.databasePresetSpells[i]['SpellEffect'];
    document.getElementById("inspectSpellLevel").textContent = presets.databasePresetSpells[i]['SpellLevel'];
    SaveEdittedSpell();
    editSpellModal.style.display = "none";
}

// When the user clicks anywhere outside of the modal, close it
window.addEventListener('mousedown', function (ev) {
    if (event.target == inspectItemModal) {
        SaveItem();
    }
    if (event.target == levelupModal) {
        levelupModal.style.display = "none";
    }
    if (event.target == editTraitModal) {
        SaveEdittedTrait();
        editTraitModal.style.display = "none";
    }
    if (event.target == editSpellModal) {
        SaveEdittedSpell();
        editSpellModal.style.display = "none";
    }
    if (event.target == playerSelectModal)
        CloseConfirmPlayerMenu();
    if (event.target == createCharacterModal) {
        createCharacterModal.style.display = "none";
    }
    if (event.target == settingsModal) {
        settingsModal.style.display = "none";
    }
    if (event.target == GMToolsModal) {
        GMToolsModal.style.display = "none";
    }
    if (event.target == changelogModal)
        CloseChangelog();
});

//Name list tooltips
function SetupNameListTooltip(selector, getSections) {
    tippy(selector, {
        onShow(instance) {
            const sections = getSections().filter(section => section.rows.length > 0);
            if (sections.length == 0)
                return false;
            const content = document.createElement("div");
            sections.forEach(section => {
                if (section.titleKey) {
                    const title = document.createElement("b");
                    title.className = "NameListTooltipTitle";
                    title.textContent = i18next.t(section.titleKey);
                    content.appendChild(title);
                }
                section.rows.forEach(rowInfo => {
                    const row = document.createElement("div");
                    row.className = "NameListTooltipRow" + (rowInfo.isCurrent ? " isCurrent" : "");
                    const name = document.createElement("span");
                    name.textContent = rowInfo.name;
                    row.appendChild(name);
                    if (rowInfo.detail != null) {
                        const detail = document.createElement("span");
                        detail.append(rowInfo.detail);
                        row.appendChild(detail);
                    }
                    content.appendChild(row);
                });
            });
            instance.setContent(content);
        }
    });
}

function GetLightDiceBearerRows() {
    return Object.values(lightDice.uniquePlayersWithLightItems).map(info => {
        const permanent = SafeParseInt(info['PermanentLightDiceActive']);
        const total = SafeParseInt(info['DepletableLightDiceActive']) + permanent;
        var detail = CreateIconText("fa-solid fa-sun", total);
        if (permanent > 0)
            detail.append(" " + i18next.t('tooltips.lightDicePermanentPart', { count: permanent }));
        return { name: info['CharacterName'], detail: detail };
    });
}

//Changelog
var changelogModal = document.getElementById("ChangelogModal");
var changelogNewSince = null;

function BuildChangelogVersionList() {
    const list = document.getElementById("ChangelogVersionList");
    list.replaceChildren();
    if (GetNewChangelogVersions().length > 1)
        list.appendChild(CreateChangelogMenuButton("new", i18next.t('changelog_whats_new')));

    for (let version = applicationVersion; version >= 0; version--)
        list.appendChild(CreateChangelogMenuButton(version, i18next.t('changelog_version_label', { versionNumber: version })));
}

function CreateChangelogMenuButton(view, labelText) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ChangelogVersionButton";
    button.setAttribute("role", "tab");
    button.dataset.view = view;

    button.textContent = labelText;

    button.addEventListener("click", () => ShowChangelogView(view));
    return button;
}

function GetNewChangelogVersions() {
    var versions = [];
    if (changelogNewSince == null)
        return versions;
    for (let version = applicationVersion; version > changelogNewSince; version--)
        versions.push(version);
    return versions;
}

function GetChangelogEntries(version) {
    return i18next.t("changelog_" + version).split(/\n+/).map(entry => entry.trim()).filter(entry => entry != "");
}

function AppendChangelogEntries(entryList, version) {
    GetChangelogEntries(version).forEach(entry => {
        const item = document.createElement("li");
        AppendRichText(item, entry);
        entryList.appendChild(item);
    });
}

function ShowChangelogView(view) {
    document.querySelectorAll("#ChangelogVersionList .ChangelogVersionButton").forEach(button => {
        const isSelected = button.dataset.view == String(view);
        button.classList.toggle("isSelected", isSelected);
        button.setAttribute("aria-selected", isSelected);
    });

    const title = document.getElementById("ChangelogEntryTitle");
    const entryList = document.getElementById("ChangelogEntryList");
    entryList.replaceChildren();

    if (view == "new") {
        title.textContent = i18next.t('changelog_whats_new');
        GetNewChangelogVersions().forEach(version => {
            const heading = document.createElement("li");
            heading.className = "ChangelogEntryVersion";
            heading.textContent = i18next.t('changelog_version_label', { versionNumber: version });
            entryList.appendChild(heading);
            AppendChangelogEntries(entryList, version);
        });
    } else {
        title.textContent = i18next.t('changelog_version_label', { versionNumber: view });
        AppendChangelogEntries(entryList, view);
    }
    entryList.scrollTop = 0;
}

function OpenChangelog() {
    ShowChangelogView(GetNewChangelogVersions().length > 1 ? "new" : applicationVersion);
    changelogModal.style.display = "block";
    document.getElementById("ChangelogVersionList").scrollTop = 0;
}

function OpenChangelogUpdate(lastSeenVersion) {
    changelogNewSince = lastSeenVersion;
    BuildChangelogVersionList();
    OpenChangelog();
}

function CloseChangelog() {
    changelogModal.style.display = "none";
}

document.addEventListener("keydown", (e) => {
    if (e.key == "Escape" && changelogModal.style.display == "block")
        CloseChangelog();
});

//Ask users if they want to destroy/sell selected item
document.getElementById("DestroyInspectingItemButton").addEventListener("click", function (event) {
    ConfirmDestroyInspectingItem();
});

document.getElementById("SellInspectingItemButton").addEventListener("click", function (event) {
    SellCurrentItem();
});

async function SellCurrentItem() {
    var itemName = inventory.itemList[inventory.itemIDInspecting]['ItemName'];

    const form = await PanelForm({
        title: itemName,
        message: i18next.t('popups.sell_amount_confirm', { itemName: itemName }),
        confirmText: i18next.t('popups.sell_button'),
        fields: [{ key: 'value', label: i18next.t('popups.sell_cost_confirm'), type: 'number', min: 0, max: 9999999, bigSteps: [10, 100], wide: true }],
        validate: (values) => values.value > 0 ? '' : ' '
    });
    if (form) {
        var sellValue = form.value;
        if (sellValue > 0) {
            SetStatistic("OtherGainedGold", sellValue);
            UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] + sellValue, -9999999, 9999999));
            inspectItemModal.style.display = "none";
            RemoveItem(inventory.itemIDInspecting);
            AddToLog(i18next.t('popups.sold_item_success', { characterName: lastKnownVariables['CharacterName'], itemName: itemName, sellValue: sellValue }));
        }
    }
}

document.getElementById("AddToTreasurePileButton").addEventListener("click", function (event) {
    if (inventory.itemIDInspecting == -1)
        return;
    var itemName = inventory.itemList[inventory.itemIDInspecting]['ItemName'];
    ConfirmWindowPopup(i18next.t('popups.confirm_add_treasurepile', { itemName: itemName }), function () {
        SetStatistic("ItemsAddedToTreasure", 1);
        push(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/Treasure'), inventory.itemList[inventory.itemIDInspecting]);
        inspectItemModal.style.display = "none";
        RemoveItem(inventory.itemIDInspecting);
        AddToLog(i18next.t('popups.add_treasurepile_success', { characterName: lastKnownVariables['CharacterName'], itemName: itemName }));
    });
});

document.getElementById("DuplicateItemButton").addEventListener("click", function (event) {
    if (inventory.itemIDInspecting == -1)
        return;
    var itemName = inventory.itemList[inventory.itemIDInspecting]['ItemName'];
    ConfirmWindowPopup(i18next.t('popups.duplicate_item_confirm', { itemName: itemName }), function () {
        if (AddItem(inventory.itemList[inventory.itemIDInspecting], 1, 0, false, false)) {
            AddToLog(i18next.t('popups.duplicate_item_success', { characterName: lastKnownVariables['CharacterName'], itemName: itemName }));
            inspectItemModal.style.display = "none";
        }
        else
            NegativeAlert(i18next.t('popups.duplicate_not_enough_space'));
    });
});

async function ConfirmDestroyInspectingItem() {
    var itemName = inventory.itemList[inventory.itemIDInspecting]['ItemName'];

    ConfirmWindowPopup(i18next.t('popups.destroy_item_confirm', { itemName: itemName }), function () {
        inspectItemModal.style.display = "none";
        RemoveItem(inventory.itemIDInspecting);
        AddToLog(i18next.t('popups.destroy_item_success', { characterName: lastKnownVariables['CharacterName'], itemName: itemName }));
    });
}

function AddItem(itemToAdd, amountToAdd, costPerItem, inspectItemAfter, addToLog) {
    //costPerItem higher than 0 = paying amount, lower than 0 means using supply

    if (inventory.InventorySystem[itemToAdd['InventoryType']] == null)
        itemToAdd['InventoryType'] = "backpack";

    console.log("Adding item to " + itemToAdd['InventoryType']);

    OpenInventoryType(itemToAdd['InventoryType']);

    //Check if need to pay and if player has enough
    var combinedItemValue = amountToAdd * costPerItem;
    var combinedItemSizes = amountToAdd * SafeParseInt(itemToAdd['BoxSize']);

    if (costPerItem > 0 && lastKnownVariables['Gold'] < combinedItemValue) {
        NegativeAlert(i18next.t('popups.adding_item_failed_gold', { moreGold: (combinedItemValue - lastKnownVariables['Gold']), count: amountToAdd }));
        return false;
    }

    //Check if there is a spot to add a new item else display alert      
    if (inventory.InventorySystem[itemToAdd['InventoryType']].OpenInventorySlots < combinedItemSizes) {
        NegativeAlert(i18next.t('popups.adding_item_failed_space'));
        return false;
    }
    else {
        if (costPerItem > 0) {
            var newGoldAmount = lastKnownVariables['Gold'] - combinedItemValue;
            SetStatistic("SpendOnitems", combinedItemValue);
            UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));
        }

        var itemID;
        CommitItemsWithArmorChange(GetEquippedArmor(itemToAdd) * amountToAdd, () => {
            for (let index = 0; index < amountToAdd; index++) {
                itemID = GetUniqueID();
                UpdateCharacterElement("Items/" + itemID, itemToAdd);
            }
        });

        var inventoryTypeName = inventory.InventorySystem[itemToAdd['InventoryType']].InventoryTypeName;
        if (inventoryTypeName == null || inventoryTypeName == "")
            inventoryTypeName = i18next.t('short_words.backpack');

        if (addToLog) {
            if (costPerItem > 0)
                AddToLog(i18next.t('popups.adding_item_succeeded_buy', { count: amountToAdd, characterName: lastKnownVariables['CharacterName'], itemName: itemToAdd['ItemName'], count: amountToAdd, cost: combinedItemValue, storageLocation: inventoryTypeName }));
            else if (costPerItem < 0)
                AddToLog(i18next.t('popups.adding_item_succeeded_supply', { count: amountToAdd, characterName: lastKnownVariables['CharacterName'], itemName: itemToAdd['ItemName'], count: amountToAdd, storageLocation: inventoryTypeName }));
            else
                AddToLog(i18next.t('popups.adding_item_succeeded_free', { count: amountToAdd, characterName: lastKnownVariables['CharacterName'], itemName: itemToAdd['ItemName'], count: amountToAdd, storageLocation: inventoryTypeName }));
        }
        //Inspect the item is inspect item is ticked    
        if (inspectItemAfter)
            InspectItem(itemID);
        return true;
    }
}

function ReleaseInventorySlot(itemToRemove) {
    var itemData = inventory.itemList[itemToRemove];
    if (itemData == null)
        return;

    var storedIn = itemData['InventoryType'];
    if (inventory.InventorySystem[storedIn] == null)
        storedIn = 'backpack';
    if (inventory.InventorySystem[storedIn] == null)
        return;

    inventory.InventorySystem[storedIn].OpenInventorySlots += SafeParseInt(itemData['BoxSize']);
}

//Equipped armor
function GetEquippedArmor(item) {
    return SafeParseBool(item?.['IsEquipped']) ? SafeParseInt(item['ArmorValue']) : 0;
}

function GetEquippedArmorTotal(itemList) {
    var total = 0;
    for (const item of Object.values(itemList))
        total += GetEquippedArmor(item);
    return total;
}

function CommitItemsWithArmorChange(armorDelta, writeItems) {
    var newCurrent = Math.max(0, SafeParseInt(lastKnownVariables['Armor']?.['Current']) + armorDelta);
    if (armorDelta < 0)
        UpdateCharacterElement("CurrentArmor", newCurrent, true);
    writeItems();
    if (armorDelta > 0)
        UpdateCharacterElement("CurrentArmor", newCurrent, true);
}

function RemoveItems(itemsToRemove) {
    var armorDelta = 0;
    for (let index = 0; index < itemsToRemove.length; index++) {
        if (inventory.itemIDInspecting == itemsToRemove[index])
            inventory.itemIDInspecting = -1;
        armorDelta -= GetEquippedArmor(inventory.itemList[itemsToRemove[index]]);
        ReleaseInventorySlot(itemsToRemove[index]);
        delete inventory.itemList[itemsToRemove[index]];
    }
    CommitItemsWithArmorChange(armorDelta, () => UpdateCharacterElement("Items", inventory.itemList));
}

function RemoveItem(itemToRemove) {
    var armorDelta = -GetEquippedArmor(inventory.itemList[itemToRemove]);
    ReleaseInventorySlot(itemToRemove);
    delete inventory.itemList[itemToRemove];
    CommitItemsWithArmorChange(armorDelta, () => UpdateCharacterElement("Items", inventory.itemList));
    if (inventory.itemIDInspecting == itemToRemove)
        inventory.itemIDInspecting = -1;
}

//Save the information on the modal to the item and push to database
function SaveItem() {

    if (session.user != null)
        remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers/' + session.user.uid + "/InspectingItem"));

    //Check if the inventory type where this item is stored is valid
    if (inventory.itemList[inventory.itemIDInspecting].InventoryType == null)
        inventory.itemList[inventory.itemIDInspecting].InventoryType = 'backpack';

    //Check item size
    var newTotalBoxSize = 0;
    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (inventory.itemList[inventory.itemIDInspecting].InventoryType == value['InventoryType']) //Only count for this inventory type
            newTotalBoxSize += SafeParseInt(value['BoxSize']);
    }

    console.log("newTotalBoxSize: " + newTotalBoxSize + " and CarryingCapacity: " + inventory.InventorySystem[inventory.itemList[inventory.itemIDInspecting].InventoryType].InventoryCarryingCapacity);
    if (newTotalBoxSize > inventory.InventorySystem[inventory.itemList[inventory.itemIDInspecting].InventoryType].InventoryCarryingCapacity) {
        NegativeAlert(i18next.t('popups.edit_item_size_failed'));
        return;
    }

    if (inventory.itemList[inventory.itemIDInspecting] == null)
        return;

    //Check if special item, if so, just close the item and not change anything
    if (inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "stress" || inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "supply" || inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "hard_stress") {
        inspectItemModal.style.display = "none";
        inventory.itemIDInspecting = -1;
        return;
    }

    //Set name
    var itemName = LimitStringLength(document.getElementById("inspectItemName").textContent);
    var itemExtraInfo = LimitStringLength(document.getElementById("inspectItemExtraInfo").textContent, 600);
    if (itemName.length < 1) {
        NegativeAlert(i18next.t('popups.edit_item_no_name_failed'));
        return;
    }

    //Save new data
    if (inventory.itemIDInspecting != null) {
        var oldItemName = inventory.itemList[inventory.itemIDInspecting]['ItemName'];
        inventory.itemList[inventory.itemIDInspecting]['ItemName'] = itemName;
        inventory.itemList[inventory.itemIDInspecting]['ExtraInfo'] = itemExtraInfo;

        if (oldItemName != inventory.itemList[inventory.itemIDInspecting]['ItemName']) {
            AddToLog(i18next.t('popups.change_item_succeeded', { characterName: lastKnownVariables['CharacterName'], oldItemName: oldItemName, itemName: inventory.itemList[inventory.itemIDInspecting]['ItemName'] }));
        }
        var armorDelta = GetEquippedArmorTotal(inventory.itemList) - SafeParseInt(lastKnownVariables['Armor']?.['Max']);
        CommitItemsWithArmorChange(armorDelta, () => UpdateCharacterElement("Items/" + inventory.itemIDInspecting, inventory.itemList[inventory.itemIDInspecting]));
    }
    inspectItemModal.style.display = "none";
    inventory.itemIDInspecting = -1;
}

const editableElements = document.querySelectorAll('.editable');
// Loop through each element and add event listeners
editableElements.forEach(editableDiv => {
    // Prevent Enter key and unwanted characters
    editableDiv.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
            event.preventDefault(); // Prevent Enter key behavior (new lines)
        }

        const invalidKeys = [
            'Control', 'Alt', 'Shift', 'Meta',
            'ArrowUp', 'ArrowDown', 'Tab', 'Escape', 'Insert'
        ];

        if (invalidKeys.includes(event.key)) {
            event.preventDefault();
        }
    });

    // Prevent pasted text from retaining formatting
    editableDiv.addEventListener('paste', function (event) {
        event.preventDefault(); // Prevent the default paste behavior

        // Get the plain text version of the clipboard data
        const text = event.clipboardData.getData('text/plain');

        // Insert the plain text into the editable area
        document.execCommand('insertText', false, text);
    });
});

//Item inspect modal
var inspectItemModal = document.getElementById("inspectItemModal");
async function InspectItem(itemToInspect) {

    var lockedByUserName = "";
    await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers')).then(async (snapshot) => {
        if (snapshot.exists()) {
            for (const [key, value] of Object.entries(snapshot.val())) {
                if (session.user.uid == key)
                    continue; //Skip self
                if (value['InspectingItem'] != null)
                    if (value['InspectingItem'] == itemToInspect)
                        lockedByUserName = value['userName'];
            }
        }
    });

    if (lockedByUserName != "") {
        NegativeAlert(lockedByUserName + ' is currently editing this item. Please wait until they are done or pick a different item.');
        return;
    }

    if (session.user != null && !session.kicked)
        set(ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers/' + session.user.uid + "/InspectingItem"), itemToInspect);

    inventory.itemIDInspecting = itemToInspect;

    if (inventory.itemList[inventory.itemIDInspecting] != null) {

        var specialTag = inventory.itemList[inventory.itemIDInspecting].SpecialItemTag;
        inspectItemModal.style.display = "block";

        document.querySelectorAll('.hideOnSpecialItems').forEach(el => {
            el.style.display = (specialTag == null) ? '' : 'none';
        });
        document.querySelectorAll('.showOnSpecialItems').forEach(el => {
            el.style.display = (specialTag != null) ? '' : 'none';
        });
        document.getElementById('ConvertItem').style.display = (specialTag == "supply") ? '' : 'none';

        if (inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "stress") {
            document.getElementById("specialItemName").textContent = inventory.itemList[inventory.itemIDInspecting]['ItemName'] != null ? inventory.itemList[inventory.itemIDInspecting]['ItemName'] : "Item name";
            document.getElementById("specialItemExplain").textContent = i18next.t('explain_stress_item_title');
            return;
        }
        if (inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "hard_stress") {
            document.getElementById("specialItemName").textContent = inventory.itemList[inventory.itemIDInspecting]['ItemName'] != null ? inventory.itemList[inventory.itemIDInspecting]['ItemName'] : "Item name";
            document.getElementById("specialItemExplain").textContent = i18next.t('explain_hard_stress_item_title');
            return;
        }

        if (inventory.itemList[inventory.itemIDInspecting].SpecialItemTag == "supply") {
            document.getElementById("specialItemName").textContent = inventory.itemList[inventory.itemIDInspecting]['ItemName'] != null ? inventory.itemList[inventory.itemIDInspecting]['ItemName'] : "Item name";
            SetTranslatedText(document.getElementById("specialItemExplain"), 'explain_supply_item_title');
            return;
        }

        document.getElementById("inspectItemName").textContent = inventory.itemList[inventory.itemIDInspecting]['ItemName'] != null ? inventory.itemList[inventory.itemIDInspecting]['ItemName'] : "Item name";
        document.getElementById("inspectItemExtraInfo").textContent = inventory.itemList[inventory.itemIDInspecting]['ExtraInfo'] != null ? inventory.itemList[inventory.itemIDInspecting]['ExtraInfo'] : "";

        SetItemStatBlockInt('ArmorValue');
        SetItemStatBlockInt('DamageReduction');
        SetItemDamageBlock();
        SetItemStatBlockInt('BoxSize');
        SetItemStatBlockInt('DepletableLightDice');
        SetItemStatBlockInt('PermanentLightDice');
        SetItemStatBlockInt('ArcaneBlocks');
        SetItemStatBlockInt('ArcaneStrikes');
        SetItemStatBlockBool('IsBroken');
        SetItemStatBlockBool('IsMagical');
        SetItemEquipState(SafeParseBool(inventory.itemList[inventory.itemIDInspecting]['IsEquipped']));
        RebuildItemSpellList();
    }
}
function SetInspectedItemStat(statName, value) {
    if (inventory.itemList[inventory.itemIDInspecting] == null)
        return;
    inventory.itemList[inventory.itemIDInspecting][statName] = value;
}

function SetItemStatBlockBool(elementID) {

    var boolValue = SafeParseBool(inventory.itemList[inventory.itemIDInspecting][elementID]);
    inventory.itemList[inventory.itemIDInspecting][elementID] = boolValue;
    itemStatControls[elementID].setValue(boolValue);
}

function SetItemStatBlockInt(elementID) {

    var limits = intItemStatLimits[elementID];
    var intValue = SafeParseInt(inventory.itemList[inventory.itemIDInspecting][elementID], limits.min, limits.max);
    inventory.itemList[inventory.itemIDInspecting][elementID] = intValue;
    itemStatControls[elementID].setValue(intValue);
}

//Damage is stored as a dice string ("2", "1d6", "2d8+2") and edited as dice/die/bonus
function ParseDamageString(damageString) {
    var damage = { dice: 0, die: 6, bonus: 0 };
    var text = String(damageString ?? "").trim();
    var match = text.match(/^(\d*)\s*d\s*(\d+)\s*(?:([+-])\s*(\d+))?$/i);
    if (match) {
        damage.dice = match[1] == "" ? 1 : SafeParseInt(match[1], 0, 99);
        var dieSize = SafeParseInt(match[2]);
        damage.die = damageDieOptions.reduce((closest, option) => Math.abs(option - dieSize) < Math.abs(closest - dieSize) ? option : closest);
        damage.bonus = SafeParseInt(match[4], 0, 99) * (match[3] == '-' ? -1 : 1);
    }
    else
        damage.bonus = SafeParseInt(text, -99, 99);
    return damage;
}

function ComposeDamageString(damage) {
    if (damage.dice <= 0)
        return String(damage.bonus);
    return damage.dice + 'd' + damage.die + (damage.bonus > 0 ? '+' + damage.bonus : damage.bonus < 0 ? String(damage.bonus) : '');
}

function SetItemDamageBlock() {
    var damage = ParseDamageString(inventory.itemList[inventory.itemIDInspecting]['WeaponValue']);
    damageControls.dice.setValue(damage.dice);
    damageControls.die.setValue(damage.die);
    damageControls.bonus.setValue(damage.bonus);
    //Only show the stored value, values the controls can't represent (e.g. "2d6+1d4") stay untouched until edited
    RefreshItemDamageSummary(String(inventory.itemList[inventory.itemIDInspecting]['WeaponValue'] ?? "").trim());
}

function UpdateItemDamageFromControls() {
    var damageString = ComposeDamageString({
        dice: damageControls.dice.getValue(),
        die: damageControls.die.getValue(),
        bonus: damageControls.bonus.getValue()
    });
    SetInspectedItemStat('WeaponValue', damageString);
    RefreshItemDamageSummary(damageString);
}

function RefreshItemDamageSummary(damageString) {
    damageControls.die.setValue(damageControls.die.getValue()); //Refresh highlight, depends on dice
    document.getElementById("inspectItemWeaponValueSummary").textContent = (damageString == "0" || damageString == "") ? "" : damageString;
}

//Equip toggle
function SetItemEquipState(isEquipped) {
    if (inventory.itemList[inventory.itemIDInspecting] == null)
        return;
    inventory.itemList[inventory.itemIDInspecting]['IsEquipped'] = isEquipped;
    document.getElementById("inspectItemCarriedButton").setAttribute('aria-pressed', !isEquipped);
    document.getElementById("inspectItemEquippedButton").setAttribute('aria-pressed', isEquipped);
}

//Item stat tooltip
function GetItemStatInfo(statName) {
    var item = inventory.itemList[inventory.itemIDInspecting];
    if (item == null)
        return null;
    var isEquipped = SafeParseBool(item['IsEquipped']);
    var key = 'stat_boxes.' + statName;
    var value = item[statName];
    if (statName == 'WeaponValue' && SafeParseBool(item['IsBroken']))
        value = 1;
    if (value == null || String(value).trim() == "")
        value = 0;

    var text;
    if (i18next.exists(key + '_always'))
        text = i18next.t(key + '_always', { value: value });
    else
        text = i18next.t(key + (isEquipped ? '_equipped' : '_carried'), { value: value });

    return text;
}
document.getElementById("inspectItemCarriedButton").addEventListener("click", () => SetItemEquipState(false));
document.getElementById("inspectItemEquippedButton").addEventListener("click", () => SetItemEquipState(true));

function EnemyStatChanged(statName, newValue) {
    var enemy = gm.activeEnemies?.[gm.selectedEnemy];
    if (enemy == null)
        return;

    if (statName == "MaxArmor" || statName == "Armor")
        enemy['MaxArmor'] = GetEnemyMaxArmor(enemy);
    enemy[statName] = newValue;
    if (statName == "MaxArmor" && SafeParseInt(enemy['Armor']) > newValue)
        enemy['Armor'] = newValue;

    UpdateEnemy(gm.selectedEnemy, enemy);
}

function ToggledEnemyDead(newEnemyDeadState) {
    if (SafeParseBool(gm.activeEnemies[gm.selectedEnemy]['IsDead']) != newEnemyDeadState) {
        gm.activeEnemies[gm.selectedEnemy]['IsDead'] = newEnemyDeadState;
        UpdateEnemy(gm.selectedEnemy, gm.activeEnemies[gm.selectedEnemy]);
        if (newEnemyDeadState)
            AddToLog(i18next.t('popups.enemy_died_title', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
        else
            AddToLog(i18next.t('popups.enemy_resurrected_title', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
    }
}

function ToggledEnemyVisible(newEnemyVisibleState) {
    if (SafeParseBool(gm.activeEnemies[gm.selectedEnemy]['VisibleToPlayer']) != newEnemyVisibleState) {
        gm.activeEnemies[gm.selectedEnemy]['VisibleToPlayer'] = newEnemyVisibleState;
        UpdateEnemy(gm.selectedEnemy, gm.activeEnemies[gm.selectedEnemy]);
        if (newEnemyVisibleState)
            AddToLog(i18next.t('popups.enemy_visible_title', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
        else
            AddToLog(i18next.t('popups.enemy_invisible_title', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
    }
}

function GetEnemyMaxArmor(enemy) {
    if (enemy['MaxArmor'] == null)
        return SafeParseInt(enemy['Armor']);
    return SafeParseInt(enemy['MaxArmor']);
}

function RebuildItemSpellList() {
    var item = inventory.itemList[inventory.itemIDInspecting];
    if (item == null)
        return;
    var spellsEnabled = ItemSpellsEnabled(item);
    document.getElementById("SpellSection").classList.toggle('SpellsOff', !spellsEnabled);
    document.getElementById("SpellsEnabledSwitch").setAttribute('aria-checked', spellsEnabled);
    document.getElementById("SpellsEnabledLabel").textContent = i18next.t(spellsEnabled ? 'spells_switch_on' : 'spells_switch_off');

    var spellMode = item['SpellMode'];
    document.getElementById("SpellModeNone").setAttribute('aria-pressed', spellMode != "scroll" && spellMode != "spellbook");
    document.getElementById("SpellModeScroll").setAttribute('aria-pressed', spellMode == "scroll");
    document.getElementById("SpellModeSpellbook").setAttribute('aria-pressed', spellMode == "spellbook");

    var banner = document.getElementById("SpellModeBanner");
    SetTranslatedText(banner, 'spell_mode_banner_' + ((spellMode == "scroll" || spellMode == "spellbook") ? spellMode : "none"));

    document.querySelectorAll('#SpellsOnItemList .SpellItemSlot').forEach(slot => slot.remove());
    var slotNumber = 0;
    if (item['Spells'] != null)
        for (const [key, value] of Object.entries(item['Spells']))
            AddSpellToInspectItem(item, value, key, ++slotNumber);
}

//Level up modal
var levelupModal = document.getElementById("levelUpModal");
var levelUpStatSelect = null;
var levelUpStatSelect2 = null;
var levelUpGainHD = null;
document.getElementById("LevelupButton").addEventListener("click", function (event) {

    if (lastKnownVariables['HD'] >= maxHitDice) {
        ConfirmWindowPopup(i18next.t('popups.level_up_max_reached', { newHD: maxHitDice + 1 }), function () {

            var newXP = lastKnownVariables['XP'] - GetNextLevelXP(lastKnownVariables['HD']);

            SetStatistic("TimesLeveledUp", 1);
            UpdateCharacterElements([
                { key: "XP", value: newXP, isBasic: false },
                { key: "HD", value: maxHitDice + 1, isBasic: true },
                { key: "characterState", value: "Retired", isBasic: true }
            ]);

            AddToLog(i18next.t('popups.character_retired_title', { characterName: lastKnownVariables['CharacterName'], newHD: maxHitDice + 1 }));
        });
        return;
    }

    if (lastKnownVariables['Stats']['STRDrain'] > 0 || lastKnownVariables['Stats']['DEXDrain'] > 0 || lastKnownVariables['Stats']['WILDrain'] > 0) {
        NegativeAlert(i18next.t('popups.stat_drain_cannot_level'));
        return;
    }

    levelupModal.style.display = "block";

    var statOptions = GetLevelUpStatOptions(null);
    var firstOpen = statOptions.find(option => !option.disabled);
    levelUpStatSelect = CreateSegmented(document.getElementById("LevelUpStatSelect"), {
        options: statOptions,
        value: firstOpen ? firstOpen.value : null,
        onChange: UpdateLevelUpSecondStat
    });

    levelUpGainHD = CreateToggle(document.getElementById("LevelUpGainHD"), {
        value: true,
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: function (gainHD) {
            UpdateLevelUpXPText(gainHD);
            UpdateLevelUpSecondStat();
        }
    });
    UpdateLevelUpXPText(true);
    UpdateLevelUpSecondStat();
});

function GetLevelUpStatOptions(raisedStat) {
    return characterStats.map(stat => {
        var current = lastKnownVariables['Stats'][stat] + (stat === raisedStat ? 1 : 0);
        var isMax = current >= maxStatValue;
        return {
            value: stat,
            label: i18next.t(stat.toLowerCase() + '_title'),
            detail: isMax ? i18next.t('max_title') : current + " > " + (current + 1),
            disabled: isMax
        };
    });
}

//Gaining the 3rd, 6th or 9th HD raises two stats
function IsDoubleStatLevelUp() {
    var gainHD = levelUpGainHD ? levelUpGainHD.getValue() : true;
    return gainHD && doubleStatLevels.includes(lastKnownVariables['HD'] + 1);
}

function UpdateLevelUpSecondStat() {
    var show = IsDoubleStatLevelUp();
    document.getElementById("LevelUpSecondStatRow").style.display = show ? "" : "none";
    if (!show) {
        levelUpStatSelect2 = null;
        return;
    }
    var options = GetLevelUpStatOptions(levelUpStatSelect ? levelUpStatSelect.getValue() : null);
    var previous = levelUpStatSelect2 ? levelUpStatSelect2.getValue() : null;
    var keep = options.find(option => option.value === previous && !option.disabled);
    var firstOpen = options.find(option => !option.disabled);
    levelUpStatSelect2 = CreateSegmented(document.getElementById("LevelUpStatSelect2"), {
        options: options,
        value: keep ? keep.value : (firstOpen ? firstOpen.value : null)
    });
}

//Level up cost text
function UpdateLevelUpXPText(gainHD) {
    var currentHD = lastKnownVariables['HD'];
    var xpToSpend = GetNextLevelXP(currentHD);
    document.getElementById("XPToSpendText").textContent = gainHD
        ? i18next.t('xp_to_spend_level_up', { xpToSpend: xpToSpend, currentHD: currentHD, newHD: currentHD + 1 })
        : i18next.t('xp_to_spend_level_up_no_hd', { xpToSpend: xpToSpend, currentHD: currentHD });
}

//Confirm levelup    
document.getElementById("ConfirmLevelupButton").addEventListener("click", function (event) {
    var newXP = lastKnownVariables['XP'] - GetNextLevelXP(lastKnownVariables['HD']);
    var gainHD = levelUpGainHD ? levelUpGainHD.getValue() : true;
    var newHD = lastKnownVariables['HD'] + (gainHD ? 1 : 0);
    var leveledUpStat = levelUpStatSelect ? levelUpStatSelect.getValue() : null;
    if (!leveledUpStat || lastKnownVariables['Stats'][leveledUpStat] >= maxStatValue) {
        NegativeAlert(i18next.t('popups.increase_' + (leveledUpStat || "str").toLowerCase() + '_failed'));
        return;
    }
    var leveledUpValue = lastKnownVariables['Stats'][leveledUpStat] + 1;
    var secondStat = IsDoubleStatLevelUp() && levelUpStatSelect2 ? levelUpStatSelect2.getValue() : null;
    var secondValue = null;
    if (secondStat) {
        secondValue = (secondStat === leveledUpStat ? leveledUpValue : lastKnownVariables['Stats'][secondStat]) + 1;
        if (secondValue > maxStatValue)
            secondStat = secondValue = null;
    }
    if (secondStat === leveledUpStat) {
        leveledUpValue = secondValue;
        secondStat = secondValue = null;
    }
    if (secondStat)
        AddToLog(i18next.t('popups.character_levelup_two_stats', {
            characterName: lastKnownVariables['CharacterName'],
            statA: i18next.t(leveledUpStat.toLowerCase() + '_title'), valueA: leveledUpValue,
            statB: i18next.t(secondStat.toLowerCase() + '_title'), valueB: secondValue,
            newHD: newHD
        }));
    else if (!gainHD)
        AddToLog(i18next.t('popups.character_levelup_no_hd', { characterName: lastKnownVariables['CharacterName'], stat: i18next.t(leveledUpStat.toLowerCase() + '_title'), newValue: leveledUpValue }));
    else if (leveledUpStat === "STR")
        AddToLog(i18next.t('popups.character_levelup_str', { characterName: lastKnownVariables['CharacterName'], newStr: leveledUpValue, newHD: newHD }));
    else if (leveledUpStat === "DEX")
        AddToLog(i18next.t('popups.character_levelup_dex', { characterName: lastKnownVariables['CharacterName'], newDex: leveledUpValue, newHD: newHD }));
    else
        AddToLog(i18next.t('popups.character_levelup_wil', { characterName: lastKnownVariables['CharacterName'], newWil: leveledUpValue, newHD: newHD }));

    levelupModal.style.display = "none";

    SetStatistic("TimesLeveledUp", 1);
    var levelUpUpdates = [
        { key: "XP", value: newXP, isBasic: false },
        { key: "HD", value: newHD, isBasic: true },
        { key: "Stats/" + leveledUpStat, value: leveledUpValue }
    ];
    if (secondStat)
        levelUpUpdates.push({ key: "Stats/" + secondStat, value: secondValue });
    UpdateCharacterElements(levelUpUpdates);
});

var charTypeFontAwesome = [];
charTypeFontAwesome["Pet"] = "fa-paw";
charTypeFontAwesome["Hireling"] = "fa-person-hiking";
charTypeFontAwesome["Storage"] = "fa-box-open";
charTypeFontAwesome["Vehicle"] = "fa-trailer";

//Create an character button dynamically.  
function addCharacterButton(id, characterInfo) {
    var buttonElement = document.createElement("Button");
    var imageURL = GetCharacterImageURL(characterInfo);
    if (imageURL != null)
        buttonElement.dataset.imageUrl = imageURL;
    imageURL ??= "img/DefaultCharImg.png";

    //Thumbnail
    var thumbElement = document.createElement("img");
    thumbElement.className = "CharacterThumb";
    thumbElement.alt = "";
    thumbElement.draggable = false;
    thumbElement.addEventListener('error', function () {
        if (thumbElement.dataset.avatarFailed) return;
        thumbElement.dataset.avatarFailed = "1";
        thumbElement.src = "img/DefaultCharImg.png";
    });
    thumbElement.src = imageURL;
    buttonElement.appendChild(thumbElement);

    //Nameplate
    var namePlateElement = document.createElement("div");
    namePlateElement.className = "NamePanel";
    buttonElement.appendChild(namePlateElement);

    let charType = characterInfo['characterType'];
    if (charType == null || charType == undefined || charType == "" || charType == "Player")
        charType = "Player";

    let charLoyalty = characterInfo['CharacterLoyalty'];
    if (charLoyalty == null || charLoyalty == undefined || charLoyalty == "")
        charLoyalty = "Everyone";

    let charState = characterInfo['characterState'];
    if (charState == null || charState == undefined || charState == "")
        charState = "Active";

    //Name
    let charName = characterInfo['CharacterName'];
    if (charName == null || charName == undefined || charName == "")
        charName = "Name";

    var charNameElement = document.createElement("P");
    if (charType != "Player") {
        var typeIconElement = document.createElement("i");
        typeIconElement.className = "fa-solid " + charTypeFontAwesome[charType] + " CharacterTypeIcon";
        typeIconElement.setAttribute("aria-hidden", "true");
        charNameElement.appendChild(typeIconElement);
    }
    charNameElement.appendChild(document.createTextNode(charName));
    charNameElement.className = "NamePanelP" + (charName.length > 26 ? " isVeryLongName" : charName.length > 16 ? " isLongName" : "");
    buttonElement.title = charName;
    namePlateElement.appendChild(charNameElement);

    //Shortstats
    var shortStats = [];
    var woundDifference = 0;
    var armorDifference = 0;
    var isUnconscious = charState == "Unconscious";
    if (charState == "Active" || isUnconscious) {
        if (charType != "Vehicle" && charType != "Storage") {
            var characterLightDice = SafeParseInt(characterInfo['DepletableLightDiceActive']) + SafeParseInt(characterInfo['PermanentLightDiceActive']);
            var lightDiceText = CreateShortStat("fa-solid fa-sun", characterLightDice, characterLightDice > 0 ? 1 : .2);
            lightDice.lightDiceTotal += characterLightDice;
            if (characterLightDice > 0)
                lightDice.uniquePlayersWithLightItems[id] = characterInfo;

            var hdAmount = SafeParseInt(characterInfo['HD'], 1, 11);
            var hdDrainedAmount = SafeParseInt(characterInfo['HDDrain']);
            var heartIcon = hdDrainedAmount > 0 ? "fa-solid fa-heart-crack" : "fa-solid fa-heart";
            var hdText = CreateShortStat(heartIcon, hdAmount + (hdDrainedAmount > 0 ? "/" + (hdAmount + hdDrainedAmount) : ""));
            var armorCurAmount = SafeParseInt(characterInfo['CurrentArmor']);
            var armorMaxAmount = SafeParseInt(characterInfo['MaxArmor']);
            if (character.firebaseCharacterBasicLastData[id] != null) {
                armorDifference = armorCurAmount - SafeParseInt(character.firebaseCharacterBasicLastData[id]['CurrentArmor']);
            }

            var armorText = CreateShortStat("fa-solid fa-shield" + (armorMaxAmount > 0 && armorCurAmount < armorMaxAmount ? "-halved" : ""), armorMaxAmount > 0 ? (armorCurAmount + (armorCurAmount != 0 && armorCurAmount != armorMaxAmount ? "/" + armorMaxAmount : "")) : "X", armorCurAmount > 0 ? 1 : .2);

            var woundCurAmount = SafeParseInt(characterInfo['Wounds'], 0, 999);
            if (character.firebaseCharacterBasicLastData[id] != null) {
                woundDifference = woundCurAmount - SafeParseInt(character.firebaseCharacterBasicLastData[id]['Wounds']);
            }

            var woundColor = '';
            if (woundCurAmount > 0) {
                woundColor = GetWellnessColor(0, hdAmount, woundCurAmount)
            }
            var woundsText = CreateShortStat("fa-solid fa-droplet", woundCurAmount, woundCurAmount > 0 ? 1 : .2);
            woundsText.style.color = woundColor;
            shortStats = [hdText, woundsText, armorText, lightDiceText];
            if (isUnconscious)
                shortStats = [i18next.t('status_unconscious')];

        }
        else
            shortStats = [i18next.t('type_' + charType.toLowerCase() + '_title_one')];
    }
    else
        shortStats = [i18next.t('status_' + charState.toLowerCase())];

    var charShortStats = document.createElement("P");
    namePlateElement.appendChild(charShortStats);

    //Stat change flash
    var statChanges = [];
    if (woundDifference < 0)
        statChanges.push(CreateShortStat("fa-solid fa-briefcase-medical", "+" + Math.abs(woundDifference), null, "isHeal"));
    else if (woundDifference > 0)
        statChanges.push(CreateShortStat("fa-solid fa-burst", woundDifference, null, "isHurt"));
    if (armorDifference < 0)
        statChanges.push(CreateShortStat("fa-solid fa-shield-halved", "-" + Math.abs(armorDifference), null, "isHurt"));
    else if (armorDifference > 0)
        statChanges.push(CreateShortStat("fa-solid fa-shield", "+" + armorDifference, null, "isHeal"));
    charShortStats.replaceChildren(...statChanges);
    charShortStats.className = "ShortStats ShortStatChange";

    const showShortStats = () => {
        charShortStats.replaceChildren(...shortStats);
        charShortStats.className = "ShortStats" + (statChanges.length > 0 ? " ShortStatReturn" : "");
    };
    if (woundDifference == 0 && armorDifference == 0)
        showShortStats();
    else
        setTimeout(showShortStats, 3000);

    var exemptFromLightDice = false;
    if ((charType != "Player" && charType != "Hireling" && charType != "Pet") || (charState != "Active" && !isUnconscious))
        exemptFromLightDice = true;

    if (!exemptFromLightDice) {
        exemptFromLightDice = SafeParseBool(characterInfo['exemptFromLightDice']);
        if (exemptFromLightDice) {
            lightDice.uniquePlayersExcemptFromLightDice++;
            lightDice.exemptCharacterNames.push(charName);
        }
    }

    if (!exemptFromLightDice)
        lightDice.uniquePlayersThatNeedLight++;

    character.characterButtons[id] = buttonElement;
    character.characterButtons[id].id = id;
    character.characterButtons[id].className = "CharacterButton ModuleButton" + (isUnconscious ? " isUnconscious" : "") + (charState == "Dead" || charState == "Retired" || charState == "Away" ? " isInactive" : "");

    buttonElement.onclick = function () {
        SelectCharacter(id);
    };

    if (charState == "Retired")
        charType = "Retired";

    if (charState == "Dead")
        charType = "Dead";

    var existingParent = document.getElementById("characterWrapper_" + charLoyalty);
    var isAway = charState == "Away";

    //Away group
    if (isAway && charType == "Player") {
        var awayWrapper = document.createElement("Div");
        awayWrapper.id = "characterWrapper_" + id;
        awayWrapper.appendChild(buttonElement);
        GetCollapsibleGroupList("Away", i18next.t('status_away')).appendChild(awayWrapper);
        return;
    }
    var parentIsAway = existingParent?.closest("#TypeAway") != null;
    if (isAway && (existingParent == null || !parentIsAway)) {
        GetCollapsibleGroupList("Away", i18next.t('status_away')).appendChild(buttonElement);
        return;
    }

    //New
    var categoryType = charType;
    if (categoryType != "Player") {

        if (categoryType == "Retired" || categoryType == "Dead") {
            GetCollapsibleGroupList(categoryType, i18next.t('status_' + categoryType.toLowerCase())).appendChild(buttonElement);
            return;
        }

        if (existingParent != null) {
            buttonElement.classList.add("isCompanion");
            existingParent.appendChild(buttonElement);
            return;
        }

        GetTypeGroupList(categoryType, characterInfo).appendChild(buttonElement);
    }
    else {
        var partyList = document.getElementById("PartyList");
        var characterWrapper = document.createElement("Div");
        characterWrapper.id = "characterWrapper_" + id;
        characterWrapper.appendChild(buttonElement);
        partyList.appendChild(characterWrapper);
    }
}

//References for specific characters
let statisticsChangesRef = null;
let relaxStatusChangesRef = null;
let notesChangesRef = null;
let characterNameChangesRef = null;
let characterTypeChangesRef = null;
let characterLoyaltyChangesRef = null;
let hirelingProffesionsChangesRef = null;
let characterStateChangesRef = null;
let userNameChangesRef = null;
let statsChangesRef = null;
let HDChangesRef = null;
let HDDrainChangesRef = null;
let WoundsChangesRef = null;
let ArmorChangesRef = null;
let XPChangesRef = null;
let TraitChangesRef = null;
let InventorySystemChangesRef = null;
let ItemsChangesRef = null;
let GoldChangesRef = null;
let ArcaneBlocksChangesRef = null;
let ArcaneStrikesChangesRef = null;
let characterExistsRef = null;

//Current values
let lastKnownVariables = [];
let switchingCharacter = false;

//Select a specific character
function SelectCharacter(idToSelect) {
    if (idToSelect != -1 && switchingCharacter)
        return;

    if (session.user != null && !session.kicked)
        set(ref(fb.db, 'Parties/' + session.currentPartyID + '/activeUsers/' + session.user.uid + "/SelectedCharacter"), idToSelect);

    const previousSelected = character.selectedCharacter;
    character.selectedCharacter = idToSelect;
    lastKnownVariables['Stats'] = null;

    encounterWeapons = [];
    ResetEncounterDamage();
    RenderEncounterPanel();

    //Disable all modals
    playerSelectModal.style.display = "none";
    ui.currentSelectedRadioPlayer = -1;
    inspectItemModal.style.display = "none";
    editSpellModal.style.display = "none";
    levelupModal.style.display = "none";
    editTraitModal.style.display = "none";

    const sideBarCollapsing = session.partyOverviewOpen && character.selectedCharacter != -1;
    const sideBarToggling = session.partyOverviewOpen != (character.selectedCharacter == -1);
    const cardRectsBefore = sideBarToggling ? SnapshotCardRects() : null;
    const logoRectBefore = sideBarToggling ? document.getElementById('DurfSheetLogo').getBoundingClientRect() : null;
    const selectionBefore = sideBarToggling ? null : SnapshotSelection([previousSelected, character.selectedCharacter]);
    TogglePartyOverview(character.selectedCharacter == -1);
    UpdateCharacterButtons();
    if (sideBarToggling) {
        AnimateCardsFrom(cardRectsBefore);
        AnimateLogoFrom(logoRectBefore);
    }
    const selectionAnimated = selectionBefore != null && AnimateSelectionFrom(selectionBefore);

    //The rest is only for valid characters
    if (character.selectedCharacter == -1) {
        OffAllCharacterListeners();
        return;
    }

    inventory.currentOpenInventory = "";
    switchingCharacter = true;
    document.getElementById('Character').style.opacity = 0;
    ResetDiceRollInfo(true);
    const loadingCharacter = character.selectedCharacter;
    const loadCharacter = function () {
        if (character.selectedCharacter != loadingCharacter) {
            switchingCharacter = false;
            return;
        }
        setCharacterFirebaseData();
    };
    if (sideBarCollapsing)
        AfterSideBarTransition(loadCharacter);
    else
        setTimeout(loadCharacter, selectionAnimated ? selectionDuration : 200);
}

//Sidebar selection animation
const selectionDuration = 350;

function SnapshotSelection(ids) {
    const snapshot = new Map();
    ids.forEach(id => {
        const card = character.characterButtons[id];
        if (card == null)
            return;
        const cardRect = card.getBoundingClientRect();
        const thumbRect = card.querySelector(".CharacterThumb").getBoundingClientRect();
        if (cardRect.height == 0 || thumbRect.width == 0)
            return;
        snapshot.set(id, { height: cardRect.height, left: thumbRect.left - cardRect.left, top: thumbRect.top - cardRect.top, width: thumbRect.width });
    });
    return snapshot;
}

function AnimateSelectionFrom(snapshot) {
    if (snapshot.size == 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return false;
    const timing = { duration: selectionDuration, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", id: "selectCard" };
    let animated = false;
    snapshot.forEach((before, id) => {
        const card = character.characterButtons[id];
        if (card == null || !card.isConnected)
            return;
        const thumb = card.querySelector(".CharacterThumb");
        const cardRect = card.getBoundingClientRect();
        const thumbRect = thumb.getBoundingClientRect();
        if (cardRect.height == 0 || thumbRect.width == 0 || Math.abs(cardRect.height - before.height) < 1)
            return;
        card.getAnimations({ subtree: true }).filter(animation => animation.id == "selectCard").forEach(animation => animation.cancel());
        const dx = before.left - (thumbRect.left - cardRect.left);
        const dy = before.top - (thumbRect.top - cardRect.top);
        const scale = before.width / thumbRect.width;
        card.classList.add("isResizing");
        const resize = card.animate([{ height: before.height + "px" }, { height: cardRect.height + "px" }], timing);
        const endResize = () => {
            if (card.getAnimations().every(animation => animation == resize || animation.id != "selectCard"))
                card.classList.remove("isResizing");
        };
        resize.finished.then(endResize, endResize);
        thumb.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }], timing);
        card.querySelector(".NamePanel").animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], timing);
        card.querySelector(".ViewerStack")?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], timing);
        animated = true;
    });
    return animated;
}

function AnimateLogoFrom(rectBefore) {
    const logo = document.getElementById('DurfSheetLogo');
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
    logo.getAnimations().forEach(animation => animation.cancel());
    const rect = logo.getBoundingClientRect();
    const dx = rectBefore.left - rect.left;
    const dy = rectBefore.top - rect.top;
    if (rect.width == 0)
        return;
    const scale = rectBefore.width / rect.width;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01)
        return;
    logo.animate([
        { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        { transformOrigin: "0 0", transform: "translate(0px, 0px) scale(1)" }
    ], { duration: 400, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
}

function AfterSideBarTransition(callback) {
    const sideBar = document.getElementById('SideBar');
    let done = false;
    const finish = function () {
        if (done)
            return;
        done = true;
        sideBar.removeEventListener('transitionend', onEnd);
        clearTimeout(fallback);
        callback();
    };
    const onEnd = function (event) {
        if (event.target == sideBar && event.propertyName == "width")
            finish();
    };
    sideBar.addEventListener('transitionend', onEnd);
    const fallback = setTimeout(finish, 700);
}

async function setCharacterFirebaseData() {
    console.log("setFirebaseData");
    lastKnownVariables['HDDrain'] = 0;
    lastKnownVariables['Armor'] = [];

    OffAllCharacterListeners();

    WatchCharacterExists();

    await FirebaseUpdateTraits();
    await FirebaseUpdatePlayerNotes();
    await FirebaseUpdateCharacterName();
    await FirebaseUpdateCharacterType();
    await FirebaseUpdateCharacterLoyalty();
    await FirebaseUpdateCharacterState();
    await FirebaseUpdateHirelingProffesion();
    await FirebaseUpdateUsername();
    await FirebaseUpdateStats();
    await FirebaseUpdateHDDrain();
    await FirebaseUpdateHD();
    await FirebaseUpdateWounds();
    await FirebaseUpdateXP();

    await FirebaseUpdateInventorySystem();
    await FirebaseUpdateItems();
    await FirebaseUpdateArmor();
    await FirebaseUpdateArcaneBlocks();
    await FirebaseUpdateArcaneStrikes();
    await FirebaseUpdateGold();
    await FirebaseRelaxStatus();
    await FirebaseUpdateStatistics();

    OpenLastToolkitTab();
    document.getElementById('Character').style.opacity = 1;
    switchingCharacter = false;
}

//Kicks this client off a character deleted elsewhere
function WatchCharacterExists() {
    const watchedCharacter = character.selectedCharacter;
    characterExistsRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + watchedCharacter);
    onValue(characterExistsRef, (snapshot) => {
        if (snapshot.exists() || character.selectedCharacter != watchedCharacter)
            return;

        OffAllCharacterListeners();
        lastKnownVariables['Stats'] = null;
        SelectCharacter(-1);
        InformationAlert(i18next.t('popups.character_no_longer_available'));
    });
}

function OffAllCharacterListeners() {
    if (characterLoyaltyChangesRef)
        off(characterLoyaltyChangesRef);
    if (characterTypeChangesRef)
        off(characterTypeChangesRef);
    if (characterNameChangesRef)
        off(characterNameChangesRef);
    if (relaxStatusChangesRef)
        off(relaxStatusChangesRef);
    if (statisticsChangesRef)
        off(statisticsChangesRef);
    if (GoldChangesRef)
        off(GoldChangesRef);
    if (ArcaneStrikesChangesRef)
        off(ArcaneStrikesChangesRef);
    if (ArcaneBlocksChangesRef)
        off(ArcaneBlocksChangesRef);
    if (ArmorChangesRef)
        off(ArmorChangesRef);
    if (ItemsChangesRef)
        off(ItemsChangesRef);
    if (InventorySystemChangesRef)
        off(InventorySystemChangesRef);
    if (hirelingProffesionsChangesRef)
        off(hirelingProffesionsChangesRef);
    if (characterStateChangesRef)
        off(characterStateChangesRef);
    if (userNameChangesRef)
        off(userNameChangesRef);
    if (statsChangesRef)
        off(statsChangesRef);
    if (HDDrainChangesRef)
        off(HDDrainChangesRef);
    if (HDChangesRef)
        off(HDChangesRef);
    if (WoundsChangesRef)
        off(WoundsChangesRef);
    if (XPChangesRef)
        off(XPChangesRef);
    if (TraitChangesRef)
        off(TraitChangesRef);
    if (characterExistsRef)
        off(characterExistsRef);
}

//-------------------------------------------------------------------------------------
//Firebase listeners
//-------------------------------------------------------------------------------------

// Initialize character note Quill
const characterNoteQuill = CreateNotesQuill('#characterNote-editor-container', '#characterNoteToolbar', 'notesTextModeButton', 'notesHeadingModeButton');

function FirebaseUpdatePlayerNotes() {
    return new Promise((resolve, reject) => {

        characterNoteQuill.setSelection(null);
        characterNoteQuill.root.dataset.placeholder = i18next.t('enter_notes_here_explain');
        characterNoteQuill.setText('');

        if (notesChangesRef)
            off(notesChangesRef);
        notesChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/TextEditor/' + character.selectedCharacter);
        onValue(notesChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                if (!isCharacterNoteCursorActive())
                    characterNoteQuill.setContents(snapshot.val());
            }
            resolve();
        });
    });
}
let characterNameSaveTimeout;
characterNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(characterNameSaveTimeout);
        characterNameSaveTimeout = setTimeout(() => {
            if (notesChangesRef != null)
                set(notesChangesRef, characterNoteQuill.getContents());
        }, 1000); // Save 1 second after user stops typing
    }
});
function isCharacterNoteCursorActive() {
    const selection = characterNoteQuill.getSelection();
    return selection && selection.index !== -1;  // If index is not -1, there's a selection or cursor
}

function FirebaseUpdateCharacterName() {
    return new Promise((resolve, reject) => {

        characterNameChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/CharacterName");
        onValue(characterNameChangesRef, (snapshot) => {
            lastKnownVariables['CharacterName'] = snapshot?.val() || "Name";
            document.getElementById('CharacterNameString').textContent = lastKnownVariables['CharacterName'];
            UpdateCharacterSettingsPage();
            resolve();
        });
    });
}

function FirebaseUpdateCharacterType() {
    return new Promise((resolve, reject) => {

        characterTypeChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/characterType");
        onValue(characterTypeChangesRef, (snapshot) => {

            if (snapshot.val() != null) {
                lastKnownVariables['CharacterType'] = snapshot?.val() || "Player";
                var showSkill = lastKnownVariables['CharacterType'] != "Player" && lastKnownVariables['CharacterType'] != "Vehicle" && lastKnownVariables['CharacterType'] != "Storage";
                var isStaticCharacter = lastKnownVariables['CharacterType'] == "Vehicle" || lastKnownVariables['CharacterType'] == "Storage";

                document.getElementById("loyalToTitle").textContent = i18next.t('loyalto_title');
                document.getElementById("loyalToButton").style.display = lastKnownVariables['CharacterType'] != "Player" ? "block" : "none";

                document.getElementById('DropdownPlayerTypeString').textContent = i18next.t('type_' + lastKnownVariables['CharacterType'].toLowerCase() + "_title_one");

                //Hide or show specific elements on sheet
                document.getElementById("HirelingSkills").style.display = showSkill ? "block" : "none";
                document.getElementById("PlayerSkills").style.display = showSkill || isStaticCharacter ? "none" : "inherit";

                document.getElementById("RightSide").style.display = isStaticCharacter ? "none" : "flex";
                if (isStaticCharacter)
                    document.getElementById("loyalToTitle").textContent = i18next.t('ownedby_title'); //Set loyal to text to owned by for static objects

                document.getElementById("LightDieBox").style.display = isStaticCharacter ? "none" : "inline";
                document.getElementById("HDBox").style.display = isStaticCharacter ? "none" : "inherit";

                document.getElementById("XPBox").style.display = lastKnownVariables['CharacterType'] == "Player" ? "flex" : "none";
                document.getElementById("XPToNextLevel").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";

                //Toolbar            
                document.getElementById("toolkitTabButtonHD").style.display = isStaticCharacter ? "none" : "";
                document.getElementById("toolkitTabButtonXP").style.display = lastKnownVariables['CharacterType'] == "Player" ? "" : "none";
                document.getElementById("toolkitTabButtonRestore").style.display = isStaticCharacter ? "none" : "";
                document.getElementById("toolkitTabButtonDownTime").style.display = isStaticCharacter ? "none" : "";

                //A live type change can hide the open tab, the initial load opens it in setCharacterFirebaseData
                if (!switchingCharacter && document.getElementById('toolkitTabButton' + activeToolkitTab).style.display == "none")
                    OpenLastToolkitTab();
            }
            resolve();
        });
    });
}

function FirebaseUpdateCharacterLoyalty() {
    return new Promise((resolve, reject) => {

        characterLoyaltyChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/CharacterLoyalty");
        onValue(characterLoyaltyChangesRef, (snapshot) => {
            var loyalToText = "Everyone";
            if (snapshot.val() != null) {
                lastKnownVariables['CharacterLoyalty'] = snapshot?.val() || loyalToText;
                loyalToText = lastKnownVariables['CharacterLoyalty'];
            }
            if (loyalToText == "Everyone") {
                document.getElementById("loyalToString").textContent = i18next.t('everyone_title');
                resolve();
            }
            else {
                var charName = "?";
                get(ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + loyalToText + "/CharacterName")).then(async (snapshot) => {
                    if (snapshot.val() != null) {
                        charName = snapshot?.val() || "?";
                    }
                    document.getElementById("loyalToString").textContent = charName;
                    resolve();
                });
            }
        });
    });
}

function FirebaseUpdateHirelingProffesion() {
    return new Promise((resolve, reject) => {

        hirelingProffesionsChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/HirelingProffesion");
        onValue(hirelingProffesionsChangesRef, (snapshot) => {

            if (snapshot.val() != null) {
                lastKnownVariables['HirelingProffesion'] = snapshot.val();
                if (lastKnownVariables['CharacterType'] == "Hireling") {
                    document.getElementById('DropdownHirelingTypeString').textContent = i18next.t('profession_' + lastKnownVariables['HirelingProffesion'].toLowerCase() + "_title");
                    document.getElementById('dropDownOnlyOnHireling').style.display = "inline";
                }
                else
                    document.getElementById('dropDownOnlyOnHireling').style.display = "none";
            }
            resolve();
        });
    });
}

function FirebaseUpdateCharacterState() {
    return new Promise((resolve, reject) => {

        characterStateChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/characterState");
        onValue(characterStateChangesRef, (snapshot) => {
            lastKnownVariables['CharacterState'] = snapshot?.val() || "Active";
            document.getElementById('DropdownPlayerStateString').textContent = i18next.t('status_' + lastKnownVariables['CharacterState'].toLowerCase());
            resolve();
        });
    });
}

function FirebaseUpdateUsername() {
    return new Promise((resolve, reject) => {

        userNameChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/User");
        onValue(userNameChangesRef, (snapshot) => {
            lastKnownVariables['PlayerName'] = snapshot?.val() || "Party";
            document.getElementById('PlayerNameString').textContent = lastKnownVariables['PlayerName'];
            resolve();
        });
    });
}

function FirebaseUpdateStats() {
    return new Promise((resolve, reject) => {

        statsChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/Stats");
        onValue(statsChangesRef, (snapshot) => {
            if (snapshot.val() != null) {
                var newSTR = SafeParseInt(snapshot?.val()['STR'] || 0, 0, 8);
                var newDEX = SafeParseInt(snapshot?.val()['DEX'] || 0, 0, 8);
                var newWIL = SafeParseInt(snapshot?.val()['WIL'] || 0, 0, 8);
                if (lastKnownVariables['Stats'] != null) {
                    if (newSTR != lastKnownVariables['Stats']['STR'] || newWIL != lastKnownVariables['Stats']['WIL']) {
                        //Force item refresh for new slots
                        console.log("Update items as STR or WIL changed")
                        FirebaseUpdateItems();
                    }
                }

                if (lastKnownVariables['Stats'] == null)
                    lastKnownVariables['Stats'] = [];

                lastKnownVariables['Stats']['STR'] = newSTR;
                lastKnownVariables['Stats']['STRDrain'] = SafeParseInt(snapshot?.val()['STRDrain'] || 0, 0, 8);
                SetDrainedValue('STRString', lastKnownVariables['Stats']['STR'], lastKnownVariables['Stats']['STRDrain']);

                lastKnownVariables['Stats']['DEX'] = newDEX;
                lastKnownVariables['Stats']['DEXDrain'] = SafeParseInt(snapshot?.val()['DEXDrain'] || 0, 0, 8);
                SetDrainedValue('DEXString', lastKnownVariables['Stats']['DEX'], lastKnownVariables['Stats']['DEXDrain']);

                lastKnownVariables['Stats']['WIL'] = newWIL;
                lastKnownVariables['Stats']['WILDrain'] = SafeParseInt(snapshot?.val()['WILDrain'] || 0, 0, 8);
                SetDrainedValue('WILString', lastKnownVariables['Stats']['WIL'], lastKnownVariables['Stats']['WILDrain']);

                //Since stats for characters other than players are synced, just take the STR val
                lastKnownVariables['Stats']['SKILL'] = lastKnownVariables['Stats']['STR'];
                SetDrainedValue('SKILLString', lastKnownVariables['Stats']['STR'], lastKnownVariables['Stats']['STRDrain']);

                UpdateBackpackCarryingCapacity();
                UpdateHarmLimits();
                RefreshToolkitInfo();
            }

            resolve();
        });
    });
}

function FirebaseUpdateHDDrain() {
    return new Promise((resolve, reject) => {

        HDDrainChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/HDDrain");
        onValue(HDDrainChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                lastKnownVariables['HDDrain'] = SafeParseInt(snapshot.val());
                UpdateHDText();
            }
            else
                lastKnownVariables['HDDrain'] = 0;
            RefreshToolkitInfo();
            resolve();
        });
    });
}

function FirebaseUpdateHD() {
    return new Promise((resolve, reject) => {

        HDChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/HD");
        onValue(HDChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                lastKnownVariables['HD'] = SafeParseInt(snapshot.val());
                UpdateTaxCost();
            }
            else
                lastKnownVariables['HD'] = 0;
            UpdateHDText();
            UpdateHarmLimits();
            resolve();
        });
    });
}

//Keeps every toolkit info list in sync with the latest character data
function RefreshToolkitInfo() {
    if (lastKnownVariables['Stats'] == null || inventory.itemList == null)
        return;
    UpdateRestoreText();
    UpdateRepairArmorSupplyLock();
    UpdateTaxCost();
    toolkitSpellResearchLevelChanged();
}

function UpdateTaxCost() {
    var taxTrait = GetTraitModifier('tax_deduction_mod');
    var taxChange = taxTrait['Result'];
    var baseCost = SafeParseInt(lastKnownVariables['HD'] * 30);
    var taxPay = SafeParseInt(baseCost + taxChange);
    var finalCost = session.hasBookKeeper ? Math.round(taxPay * .5) : taxPay;

    var taxList = CreateElement("div", "InfoList");
    taxList.appendChild(CreateInfoRow(i18next.t('tax_row_base', { hd: SafeParseInt(lastKnownVariables['HD']) }), baseCost, "isBase"));
    var traitLabel = taxTrait['TraitName'] != "" ? taxTrait['TraitName'] : i18next.t('tax_row_trait');
    taxList.appendChild(CreateInfoRow(traitLabel, FormatSignedValue(taxChange), taxChange != 0 ? "isApplied" : ""));
    taxList.appendChild(CreateInfoRow(i18next.t('tax_row_bookkeeper'), FormatSignedValue(finalCost - taxPay), session.hasBookKeeper ? "isApplied" : ""));
    taxList.appendChild(CreateInfoRow(i18next.t('tax_row_total'), i18next.t('tax_row_total_value', { cost: finalCost }), "isTotal"));
    //Whatever can't be paid with gold is taken from XP (debt counts as 0 gold)
    var xpDeducted = Math.max(0, finalCost - SafeParseInt(lastKnownVariables['Gold']));
    taxList.appendChild(CreateInfoRow(i18next.t('tax_row_xp'), xpDeducted > 0 ? i18next.t('tax_row_xp_value', { xp: xpDeducted }) : 0, xpDeducted > 0 ? "isWarning" : ""));
    document.getElementById("TaxCostText").replaceChildren(CreateElement("p", "", i18next.t('tax_pay_explain')), taxList);
    UpdateCarousingInfo();
}

function UpdateCarousingInfo() {
    var hd = SafeParseInt(lastKnownVariables['HD']);
    var gold = SafeParseInt(lastKnownVariables['Gold']);
    var minCost = (1 + hd) * 100;
    var maxCost = (6 + hd) * 100;
    var maxDebt = maxCost - lastKnownVariables['Gold'];

    document.getElementById("carousingInfo").replaceChildren(
        CreateInfoRow(i18next.t('carousing_row_cost', { hd: hd }), minCost + " - " + maxCost, "isBase"),
        CreateInfoRow(i18next.t('carousing_row_xp'), Math.floor(Math.min(minCost, gold) * .5) + " - " + Math.floor(Math.min(maxCost, gold) * .5), "isApplied"),
        CreateInfoRow(i18next.t('carousing_row_debt'), maxDebt > 0 ? i18next.t('carousing_row_debt_value', { debt: maxDebt }) : 0, maxDebt > 0 ? "isWarning" : ""),
        CreateInfoRow(i18next.t('carousing_row_event'), i18next.t('carousing_row_event_value'), "isBase"));
}

function FormatSignedValue(value) {
    return (value > 0 ? "+" : "") + value;
}

function CreateShortStat(iconClass, value, opacity = null, state = "") {
    const stat = CreateElement("div", "ShortStatElement" + (state ? " " + state : ""));
    stat.append(CreateIcon(iconClass), " " + value);
    if (opacity != null)
        stat.style.opacity = opacity;
    return stat;
}

function SetDrainedValue(elementId, value, drain) {
    var isDrained = drain > 0;
    var valueElement = CreateElement("div", isDrained ? "cantCastSpell" : "", value + (isDrained ? "/" + (value + drain) : ""));
    document.getElementById(elementId).replaceChildren(valueElement);
}

function UpdateHDText() {
    return new Promise((resolve, reject) => {
        var hdDrained = false;
        if (lastKnownVariables['HDDrain'] != null)
            hdDrained = lastKnownVariables['HDDrain'] > 0;
        SetDrainedValue('CurrentHDString', lastKnownVariables['HD'], hdDrained ? lastKnownVariables['HDDrain'] : 0);
        FirebaseUpdateXP(); //Update xp counters to new value for HD
        resolve();
    });
}

function FirebaseUpdateWounds() {
    return new Promise((resolve, reject) => {

        WoundsChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/Wounds");
        onValue(WoundsChangesRef, (snapshot) => {
            lastKnownVariables['Wounds'] = snapshot.val();
            if (lastKnownVariables['Wounds'] != null) {
                var wounds = SafeParseInt(lastKnownVariables['Wounds'], 0, 999);;
                document.getElementById('WoundsString').textContent = wounds;
            }
            UpdateHarmLimits();
            RefreshToolkitInfo();
            resolve();
        });
    });
}

function FirebaseUpdateXP() {
    return new Promise((resolve, reject) => {

        XPChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/XP");
        onValue(XPChangesRef, (snapshot) => {
            lastKnownVariables['XP'] = SafeParseInt(snapshot?.val() || 0);
            document.getElementById('XPString').textContent = lastKnownVariables['XP'];
            toolkitXPAmountChanged();
            toolkitGoldAmountChanged();
            var NextLevelXPReq = GetNextLevelXP(lastKnownVariables['HD']);
            var XPLeft = NextLevelXPReq - lastKnownVariables['XP'];
            var canLevelUp = XPLeft <= 0;
            var isRetired = lastKnownVariables['HD'] > maxHitDice;
            var nextLevelPercent = Math.min(100, Math.max(0, (lastKnownVariables['XP'] / NextLevelXPReq) * 100));

            if (lastKnownVariables['HDDrain'] > 0)
                canLevelUp = false;

            document.getElementById('LevelupButton').style.display = canLevelUp && !isRetired ? "inline" : "none";
            document.getElementById('XPToNextLevelText').style.display = canLevelUp || isRetired ? "none" : "inline";
            document.getElementById('XPBar').style.display = canLevelUp || isRetired ? "none" : "inline";
            document.getElementById('XPBarBackground').style.display = canLevelUp || isRetired ? "none" : "inline";

            if (!canLevelUp) {
                document.getElementById('XPToNextLevelText').className = "XPToNextLevel";
                if (lastKnownVariables['HDDrain'] > 0) {
                    document.getElementById('XPBar').style.display = "none";
                    document.getElementById('XPBarBackground').style.display = "none";
                    document.getElementById('XPToNextLevelText').textContent = i18next.t('hd_drain_error');
                }
                else
                    document.getElementById('XPToNextLevelText').textContent = i18next.t('xp_to_next_level', { characterName: lastKnownVariables['CharacterName'], XPLeft: XPLeft });
            }

            document.getElementById('XPBar').style.width = nextLevelPercent + "%";
            resolve();
        });
    });
}

function FirebaseUpdateTraits() {
    return new Promise((resolve, reject) => {

        TraitChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/Traits");
        onValue(TraitChangesRef, (snapshot) => {
            character.selecterCharTraitList = [];
            if (snapshot.val() == null)
                document.getElementById('TraitListID').replaceChildren(CreateElement("p", "BlueFont smallMargin", i18next.t('no_traits_error')));
            else {
                document.getElementById("TraitListID").replaceChildren();

                for (const [key, value] of Object.entries(snapshot.val())) {
                    if (value == null) return;
                    if (value != null) {
                        var traitName = value['TraitName'];
                        var traitEffect = value['TraitEffect'];
                        var traitModsActive = 0;
                        if (value['TraitModifiers']) {
                            for (const [key] of Object.entries(value['TraitModifiers'])) {
                                traitModsActive++;
                            }
                        }
                        if (value['TraitTriggers']) {
                            for (const [key] of Object.entries(value['TraitTriggers'])) {
                                traitModsActive++;
                            }
                        }
                        character.selecterCharTraitList[key] = value;

                        const div = document.createElement('div');
                        div.className = "HoverEffect SpellSlot smallMargin";
                        div.id = "SpellSlot" + key;

                        const traitText = div.appendChild(document.createElement("p"));
                        traitText.append(CreateElement("b", "BoldTitle", traitName), ": " + (traitEffect ?? "") + (traitModsActive > 0 ? (" " + i18next.t('trait_modifier.modifiers_active_amount', { traitModsActive: traitModsActive })) : ""));
                        document.getElementById('TraitListID').appendChild(div);
                        div.addEventListener("click", function (event) {
                            EditTraitButton(key);
                        });
                    }
                }
            }
            RefreshToolkitInfo();
            resolve();
        });
    });
}

function FirebaseUpdateInventorySystem() {
    return new Promise((resolve, reject) => {

        InventorySystemChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/InventorySystem");
        onValue(InventorySystemChangesRef, (snapshot) => {
            inventory.InventorySystem = snapshot?.val() || null;
            if (inventory.InventorySystem == null)
                inventory.InventorySystem = {};

            //Make sure there is at least a backpack inventory for this character
            if (inventory.InventorySystem['backpack'] == null)
                UpdateBackpackCarryingCapacity();
            resolve();
        });
    });
}

function FirebaseUpdateItems() {
    return new Promise((resolve, reject) => {

        if (character.selectedCharacter != -1) {
            if (ItemsChangesRef)
                off(ItemsChangesRef);
            ItemsChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/Items");
            onValue(ItemsChangesRef, (snapshot) => {
                if (UpdateItemSlots(snapshot?.val() || []) !== false) {
                    UpdateArcaneBoxes();
                    UpdateLightDiceInfo();
                    UpdateArmorInfo();
                    UpdateHarmLimits();
                    RefreshToolkitInfo();
                }
                resolve();
            });
        }
        else
            resolve();
    });
}

function FirebaseUpdateArmor() {
    return new Promise((resolve, reject) => {

        ArmorChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/CurrentArmor");
        onValue(ArmorChangesRef, (snapshot) => {
            lastKnownVariables['Armor']['Current'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArmorInfo();
            UpdateHarmLimits();
            RefreshToolkitInfo();
            resolve();
        });
    });
}

function FirebaseUpdateArcaneBlocks() {
    return new Promise((resolve, reject) => {

        ArcaneBlocksChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/ArcaneBlocksRemaining");
        onValue(ArcaneBlocksChangesRef, (snapshot) => {
            if (lastKnownVariables['Arcane'] == null) lastKnownVariables['Arcane'] = [];
            lastKnownVariables['Arcane']['BlocksRemaining'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArcaneBoxes();
            resolve();
        });
    });
}

function FirebaseUpdateArcaneStrikes() {
    return new Promise((resolve, reject) => {

        ArcaneStrikesChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/ArcaneStrikesRemaining");
        onValue(ArcaneStrikesChangesRef, (snapshot) => {
            if (lastKnownVariables['Arcane'] == null) lastKnownVariables['Arcane'] = [];
            lastKnownVariables['Arcane']['StrikesRemaining'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArcaneBoxes();
            resolve();
        });
    });
}

function FirebaseUpdateGold() {
    return new Promise((resolve, reject) => {

        GoldChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/Gold");
        onValue(GoldChangesRef, (snapshot) => {
            //Negative gold = debt
            lastKnownVariables['Gold'] = SafeParseInt(snapshot?.val() || 0, -9999999, 9999999);
            var goldDiv = document.getElementById("StoredGoldString");
            if (goldDiv != null) {
                goldDiv.textContent = lastKnownVariables['Gold'];
                goldDiv.classList.toggle('isDebt', lastKnownVariables['Gold'] < 0);
            }
            toolkitGoldAmountChanged();
            UpdateTaxCost();
            resolve();
        });
    });
}

function FirebaseRelaxStatus() {
    return new Promise((resolve, reject) => {

        relaxStatusChangesRef = ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters/' + character.selectedCharacter + "/IsRelaxed");
        onValue(relaxStatusChangesRef, (snapshot) => {
            lastKnownVariables['IsRelaxed'] = SafeParseBool(snapshot?.val());
            CheckRelaxStatus();
            resolve();
        });
    });
}

function FirebaseUpdateStatistics() {
    return new Promise((resolve, reject) => {
        statisticsChangesRef = ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + character.selectedCharacter + "/Statistics");
        onValue(statisticsChangesRef, (snapshot) => {
            if (snapshot.exists())
                DisplayStatistics(snapshot?.val());
            else
                DisplayStatistics(null);
            resolve();
        });
    });
}

//-------------------------------------------------------------------------------------

function GetNextLevelXP(currentLevel) {
    var xpMod = GetTraitModifier('xp_mod')['Result'];
    return currentLevel * (defaultValues['xpToNextLevel'] + xpMod);
}

function SetStatistic(key, increase, specificCharacter = -1) {

    if (specificCharacter != -1) {
        set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + specificCharacter + "/Statistics/" + key), increment(increase));
        return;
    }

    if (character.selectedCharacter == -1)
        return;
    set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + character.selectedCharacter + "/Statistics/" + key), increment(increase));
}

function DisplayStatistics(statisticsList) {
    var statisticsElement = document.getElementById('statisticsList');
    statisticsElement.innerHTML = "";
    if (statisticsList == null || Object.entries(statisticsList).length < 1) {
        var emptyRow = document.createElement("div");
        emptyRow.className = "ItemStatText isMuted";
        emptyRow.textContent = i18next.t('no_statistics');
        statisticsElement.appendChild(emptyRow);
        return;
    }

    //Statistic texts read "Label: value", show them as label/value rows
    for (const [key, value] of Object.entries(statisticsList)) {
        var text = i18next.t('statistics.' + key, { value: value });
        var splitIndex = text.lastIndexOf(':');
        var row = document.createElement("div");
        row.className = "ItemStatRow StatisticRow";
        var label = document.createElement("span");
        var amount = document.createElement("b");
        label.textContent = splitIndex > -1 ? text.substring(0, splitIndex) : text;
        amount.textContent = splitIndex > -1 ? text.substring(splitIndex + 1).trim() : "";
        row.append(label, amount);
        statisticsElement.appendChild(row);
    }
}

//Portrait preview, falls back to the first letter of the name
function SetPortraitPreview(imageUrl) {
    var preview = document.getElementById('characterPortraitPreview');
    if (imageUrl) {
        preview.style.backgroundImage = "url('" + imageUrl + "')";
        preview.textContent = "";
    }
    else {
        preview.style.backgroundImage = "";
        preview.textContent = String(lastKnownVariables['CharacterName'] ?? "").charAt(0).toUpperCase();
    }
}

function UpdateCharacterSettingsPage() {
    if (character.selectedCharacter == -1)
        return;
    var characterName = lastKnownVariables['CharacterName'] ?? "";
    document.getElementById('removeCharacterExplain').textContent = i18next.t('remove_character_explain', { characterName: characterName });
    document.getElementById('RemoveCharacterButton').textContent = i18next.t('remove_character_button', { characterName: characterName });

    SetPortraitPreview(character.characterButtons?.[character.selectedCharacter]?.dataset.imageUrl);
}

function UpdateArmorInfo() {
    if (lastKnownVariables['Armor'] == undefined || lastKnownVariables['Armor']['Current'] == undefined || lastKnownVariables['Armor']['Max'] == undefined) {
        document.getElementById('CurrentArmorString').textContent = "?";
        return;
    }
    if (lastKnownVariables['Armor']['Max'] != undefined)
        if (lastKnownVariables['Armor']['Current'] > lastKnownVariables['Armor']['Max']) {
            InformationAlert(i18next.t('popups.new_armor_corrected', { newTotal: lastKnownVariables['Armor']['Max'], currentArmor: lastKnownVariables['Armor']['Current'] }));
            lastKnownVariables['Armor']['Current'] = lastKnownVariables['Armor']['Max'];
            UpdateCharacterElement("CurrentArmor", lastKnownVariables['Armor']['Current'], true);
        }

    UpdateCharacterElement("MaxArmor", lastKnownVariables['Armor']['Max'], true);

    document.getElementById('CurrentArmorString').style = "";
    if (lastKnownVariables['Armor']['Current'] == 0 && lastKnownVariables['Armor']['Max'] == 0) {
        document.getElementById('CurrentArmorString').textContent = "X";
        return;
    }

    if (lastKnownVariables['Armor']['Current'] == lastKnownVariables['Armor']['Max'])
        document.getElementById('CurrentArmorString').textContent = lastKnownVariables['Armor']['Max'];
    else {
        document.getElementById('CurrentArmorString').textContent = lastKnownVariables['Armor']['Current'] + "/" + lastKnownVariables['Armor']['Max'];
        //document.getElementById('CurrentArmorString').style = "color: " + getColor((1 - (lastKnownVariables['Armor']['Current'] / lastKnownVariables['Armor']['Max'])) * 100);
    }
}

function UpdateLightDiceInfo() {
    //Light die info
    var depletableLightDiceActive = 0;
    var permanentLightDiceActive = 0;
    var combinedLightItemString = "";
    for (let index = 0; index < inventory.EquippedLightItems.length; index++) {
        if (inventory.itemList[inventory.EquippedLightItems[index]] != null) {
            depletableLightDiceActive += SafeParseInt(inventory.itemList[inventory.EquippedLightItems[index]]['DepletableLightDice']);
            permanentLightDiceActive += SafeParseInt(inventory.itemList[inventory.EquippedLightItems[index]]['PermanentLightDice']);
            combinedLightItemString += inventory.itemList[inventory.EquippedLightItems[index]]['ItemName'] + (index < (inventory.EquippedLightItems.length - 1) ? " " + i18next.t('short_words.and') + " " : "");
        }
    }
    UpdateCharacterElements([
        { key: "DepletableLightDiceActive", value: depletableLightDiceActive, isBasic: true },
        { key: "PermanentLightDiceActive", value: permanentLightDiceActive, isBasic: true }
    ]);

    if (combinedLightItemString == "") {
        document.getElementById('LightDiesString').replaceChildren(CreateIconText("fa-solid fa-eye-low-vision", i18next.t('short_words.none')));
    }
    else {
        document.getElementById('LightDiesString').replaceChildren(CreateIconText("fa-solid fa-sun", depletableLightDiceActive + permanentLightDiceActive));
    }
}

function UpdateArcaneBoxes() {

    //Arcane stuff
    if (lastKnownVariables['Arcane'] == null) {
        lastKnownVariables['Arcane'] = [];
        lastKnownVariables['Arcane']['TotalBlocks'] = 0;
        lastKnownVariables['Arcane']['TotalStrikes'] = 0;
    }
    document.getElementById('ArcaneBlockBox').style.display = (lastKnownVariables['Arcane']['TotalBlocks'] > 0) ? "inherit" : "none";
    document.getElementById('ArcaneStrikesBox').style.display = (lastKnownVariables['Arcane']['TotalStrikes'] > 0) ? "inherit" : "none";

    var playerArcaneBlocks = SafeParseInt(lastKnownVariables['Arcane']['BlocksRemaining']);
    document.getElementById('ArcaneBlockTicks').innerHTML = "";
    for (let index = 0; index < lastKnownVariables['Arcane']['TotalBlocks']; index++) {

        var newTick = document.createElement('input');
        newTick.type = 'checkbox';
        newTick.className = "CheckBox";
        newTick.checked = (playerArcaneBlocks > index);
        newTick.addEventListener("change", ArcaneBlockTicksChanged);
        document.getElementById('ArcaneBlockTicks').appendChild(newTick);
    }

    var playerArcaneStrikes = SafeParseInt(lastKnownVariables['Arcane']['StrikesRemaining']);
    document.getElementById('ArcaneStrikesTicks').innerHTML = "";
    for (let index = 0; index < lastKnownVariables['Arcane']['TotalStrikes']; index++) {
        var newTick = document.createElement('input');
        newTick.type = 'checkbox';
        newTick.className = "CheckBox";
        newTick.checked = (playerArcaneStrikes > index);
        newTick.addEventListener("change", ArcaneStrikesTicksChanged);
        document.getElementById('ArcaneStrikesTicks').appendChild(newTick);
    }
}

function UpdateBackpackCarryingCapacity() {
    if (!SelectedCharacterExists() || lastKnownVariables['Stats'] == null)
        return;

    var returnval = 10 + lastKnownVariables['Stats']['STR'];
    if (returnval > 18) returnval = 18;
    if (lastKnownVariables['CharacterType'] == "Pet") returnval = 10;
    if (lastKnownVariables['CharacterType'] == "Hireling") returnval = 10;
    if (lastKnownVariables['CharacterType'] == "Vehicle") returnval = 27;
    if (lastKnownVariables['CharacterType'] == "Storage") returnval = 27;

    var traitMod = GetTraitModifier('inventory_number_mod');
    var traitModValue = traitMod['Result'];
    returnval += traitModValue;
    if (returnval < 0) returnval = 0;
    inventory.InventorySystem['backpack'].InventoryCarryingCapacity = returnval;
    UpdateCharacterElement("InventorySystem/backpack/InventoryCarryingCapacity", returnval);
}

async function OpenInventoryType(typeName, openPopupWhenAleadyOpened = false) {

    if (typeName == inventory.currentOpenInventory && openPopupWhenAleadyOpened) {
        if (typeName == "backpack") {
            NegativeAlert(i18next.t('popups.cant_edit_backpack'));
            return;
        }

        var formValues = {
            name: inventory.InventorySystem[typeName].InventoryTypeName ?? '',
            number: SafeParseInt(inventory.InventorySystem[typeName].InventoryCarryingCapacity, 1, 40)
        };

        const { isConfirmed } = await PanelPopup({
            title: formValues.name || i18next.t('add_item_inventory_title'),
            confirmText: i18next.t('popups.save_changes_button'),
            build: (body, popup) => {
                formValues.name = formValues.name.trim();
                popup.setConfirm({ disabled: formValues.name.length < 1 });
                const nameInput = document.createElement('input');
                nameInput.type = 'text';
                nameInput.className = 'PanelPopupInput';
                nameInput.maxLength = 30;
                nameInput.value = formValues.name;
                nameInput.addEventListener('input', () => {
                    formValues.name = nameInput.value.trim();
                    popup.setConfirm({ disabled: formValues.name.length < 1 });
                });
                AddPopupRow(body, i18next.t('short_words.name')).append(nameInput);

                CreateStepper(AddPopupRow(body, i18next.t('edit_inventory_slots_amount')), {
                    min: 1, max: 40, value: formValues.number,
                    onChange: (newValue) => formValues.number = newValue
                });

                const deleteButton = document.createElement('button');
                deleteButton.type = 'button';
                deleteButton.className = 'BlockButton isSmall';
                deleteButton.textContent = i18next.t('delete_inventory_type_button');
                deleteButton.addEventListener('click', () => DeleteInventoryType(typeName));
                AddPopupRow(body, '').append(deleteButton);
            }
        });

        if (isConfirmed) {
            UpdateCharacterElements([
                { key: "InventorySystem/" + typeName + "/InventoryCarryingCapacity", value: formValues.number, isBasic: false },
                { key: "InventorySystem/" + typeName + "/InventoryTypeName", value: formValues.name, isBasic: false }
            ]);
            //Reload character after changes
            SelectCharacter(character.selectedCharacter);
        }
        return;
    }

    for (const [key, value] of Object.entries(inventory.inventoryDivs)) {
        if (key != typeName) {
            inventory.inventoryDivs[key].style.display = "none";
            document.getElementById(key + 'OpenButton').classList.remove("selectedButton");
        }
    }
    inventory.inventoryDivs[typeName].style.display = "";
    document.getElementById(typeName + 'OpenButton').classList.add("selectedButton");
    inventory.currentOpenInventory = typeName;
}

function DeleteInventoryType(typeName) {
    if (inventory.InventorySystem[typeName].OpenInventorySlots != inventory.InventorySystem[typeName].InventoryCarryingCapacity) {
        NegativeAlert(i18next.t('popups.delete_inventoryType_error'));
        return;
    }
    Swal.close();
    RemoveCharacterElement("InventorySystem/" + typeName);
    SelectCharacter(character.selectedCharacter);
}

function MoveItemToOtherInventoryType(itemIdToMove, newLocation) {

    if (inventory.itemList[itemIdToMove] == null)
        return;
    var itemSize = SafeParseInt(inventory.itemList[itemIdToMove]['BoxSize']);

    if (inventory.InventorySystem[newLocation] == null)
        return;
    if (inventory.InventorySystem[newLocation].OpenInventorySlots < itemSize) {
        NegativeAlert(i18next.t('popups.move_item_error'));
        return;
    }
    UpdateCharacterElement("Items/" + itemIdToMove + "/InventoryType", newLocation);
}

function AddNewInventoryType(typeName, slotAmount) {
    inventory.InventorySystem[typeName] = {};
    inventory.InventorySystem[typeName].InventoryCarryingCapacity = slotAmount;
    inventory.InventorySystem[typeName].OpenInventorySlots = slotAmount;
    inventory.InventorySystem[typeName].InventorySlots = [];
    inventory.InventorySystem[typeName].InventorySlotsInUse = 0;
    inventory.InventorySystem[typeName].InventorySlotsInUseByDuplicated = 0;

    var toUpload = {};
    toUpload.InventoryCarryingCapacity = slotAmount;
    toUpload.OpenInventorySlots = slotAmount;
    toUpload.InventoryTypeName = i18next.t('newInventory');
    UpdateCharacterElement("InventorySystem/" + typeName, toUpload);

    //Refresh page to show change
    SelectCharacter(character.selectedCharacter);
}

function placeItemInFirstAvailableSlot(item, inventoryType) {
    if (inventory.InventorySystem[inventoryType] == null)
        inventoryType = 'backpack';
    const size = parseInt(item.dataset.size);
    for (const slot of inventory.InventorySystem[inventoryType].InventorySlots) {
        if (!slot.classList.contains("unusable") && !slot.hasChildNodes() && (inventory.InventorySystem[inventoryType].InventorySlotsInUse + size <= inventory.InventorySystem[inventoryType].InventoryCarryingCapacity)) {
            slot.appendChild(item);
            slot.dataset.itemSize = size;
            slot.classList.add("draggableSlot");
            inventory.InventorySystem[inventoryType].InventorySlotsInUse += size;
            updateSlotUsability(inventoryType);
            return;
        }
    }
    console.warn("No space for", item.dataset.id);
}

function updateSlotUsability(inventoryType) {

    let currentUsed = 0;
    for (const slot of inventory.InventorySystem[inventoryType].InventorySlots) {
        if (slot.hasChildNodes()) {
            const size = parseInt(slot.dataset.itemSize || 0);
            currentUsed += size;
        }
    }
    inventory.InventorySystem[inventoryType].InventorySlotsInUse = currentUsed + inventory.InventorySystem[inventoryType].InventorySlotsInUseByDuplicated;

    if (inventory.InventorySystem[inventoryType] == null)
        inventoryType = 'backpack';

    const remaining = inventory.InventorySystem[inventoryType].InventoryCarryingCapacity - inventory.InventorySystem[inventoryType].InventorySlotsInUse;
    let count = 0;
    for (const slot of inventory.InventorySystem[inventoryType].InventorySlots) {
        if (slot.hasChildNodes()) {
            slot.classList.remove("unusable");
            slot.classList.remove("addItemSlot");
            continue;
        }
        if (count < remaining) {
            slot.classList.remove("unusable");
            count++;
        } else {
            slot.classList.add("unusable");
            slot.classList.remove("addItemSlot");
        }
    }
}

function UpdateItemSlots(itemToFill) {

    //Reset calculated stats based on item data
    inventory.itemList = {};
    inventory.EquippedLightItems = [];
    if (lastKnownVariables['Arcane'] == null)
        lastKnownVariables['Arcane'] = [];
    var newTotalBlocks = 0;
    var newTotalStrikes = 0;
    var closeInspectingItem = true;
    if (lastKnownVariables['Armor'] == null)
        lastKnownVariables['Armor'] = [];
    lastKnownVariables['Armor']['Max'] = 0;
    lastKnownVariables['DamageReduction'] = 0;

    //Clear spelllist
    document.getElementById("SpellListID").innerHTML = "";

    //Reset calculated inventory variables

    inventory.inventoryDivs = {};
    inventoryList.innerHTML = null;

    //create inventory for each type
    for (const [key, value] of Object.entries(inventory.InventorySystem)) {
        //Reset open inventory slots so we can subtract them during item filling
        inventory.InventorySystem[key].OpenInventorySlots = inventory.InventorySystem[key].InventoryCarryingCapacity;
        inventory.InventorySystem[key].InventorySlots = [];
        inventory.InventorySystem[key].InventorySlotsInUse = 0;
        inventory.InventorySystem[key].InventorySlotsInUseByDuplicated = 0;
        const newInventory = document.createElement("div");
        newInventory.classList.add("Inventory")
        inventoryList.appendChild(newInventory);
        var totalSlots = Math.ceil(inventory.InventorySystem[key].InventoryCarryingCapacity / 10) * 10; //Round available slots to whole rows.
        if (totalSlots < 20) totalSlots = 20; //Allways minimal 20 slots to fill up inventory 
        newInventory.style = "grid-template-columns: repeat(" + (totalSlots / 10) + ", 1fr); grid-template-rows: repeat(10, 1fr);";
        for (let i = 0; i < totalSlots; i++) {
            const slot = document.createElement("div");
            slot.classList.add("slot");
            slot.classList.add("addItemSlot");
            slot.dataset.index = i;
            newInventory.appendChild(slot);
            inventory.InventorySystem[key].InventorySlots.push(slot);
        }
        inventory.inventoryDivs[key] = newInventory;
    }

    var itemsToCheck = [];
    for (const [key, value] of Object.entries(itemToFill)) {

        if (inventory.itemIDInspecting == key)
            closeInspectingItem = false;
        var item = value;
        item['Key'] = key;
        itemsToCheck.push(item);
    };

    //Order the list based on the indexes inside
    itemsToCheck.sort((a, b) => a['Index'] - b['Index']);
    var index = 0;
    var hasChangesInIndex = false;
    itemsToCheck.forEach(element => {
        if (element['Index'] == null)
            hasChangesInIndex = true;
        else if (element['Index'] != index)
            hasChangesInIndex = true;
        element['Index'] = index;
        index++;

        //Add this item to the current know item list
        inventory.itemList[element['Key']] = element;
    });

    //If there are any changes is the list not accounted for
    if (hasChangesInIndex) {
        //Update the new list and just trigger a reload
        UpdateCharacterElement("Items", inventory.itemList);
        return false;
    }

    //An item you were inspecting is no longer availabe
    if (inventory.itemIDInspecting != -1 && closeInspectingItem)
        inspectItemModal.style.display = "none";

    //Loop through all items to create grid buttons
    index = 0;

    var itemThatDoesntFit;
    var largestItemThatDoesntFit = 0;
    encounterWeapons = [];
    itemsToCheck.forEach(itemData => {

        let itemID = itemData['Key'];

        //Set variables for current iteration
        var thisItemBroken = SafeParseBool(itemData['IsBroken']);
        var thisItemEquipped = SafeParseBool(itemData['IsEquipped'])
        var thisItemMagical = SafeParseBool(itemData['IsMagical']);
        var thisItemName = itemData['ItemName'];
        var thisSpecialItemTag = itemData['SpecialItemTag'];
        var thisArcBlocks = SafeParseInt(itemData['ArcaneBlocks']);
        var thisArcStrikes = SafeParseInt(itemData['ArcaneStrikes']);
        var thisItemArmorValue = SafeParseInt(itemData['ArmorValue']);
        var thisItemWeaponValue = itemData['WeaponValue'];
        var thisItemDepletableLightDice = SafeParseInt(itemData['DepletableLightDice']);
        var thisItemPermanentLightDice = SafeParseInt(itemData['PermanentLightDice']);
        var thisIndividualItemSize = SafeParseInt(itemData['BoxSize']);
        var thisItemIsStoredIn = itemData['InventoryType'];

        //fallback for if the inventory doesn't exist.
        if (inventory.InventorySystem[thisItemIsStoredIn] == null)
            thisItemIsStoredIn = 'backpack';

        inventory.InventorySystem[thisItemIsStoredIn].OpenInventorySlots -= thisIndividualItemSize;
        if (inventory.InventorySystem[thisItemIsStoredIn].OpenInventorySlots < 0 && thisIndividualItemSize > largestItemThatDoesntFit) {
            itemThatDoesntFit = itemID;
            largestItemThatDoesntFit = thisIndividualItemSize;
        }

        const item = document.createElement("div");
        item.classList.add("item");
        item.classList.add("BlueFont");
        item.classList.add("CenterBlueText");
        item.classList.add("HoverEffect");

        //Add special colorings        
        var boxColorEffect = "";
        var textColorEffect = "";
        if (thisSpecialItemTag == "supply") { textColorEffect = "SupplyText"; boxColorEffect = "ItemBoxSupply"; }
        if (thisSpecialItemTag == "stress") { textColorEffect = "StressText"; boxColorEffect = "ItemBoxStressed"; }
        if (thisSpecialItemTag == "hard_stress") { textColorEffect = "StressText"; boxColorEffect = "ItemBoxStressed"; }

        if (thisItemEquipped) { boxColorEffect = "ItemBoxEquipped"; }
        if (thisItemBroken) { textColorEffect = "BrokenText"; boxColorEffect = "ItemBoxBroken"; }
        if (thisItemMagical) { textColorEffect = "SparklyText"; }
        if (boxColorEffect != "")
            item.classList.add(boxColorEffect);

        //Set the object size
        item.id = 'ItemBox' + itemID;
        item.dataset.id = itemID;
        item.dataset.size = thisIndividualItemSize; //Make sure it is always visual as at least one space

        //Item name P
        const itemNameText = document.createElement("p");
        item.appendChild(itemNameText);
        var dynamicFontSize = 2.2 - (thisItemName.length * .013);
        dynamicFontSize = Math.min(Math.max(dynamicFontSize, .2), .7);
        itemNameText.style.fontSize = dynamicFontSize + 'em';
        itemNameText.style.maxWidth = "75%";
        itemNameText.textContent = thisItemName;
        if (textColorEffect != "")
            itemNameText.classList.add(textColorEffect);

        //Item effect p
        const itemEffectText = document.createElement("p");
        item.appendChild(itemEffectText);
        itemEffectText.style.fontSize = .4 + 'em';
        itemEffectText.style.bottom = "5px";
        itemEffectText.style.left = "5px";
        itemEffectText.style.position = "absolute";
        if (textColorEffect != "")
            itemEffectText.classList.add(textColorEffect);

        //Status p
        const statusText = document.createElement("img");
        item.appendChild(statusText);
        statusText.style.width = "30px";
        statusText.style.right = "5px";
        statusText.style.position = "absolute";
        if (thisItemEquipped) {
            statusText.src = "./SVG/mailed-fist.svg";
            statusText.classList.add("SVGEquiped");
        }
        if (thisItemBroken) {
            statusText.src = "./SVG/broken-axe.svg";
            statusText.classList.add("SVGBroken");
        }
        if (thisSpecialItemTag == "supply") {
            statusText.src = "./SVG/swap-bag.svg";
            statusText.classList.add("SVGSupply");
        }
        if (thisSpecialItemTag == "stress") {
            statusText.src = "./SVG/surprised.svg";
            statusText.classList.add("SVGStress");
        }
        if (thisSpecialItemTag == "hard_stress") {
            statusText.src = "./SVG/screaming.svg";
            statusText.classList.add("SVGStress");
        }

        if (textColorEffect != "")
            statusText.classList.add(textColorEffect);

        //Arc blocks
        if (thisArcBlocks > 0) {
            if (thisItemEquipped)
                newTotalBlocks += thisArcBlocks;
            AppendItemEffect(itemEffectText, "fa-solid fa-hand-sparkles", thisArcBlocks);
        }

        //Arc strikes
        if (thisArcStrikes > 0) {
            if (thisItemEquipped)
                newTotalStrikes += thisArcStrikes;
            AppendItemEffect(itemEffectText, "fa-solid fa-hand-sparkles", thisArcStrikes);
        }

        //Armor
        if (thisItemArmorValue > 0) {
            if (thisItemEquipped)
                lastKnownVariables['Armor']['Max'] += thisItemArmorValue;
            AppendItemEffect(itemEffectText, "fa-solid fa-shield", itemData['ArmorValue']);
        }

        //Damage reflection
        var thisItemDamageReduction = SafeParseInt(itemData['DamageReduction']);
        if (thisItemDamageReduction > 0) {
            if (thisItemEquipped)
                lastKnownVariables['DamageReduction'] += thisItemDamageReduction;
            AppendItemEffect(itemEffectText, "fa-solid fa-circle-minus", itemData['DamageReduction']);
        }

        //Weapon value
        var weaponValueText = String(thisItemWeaponValue ?? "").trim();
        if (weaponValueText != "" && weaponValueText != "0") {

            var weaponDamage = thisItemBroken ? 1 : thisItemWeaponValue;

            //Check if this item can deal damage
            if (thisItemEquipped)
                encounterWeapons.push({ id: itemID, name: thisItemName, damage: weaponDamage });
            AppendItemEffect(itemEffectText, "fa-solid fa-burst", weaponDamage);
        }

        //Light dice
        if (thisItemDepletableLightDice > 0 || thisItemPermanentLightDice > 0) {
            if (thisItemEquipped) {
                inventory.EquippedLightItems.push(itemID);
            }
            AppendItemEffect(itemEffectText, "fa-solid fa-sun", (thisItemDepletableLightDice + thisItemPermanentLightDice));
        }

        //Spells
        var spellsToCheck = itemData['Spells'];
        if (spellsToCheck != null && ItemSpellsEnabled(itemData)) {
            var spellAmount = Object.keys(itemData['Spells']).length;
            AppendItemEffect(itemEffectText, "fa-solid fa-wand-magic", spellAmount, false);

            //Create div with reference to item
            var clickDiv = document.createElement('div');
            const spellSourceText = clickDiv.appendChild(CreateElement("p", "", "in " + thisItemName));
            spellSourceText.style.textAlign = "center";
            clickDiv.className = "HoverEffect";
            document.getElementById('SpellListID').appendChild(clickDiv);
            clickDiv.addEventListener("click", function (event) {
                InspectItem(itemID);
            });
            var spellsAreNotes = itemData['SpellMode'] != "scroll" && itemData['SpellMode'] != "spellbook";
            for (const [key, value] of Object.entries(spellsToCheck)) {
                var spellName = value['SpellName'];
                var traitEffect = value['SpellEffect'];

                var spellLevel = SafeParseInt(value['SpellLevel']);
                var canCastSpell = false;
                if (spellLevel > 0)
                    if (GetSpellPower(lastKnownVariables['Stats']['WIL']) < spellLevel)
                        canCastSpell = true;

                const div = document.createElement('div');
                div.className = "SpellSlot smallMargin" + (canCastSpell ? " cantCastSpell" : "") + (spellsAreNotes ? " NotesSpell" : "");
                div.id = "SpellSlot" + key;

                div.appendChild(CreateElement("b", "BoldTitle", spellName));
                if (spellLevel > 0)
                    div.appendChild(CreateElement("span", "SpellLevelBadge", i18next.t('short_words.level_condensed') + " " + spellLevel));
                div.appendChild(document.createElement("br"));
                AppendSpellEffect(div, traitEffect, lastKnownVariables['Stats']['WIL']);
                clickDiv.appendChild(div);
            }
        }

        //Item size indication for items larger than 1
        if (thisIndividualItemSize > 1 || thisIndividualItemSize == 0) {
            const itemSizeText = document.createElement("p");
            item.appendChild(itemSizeText);
            itemSizeText.style.fontSize = .4 + 'em';
            itemSizeText.style.top = "5px";
            itemSizeText.style.left = "5px";
            itemSizeText.style.position = "absolute";
            itemSizeText.textContent = thisIndividualItemSize + " slots";
        }

        //Actually place the grid tile
        placeItemInFirstAvailableSlot(item, thisItemIsStoredIn);

        item.onclick = () => {
            InspectItem(itemID);
        };

        //Set tooltips
        var itemExtraInfo = itemData['ExtraInfo'];
        if (itemExtraInfo == null)
            itemExtraInfo = "";
        if (itemTipInstances[index] != null)
            itemTipInstances[index].destroy();
        if (itemExtraInfo.length > 0) {
            itemTipInstances[index] = tippy('#ItemBox' + itemID, { content: itemExtraInfo, })[0];
        }
        index++
    });

    //A weapon that is no longer equipped can't stay selected
    if (encounterWeaponSelected != manualWeaponID && !encounterWeapons.some(weapon => weapon.id == encounterWeaponSelected))
        encounterWeaponSelected = null;
    RenderEncounterDamage();

    if (itemThatDoesntFit != null) {

        ConfirmWindowPopup(i18next.t('popups.inventory_full_fallback_error', { itemName: inventory.itemList[itemThatDoesntFit]['ItemName'] }), function () {
            delete inventory.itemList[itemThatDoesntFit];
            UpdateCharacterElement("Items", inventory.itemList);
        });
    }

    //Update all current inventory spaces
    const inventoryButtonDiv = document.getElementById('InventoryButtonRow');
    inventoryButtonDiv.innerHTML = "";
    var OpenInventoryUpdate = [];
    for (const [key, value] of Object.entries(inventory.InventorySystem)) {

        //Force the inventory to show even if there are no slots filled
        if (inventory.InventorySystem[key].InventoryCarryingCapacity == inventory.InventorySystem[key].OpenInventorySlots)
            updateSlotUsability(key);

        //Add button to toggle inventories
        const newButton = document.createElement("button");
        newButton.classList.add('ModuleButton');
        newButton.classList.add('type-button');
        newButton.id = key + "OpenButton";
        if (key == 'backpack') inventory.InventorySystem[key].InventoryTypeName = i18next.t('short_words.backpack');
        if (inventory.InventorySystem[key].InventoryTypeName == null) inventory.InventorySystem[key].InventoryTypeName = "??";
        const slotCount = CreateElement("div", "", "(" + (inventory.InventorySystem[key].InventoryCarryingCapacity - inventory.InventorySystem[key].OpenInventorySlots) + "/" + inventory.InventorySystem[key].InventoryCarryingCapacity + ")");
        if (inventory.InventorySystem[key].OpenInventorySlots <= 0)
            slotCount.style.color = "#742424";
        newButton.replaceChildren(CreateElement("div", "", inventory.InventorySystem[key].InventoryTypeName), slotCount);
        newButton.addEventListener("click", function (event) {
            OpenInventoryType(key, true);
        });
        inventoryButtonDiv.appendChild(newButton);
        OpenInventoryUpdate.push({
            key: "InventorySystem/" + key + "/OpenInventorySlots",
            value: inventory.InventorySystem[key].OpenInventorySlots,
            isBasic: false
        });
    }

    UpdateCharacterElements(OpenInventoryUpdate);

    //Add + button at the end to add more inventory types
    const addTypeButton = document.createElement("button");
    addTypeButton.classList.add('ModuleButton');
    addTypeButton.id = "addInventoryTypeButton";
    SetTranslatedText(addTypeButton, 'addNewInventoryType');
    addTypeButton.addEventListener("click", function (event) {
        AddNewInventoryType(GetUniqueID(), 10);
    });
    inventoryButtonDiv.appendChild(addTypeButton);

    //Create the sortable for each inventory type        
    for (const [key, value] of Object.entries(inventory.inventoryDivs)) {
        Sortable.create(value,
            {
                animation: 50,
                draggable: ".draggableSlot",
                swap: true,
                onMove: (evt, originalEvent) => {
                    UpdateSwapPreview(originalEvent);
                    return false;
                },
                onStart: (evt) => {
                    draggedItemId = evt.item.firstElementChild.id;
                    StartSwapPreview(evt.from, evt.item);

                    // Enable drop behavior and hover effects on buttons
                    document.querySelectorAll('.type-button').forEach(button => {
                        button.addEventListener('dragover', handleDragOver);
                        button.addEventListener('dragleave', handleDragLeave);
                        button.addEventListener('drop', onDrop);
                    });
                },
                onEnd: function (evt) {
                    const swapTarget = EndSwapPreview();

                    // Cleanup (optional)
                    document.querySelectorAll('.type-button').forEach(button => {
                        button.removeEventListener('dragover', handleDragOver);
                        button.removeEventListener('dragleave', handleDragLeave);
                        button.removeEventListener('drop', onDrop);
                        button.classList.remove('drop-hover'); // clear visual
                    });

                    if (inventorySlotDroppedOnButton != null) {
                        //Ignore the rest if the item is dropped on a new inventory type
                        inventorySlotDroppedOnButton = null;
                        return;
                    }

                    draggedItemId = null;

                    if (swapTarget == null)
                        return;

                    const draggedID = evt.item.firstElementChild.dataset.id;
                    const targetID = swapTarget.firstElementChild.dataset.id;
                    UpdateCharacterElements([
                        { key: "Items/" + draggedID + "/Index", value: inventory.itemList[targetID].Index, isBasic: false },
                        { key: "Items/" + targetID + "/Index", value: inventory.itemList[draggedID].Index, isBasic: false }
                    ]);
                }
            });
    }

    //Setup spells
    if (!document.getElementById("SpellListID").hasChildNodes()) {
        document.getElementById("SpellListID").replaceChildren(CreateElement("p", "BlueFont smallMargin", i18next.t('no_spells_error')));
    }

    //Enter new total arcane stuff
    lastKnownVariables['Arcane']['TotalBlocks'] = newTotalBlocks;
    lastKnownVariables['Arcane']['TotalStrikes'] = newTotalStrikes;

    //Set to open the 'add item' tab on empty item clicks
    const boxes = document.querySelectorAll('.addItemSlot');
    boxes.forEach(box => {
        box.addEventListener('click', function () { OpenToolkitTab("Items", true) });
    });
    if (inventory.currentOpenInventory == "")
        inventory.currentOpenInventory = "backpack";
    OpenInventoryType(inventory.currentOpenInventory);
}

//Handle dragging inventory buttons over other inventory types to transfer the items
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drop-hover'); // visual feedback
}
function handleDragLeave(e) {
    e.currentTarget.classList.remove('drop-hover');
}
let draggedItemId = null;
let inventorySlotDroppedOnButton = null;
function onDrop(e) {
    e.preventDefault();
    inventorySlotDroppedOnButton = e.currentTarget;
    MoveItemToOtherInventoryType(draggedItemId.replace(/^ItemBox/, ''), inventorySlotDroppedOnButton.id.replace(/OpenButton$/, ''))
}

//Swap preview while dragging inventory slots
let swapDrag = null;
function StartSwapPreview(container, draggedSlot) {
    const containerRect = container.getBoundingClientRect();
    const slots = [...container.querySelectorAll('.draggableSlot')].map(slot => {
        const rect = slot.getBoundingClientRect();
        return { slot, x: rect.left - containerRect.left, y: rect.top - containerRect.top, w: rect.width, h: rect.height };
    });
    swapDrag = { container, slots, origin: slots.find(s => s.slot == draggedSlot), target: null };
    container.classList.add('swapDragging');
}

function UpdateSwapPreview(pointerEvent) {
    if (swapDrag == null || pointerEvent == null || pointerEvent.clientX == null)
        return;
    const containerRect = swapDrag.container.getBoundingClientRect();
    const px = pointerEvent.clientX - containerRect.left;
    const py = pointerEvent.clientY - containerRect.top;
    const hovered = swapDrag.slots.find(s => px >= s.x && px < s.x + s.w && py >= s.y && py < s.y + s.h);
    if (hovered == null || hovered == swapDrag.target)
        return;

    ClearSwapPreviewTransforms();
    if (hovered == swapDrag.origin) {
        swapDrag.target = null;
        return;
    }
    const origin = swapDrag.origin;
    swapDrag.target = hovered;
    hovered.slot.style.transform = `translate(${origin.x - hovered.x}px, ${origin.y - hovered.y}px)`;
    origin.slot.style.transform = `translate(${hovered.x - origin.x}px, ${hovered.y - origin.y}px)`;
}

function ClearSwapPreviewTransforms() {
    swapDrag.origin.slot.style.transform = "";
    if (swapDrag.target != null)
        swapDrag.target.slot.style.transform = "";
}

function EndSwapPreview() {
    if (swapDrag == null)
        return null;
    ClearSwapPreviewTransforms();
    swapDrag.container.classList.remove('swapDragging');
    const target = swapDrag.target?.slot ?? null;
    swapDrag = null;
    return target;
}

function removeElementsByClass(className) {
    const elements = document.getElementsByClassName(className);
    while (elements.length > 0) {
        elements[0].parentNode.removeChild(elements[0]);
    }
}

//Guards writes against a character deleted elsewhere
function SelectedCharacterExists() {
    return character.selectedCharacter != -1 &&
        character.firebaseCharacterBasic?.[character.selectedCharacter] != null;
}

function UpdateCharacterElement(keyToChange, valueToChange, isBasicElement = false) {
    if (!SelectedCharacterExists())
        return;

    const REF = ref(fb.db, "Parties/" + session.currentPartyID + "/Characters" + (isBasicElement ? "Basic" : "") + "/" + character.selectedCharacter + "/" + keyToChange);
    set(REF, valueToChange);
}

//How to use (no arrays)
//UpdateCharacterElements([
//    { key: "health", value: 10, isBasic: false },
//   { key: "stamina", value: 5, isBasic: false },
//   { key: "name", value: "Thorne", isBasic: true }
//]);
function UpdateCharacterElements(updateItems) {
    if (!SelectedCharacterExists() || !Array.isArray(updateItems) || updateItems.length === 0)
        return;

    const updates = {};

    for (const { key, value, isBasic } of updateItems) {
        const basePath = "Parties/" + session.currentPartyID + "/Characters" + (isBasic ? "Basic" : "") + "/" + character.selectedCharacter + "/";
        updates[basePath + key] = value;
    }

    const rootRef = ref(fb.db);
    update(rootRef, updates);
}

function RemoveCharacterElement(keyToChange, isBasicElement = false) {
    remove(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters" + (isBasicElement ? "Basic" : "") + "/" + character.selectedCharacter + "/" + keyToChange));
}

//Click events
//TOOLKIT BUTTONS
var activeToolkitTab = "HD";
var toolkitTabButtons = ["HD", "XP", "Gold", "DownTime", "Restore", "Items", "CharacterSettings", "Notes"];
toolkitTabButtons.forEach(element => {
    document.getElementById("toolkitTabButton" + element).addEventListener("click", function (event) {
        OpenToolkitTab(element);
    });
});

document.getElementById("traitsTitle").addEventListener("click", function (event) {
    let newTrait = {};
    newTrait["TraitName"] = i18next.t('trait_name_title');
    newTrait["TraitEffect"] = i18next.t('trait_effect_title');
    AddTrait(newTrait, true);
});

//Keep the last opened tab open, unless this character can't use it
function OpenLastToolkitTab() {
    if (document.getElementById('toolkitTabButton' + activeToolkitTab).style.display == "none")
        activeToolkitTab = toolkitTabButtons.find(tab => document.getElementById('toolkitTabButton' + tab).style.display != "none");
    OpenToolkitTab(activeToolkitTab);
}

//One toolkit tab is always open, opening a tab resets its content
function OpenToolkitTab(tabToActivate, scrollIntoView = false) {
    CollapseAllToolTabs();
    activeToolkitTab = tabToActivate;
    var tabButton = document.getElementById('toolkitTabButton' + tabToActivate);
    tabButton.classList.add("isSelected");
    tabButton.setAttribute('aria-selected', true);
    document.getElementById('toolkitTab' + tabToActivate).style.display = "block";

    if (scrollIntoView)
        tabButton.scrollIntoView({ top: 0, behavior: 'smooth' });

    if (tabToActivate == "DownTime" || tabToActivate == "Restore")
        UpdateRestoreText();

    //Reset all content to stock
    //Wounds, xp and gold
    ResetHarmPage();
    if (toolkitControls.researchLevel != null) {
        toolkitControls.researchLevel.setValue(1);
        toolkitControls.useSupply.setValue(true);
    }
    toolkitSpellResearchLevelChanged();
    UpdateRepairArmorSupplyLock();
    ResetXPPage();
    ResetGoldPage();
    UpdateCharacterSettingsPage();
}

function ResetDiceRollInfo(hideResults) {
    //Reset roll info
    const rbs = document.querySelectorAll('input[name="skillcheck"]');
    for (var i = 0; i < rbs.length; i++) {
        rbs[i].checked = false;
    }

    if (hideResults) {
        document.getElementById("blunderButton").style.display = "none";
        document.getElementById("acceptAndCloseDiceRollButton").style.display = "none";
        document.getElementById("pushForStressButton").style.display = "none";
        document.getElementById("addBuffButton").style.display = "none";
        document.getElementById("addBreakButton").style.display = "none";
    }
}

function CollapseAllToolTabs() {
    toolkitTabButtons.forEach(element => {
        document.getElementById('toolkitTabButton' + element).classList.remove("isSelected");
        document.getElementById('toolkitTabButton' + element).setAttribute('aria-selected', false);
        document.getElementById('toolkitTab' + element).style.display = "none";
    });
}

//EDIT CONTENT BUTTONS
document.getElementById("CharacterNameButton").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('character_name_title'), lastKnownVariables['CharacterName']);
    if (person == null || person == "" || person == lastKnownVariables['CharacterName']) {
        //text = "User cancelled the prompt.";
    } else {
        person = LimitStringLength(person);
        AddToLog(i18next.t('character_new_name', { oldName: lastKnownVariables['CharacterName'], newName: person }));
        UpdateCharacterElement("CharacterName", person, true);
    }
});

document.getElementById("UserNameButton").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('user_name_title'), lastKnownVariables['PlayerName']);
    if (person == null || person == "" || person == lastKnownVariables['CharacterName']) {
        //text = "User cancelled the prompt.";
    } else {
        person = LimitStringLength(person);
        AddToLog(i18next.t('character_new_user', { characterName: lastKnownVariables['CharacterName'], newUser: person }));
        UpdateCharacterElement("User", person);
    }
});

document.getElementById("loyalToButton").addEventListener("click", inputEvt => {

    OpenCharacterSelectScreen((lastKnownVariables['CharacterType'] == "Vehicle" || lastKnownVariables['CharacterType'] == "Storage") ? i18next.t('ownedby_selectnew_title', { characterName: lastKnownVariables['CharacterName'] }) : i18next.t('loyalto_selectnew_title', { characterName: lastKnownVariables['CharacterName'] }), "selectNewLoyalty", true);
});

//Character type
dropdownsCharTypes.forEach(function (characterType) {
    document.getElementById(`DropdownType${characterType}`).addEventListener("click", function () {
        ChangeCharacterType(characterType);
    });
});

function ChangeCharacterType(newCharacterType) {
    UpdateCharacterElement('characterType', newCharacterType, true);
    SelectCharacter(character.selectedCharacter);
}

//Character state
const dropdownsStates = ["Active", "Unconscious", "Away", "Retired", "Dead"];
dropdownsStates.forEach(function (characterState) {
    document.getElementById(`DropdownState${characterState}`).addEventListener("click", function () {
        ChangeCharacterState(characterState);
    });
});

function ChangeCharacterState(newCharacterState) {
    UpdateCharacterElement('characterState', newCharacterState, true);
}

//Hireling proffesions
dropdownsHirlingProfessions.forEach(function (professionType) {
    document.getElementById("DropdownHirelingType" + professionType).addEventListener("click", function () {
        UpdateCharacterElement('HirelingProffesion', professionType, true);
    });
});

document.getElementById("SKILLString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter skill level.", lastKnownVariables['Stats']['SKILL']);
    if (person == null || person == "") {
        //text = "User cancelled the prompt.";
    } else {
        var skillValue = SafeParseInt(person, 1, 8);
        var Stats = [];
        Stats['STR'] = skillValue;
        Stats['DEX'] = skillValue;
        Stats['WIL'] = skillValue;
        UpdateCharacterElement("Stats", Stats);
    }
});

//Drain all pending stat/HD amounts from the harm page at once
function ApplyDrain(amounts) {
    var characterName = lastKnownVariables['CharacterName'];
    var isPlayer = lastKnownVariables['CharacterType'] == "Player";
    var died = false;
    var updates = [];

    var drainedStats = characterStats.filter(stat => amounts[stat] > 0);
    if (drainedStats.length > 0) {
        var newStats = {};
        characterStats.forEach(stat => {
            newStats[stat] = SafeParseInt(lastKnownVariables['Stats'][stat]);
            newStats[stat + 'Drain'] = SafeParseInt(lastKnownVariables['Stats'][stat + 'Drain']);
        });
        drainedStats.forEach(stat => {
            var translatedStatString = i18next.t(stat.toLowerCase() + '_title');
            var newValue = newStats[stat] - amounts[stat];
            if (newValue < 1) {
                died = true;
                newStats[stat] = 0;
                AddToLog(i18next.t('stat_drain_fatal', { characterName: characterName, drainedStat: translatedStatString }));
            }
            else {
                newStats[stat] = newValue;
                newStats[stat + 'Drain'] += amounts[stat];
                SetStatistic(stat + "Drained", amounts[stat]);
                AddToLog(i18next.t('stat_drain_success', { characterName: characterName, drainedStat: translatedStatString, newStatLevel: newValue }));
            }
        });
        //Stats of non-players are synced, they all follow STR
        if (!isPlayer) {
            characterStats.forEach(stat => {
                newStats[stat] = newStats['STR'];
                newStats[stat + 'Drain'] = newStats['STRDrain'];
            });
        }
        UpdateCharacterElement("Stats", newStats);
    }

    if (amounts['HD'] > 0) {
        var newHD = SafeParseInt(lastKnownVariables['HD']) - amounts['HD'];
        var newHDDrain = SafeParseInt(lastKnownVariables['HDDrain']);
        if (newHD < 1) {
            died = true;
            newHD = 0;
            AddToLog(i18next.t('hd_drain_fatal', { characterName: characterName }));
        }
        else {
            newHDDrain += amounts['HD'];
            AddToLog(i18next.t('hd_drain_success', { characterName: characterName, newHD: newHD }));
        }
        SetStatistic("HDDrained", amounts['HD']);
        lastKnownVariables['HD'] = newHD;
        lastKnownVariables['HDDrain'] = newHDDrain;
        updates.push({ key: "HDDrain", value: newHDDrain, isBasic: true });
        updates.push({ key: "HD", value: newHD, isBasic: true });
    }

    if (died)
        updates.push({ key: "characterState", value: "Dead", isBasic: true });
    if (updates.length > 0)
        UpdateCharacterElements(updates);
}

document.getElementById("STRString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('popups.edit_str_confirm'), lastKnownVariables['Stats']['STR']);

    var slotsChanged = lastKnownVariables['Stats']['STR'] - person;

    //The backpack scales with STR, check if there are any items that get deleted this way
    if (slotsChanged > inventory.InventorySystem['backpack'].OpenInventorySlots) {
        NegativeAlert(i18next.t('popups.change_str_inventory_error', { strChange: slotsChanged, moreSlots: (slotsChanged - inventory.InventorySystem['backpack'].OpenInventorySlots) }));
        return;
    }

    if (person == null || person == "") {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElements([
            { key: "Stats/STR", value: SafeParseInt(person, 0, 8), isBasic: false },
            { key: "Stats/STRDrain", value: 0, isBasic: false }
        ]);
    }
});

document.getElementById("DEXString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('popups.edit_dex_confirm'), lastKnownVariables['Stats']['DEX']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElements([
            { key: "Stats/DEX", value: SafeParseInt(person, 0, 8), isBasic: false },
            { key: "Stats/DEXDrain", value: 0, isBasic: false }
        ]);
    }
});

document.getElementById("WILString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('popups.edit_wil_confirm'), lastKnownVariables['Stats']['WIL']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElements([
            { key: "Stats/WIL", value: SafeParseInt(person, 0, 8), isBasic: false },
            { key: "Stats/WILDrain", value: 0, isBasic: false }
        ]);
    }
});

document.getElementById("CurrentHDString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt(i18next.t('popups.edit_hd_confirm'), lastKnownVariables['HD']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElements([
            { key: "HD", value: SafeParseInt(person, 0, 10), isBasic: true },
            { key: "HDDrain", value: 0, isBasic: true }
        ]);
    }
});

document.getElementById("WoundsString").addEventListener("click", inputEvt => {
    let text;
    var oldValue = lastKnownVariables['Wounds'];
    let person = prompt(i18next.t('popups.edit_wounds_confirm'), oldValue);

    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        var newValue = SafeParseInt(person);
        var difference = newValue - oldValue;
        if (difference > 0)
            SetStatistic("Healed", Math.abs(difference));
        if (difference < 0)
            SetStatistic("DamageTaken", Math.abs(difference));

        UpdateCharacterElement("Wounds", newValue, true);
        toolkitDamageAmountChanged();
    }
});

document.getElementById("CurrentArmorString").addEventListener("click", inputEvt => {
    OpenToolkitTab("Restore", true);
});

document.getElementById("StoredGoldBox").addEventListener("click", inputEvt => {
    OpenToolkitTab("Gold", true);
});

document.getElementById("XPBox").addEventListener("click", inputEvt => {
    OpenToolkitTab("XP", true);
});

document.getElementById('ChangeImageButton').addEventListener('click', function () {
    if (character.selectedCharacter == -1)
        return;
    document.getElementById('imageInput').click();
});
document.getElementById('imageInput').addEventListener('change', function (event) {
    UploadImageToImgur(event.target.files[0], function (returnInfo) {
        if (returnInfo != null) {
            UpdateCharacterElement("CharacterImageLink", returnInfo, true);
            SetPortraitPreview(returnInfo.token.url);
            InformationAlert(i18next.t('popups.upload_image_success'), "New image", false);
        }
        else
            NegativeAlert(i18next.t('popups.upload_image_error'));
    });
});
document.getElementById('DeleteImageButton').addEventListener('click', function () {
    if (character.selectedCharacter == -1)
        return;
    ConfirmWindowPopup(i18next.t('popups.upload_image_revert_default'), function () {
        DeleteCurrentCharacterImage();
        RemoveCharacterElement("CharacterImageLink", true);
        SetPortraitPreview(null);
    });
});

//TOOLKIT STUFF
//===================================================================================================
//===================================================================================================

//TAKE DAMAGE
//===================================================================================================
var currentWoundDamage = 0;
var currentArmorDamage = 0;

function toolkitDamageAmountChanged() {

    if (character.selectedCharacter == -1 || harmControls.incoming == null)
        return;

    var useArmor = !harmControls.ignoreArmor.getValue();
    var useShields = !harmControls.ignoreShields.getValue();

    var damageAmount = harmControls.incoming.getValue();
    var damageReduced = useShields ? SafeParseInt(lastKnownVariables['DamageReduction']) : 0;
    damageAmount = Math.max(1, damageAmount - damageReduced);
    var currentArmor = SafeParseInt(lastKnownVariables['Armor']?.['Current']);

    document.getElementById('ignoreArmorRow').style.display = currentArmor > 0 ? "" : "none";
    document.getElementById('ignoreShieldsRow').style.display = SafeParseInt(lastKnownVariables['DamageReduction']) > 0 ? "" : "none";

    //Calculate damage
    currentWoundDamage = damageAmount - (useArmor ? currentArmor : 0);
    if (currentWoundDamage < 0)
        currentWoundDamage = 0;
    if (damageAmount >= currentArmor)
        currentArmorDamage = currentArmor;
    else
        currentArmorDamage = damageAmount;

    if (currentArmorDamage < 0 || !useArmor)
        currentArmorDamage = 0;

    //Set the button text
    var takeDamageButton = document.getElementById('takeDamageButton');
    if (currentArmorDamage < 1)
        takeDamageButton.textContent = i18next.t('take_wounds_button', { count: currentWoundDamage });
    else if (currentWoundDamage < 1)
        takeDamageButton.textContent = i18next.t('damage_armor_button', { armorDamage: currentArmorDamage });
    else
        takeDamageButton.textContent = i18next.t('take_wounds_and_damage_armor_button', { count: currentWoundDamage, armorDamage: currentArmorDamage });

    if (gm.selectedEnemy != -1 && Object.keys(gm.activeEnemies).length > 0)
        takeDamageButton.textContent += " " + i18next.t('negative_effect_button_enemy_add', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] });

    //Calculate chance of death
    var infoLines = [];
    if (damageReduced > 0)
        infoLines.push(i18next.t('damage_reduced_title', { damageReduced: damageReduced }));
    var totalDamage = lastKnownVariables['Wounds'] + currentWoundDamage;
    var percentChanceOfDying = DeathChancePercent(totalDamage, SafeParseInt(lastKnownVariables['HD']), GetTraitModifier('death_die_mod')['Result']);
    if (currentWoundDamage < 1)
        percentChanceOfDying = 0;
    if (percentChanceOfDying <= 0)
        infoLines.push(i18next.t('take_damage_no_danger_title'));
    else if (percentChanceOfDying < 100)
        infoLines.push(i18next.t('take_damage_percent_danger_title', { percentChanceOfDying: percentChanceOfDying }));
    else
        infoLines.push(CreateElement("strong", "", i18next.t('take_damage_dead_title')));

    //Output info to html
    var infoElement = document.getElementById('ToolkitTakeDamageInfo');
    infoElement.replaceChildren();
    infoLines.forEach((line, index) => {
        if (index > 0)
            infoElement.appendChild(document.createElement("br"));
        infoElement.append(line);
    });
    infoElement.classList.toggle('isDanger', percentChanceOfDying > 0);
}

function ResetHarmPage() {
    if (harmControls.incoming == null)
        return;
    harmControls.incoming.setValue(1);
    harmControls.ignoreArmor.setValue(false);
    harmControls.ignoreShields.setValue(false);
    for (const stepper of Object.values(harmControls.drain))
        stepper.setValue(0);
    harmControls.stress.setValue(0);
    harmControls.hardStress.setValue(0);
    UpdateHarmLimits();
    toolkitDamageAmountChanged();
}

//Clamp drain and stress steppers to what the character can take
function UpdateHarmLimits() {
    if (harmControls.incoming == null || character.selectedCharacter == -1 || lastKnownVariables['Stats'] == null)
        return;

    var isPlayer = lastKnownVariables['CharacterType'] == "Player";
    var openSlots = SafeParseInt(inventory.InventorySystem['backpack']?.OpenInventorySlots);

    //Non-players have one synced skill, shown on the STR row
    document.getElementById('drainDEXRow').style.display = isPlayer ? "" : "none";
    document.getElementById('drainWILRow').style.display = isPlayer ? "" : "none";
    var strLabel = document.getElementById('drainSTRLabel');
    strLabel.setAttribute('static-i18n', isPlayer ? 'strength_title' : 'skill_title');
    strLabel.textContent = i18next.t(isPlayer ? 'strength_title' : 'skill_title');

    //Draining STR shrinks the backpack, a non-fatal drain needs a free slot per point
    var currentSTR = SafeParseInt(lastKnownVariables['Stats']['STR']);
    var maxSTR = (!isPlayer || openSlots >= currentSTR - 1) ? currentSTR : openSlots;
    harmControls.drain['STR'].setLimits(0, maxSTR);
    harmControls.drain['DEX'].setLimits(0, isPlayer ? SafeParseInt(lastKnownVariables['Stats']['DEX']) : 0);
    harmControls.drain['WIL'].setLimits(0, isPlayer ? SafeParseInt(lastKnownVariables['Stats']['WIL']) : 0);
    harmControls.drain['HD'].setLimits(0, SafeParseInt(lastKnownVariables['HD']));

    var pendingDrain = GetPendingDrain();
    var isFatal = characterStats.some(stat => pendingDrain[stat] > 0 && pendingDrain[stat] >= SafeParseInt(lastKnownVariables['Stats'][stat]))
        || (pendingDrain['HD'] > 0 && pendingDrain['HD'] >= SafeParseInt(lastKnownVariables['HD']));
    var drainNotice = document.getElementById('drainNotice');
    drainNotice.textContent = isFatal ? i18next.t('drain_fatal_warning', { characterName: lastKnownVariables['CharacterName'] }) : "";
    drainNotice.style.display = isFatal ? "" : "none";
    document.getElementById('applyDrainButton').disabled = !Object.values(pendingDrain).some(amount => amount > 0);

    //Stress shares the free backpack slots, one past them knocks the character out
    var stressCap = Math.max(0, openSlots) + 1;
    harmControls.stress.setLimits(0, stressCap - harmControls.hardStress.getValue());
    harmControls.hardStress.setLimits(0, stressCap - harmControls.stress.getValue());
    var knocksOut = harmControls.stress.getValue() + harmControls.hardStress.getValue() > openSlots;
    var stressNotice = document.getElementById('stressNotice');
    if (knocksOut)
        stressNotice.textContent = i18next.t('stress_unconscious_warning', { characterName: lastKnownVariables['CharacterName'] });
    else
        stressNotice.textContent = openSlots < 1 ? i18next.t('stress_slots_none') : i18next.t('stress_slots_free', { count: openSlots });
    stressNotice.classList.toggle('isDanger', openSlots < 1 || knocksOut);
    document.getElementById('applyStressButton').disabled = harmControls.stress.getValue() + harmControls.hardStress.getValue() < 1;

    toolkitDamageAmountChanged();
}

function GetPendingDrain() {
    var amounts = {};
    for (const [stat, stepper] of Object.entries(harmControls.drain))
        amounts[stat] = stepper.getValue();
    return amounts;
}

document.getElementById('applyDrainButton').addEventListener('click', () => {
    ApplyDrain(GetPendingDrain());
    for (const stepper of Object.values(harmControls.drain))
        stepper.setValue(0);
    UpdateHarmLimits();
});

document.getElementById('applyStressButton').addEventListener('click', () => {
    var stressAmount = harmControls.stress.getValue();
    var hardStressAmount = harmControls.hardStress.getValue();
    var characterName = lastKnownVariables['CharacterName'];
    if (stressAmount > 0 && AddStress(stressAmount))
        InformationAlert(i18next.t('popups.character_got_stressed', { characterName: characterName }));
    if (hardStressAmount > 0 && AddHardStress(hardStressAmount))
        InformationAlert(i18next.t('popups.character_got_hard_stressed', { characterName: characterName }));
    harmControls.stress.setValue(0);
    harmControls.hardStress.setValue(0);
    UpdateHarmLimits();
});

//Chance that HD d6 plus the death modifier total at or below the wounds
function DeathChancePercent(wounds, hitDice, deathMod) {
    if (hitDice < 1)
        return 100;
    var totals = [1];
    for (let die = 0; die < hitDice; die++) {
        var next = new Array(totals.length + 6).fill(0);
        totals.forEach((ways, total) => {
            for (let face = 1; face <= 6; face++)
                next[total + face] += ways;
        });
        totals = next;
    }
    var fatal = 0;
    totals.forEach((ways, total) => {
        if (total + deathMod <= wounds)
            fatal += ways;
    });
    var chance = fatal / Math.pow(6, hitDice);
    if (chance <= 0) return 0;
    if (chance >= 1) return 100;
    return Math.min(99, Math.max(1, Math.round(chance * 100)));
}

document.getElementById('takeDamageButton').addEventListener('click', (event) => {
    TakePlayerDamage();
});

function TakePlayerDamage() {

    var deathMod = GetTraitModifier('death_die_mod')['Result'];
    var checkIfDead = lastKnownVariables['Wounds'] + currentWoundDamage >= SafeParseInt(lastKnownVariables['HD']) + deathMod;

    if (currentWoundDamage < 1)
        checkIfDead = false;

    if (checkIfDead) {
        MakeDeathRoll('character_death_roll_check');
    }
    else
        PlayerDamageResult(false, 999);
}

function MakeDeathRoll(rollingReason) {
    RollDice(lastKnownVariables['HD'] + "d6", i18next.t('popups.' + rollingReason, { characterName: lastKnownVariables['CharacterName'], beatRoll: (lastKnownVariables['Wounds'] + currentWoundDamage - GetTraitModifier('death_die_mod')['Result'] + 1) }), function (rollResult) {

        var isdead = (rollResult.total + GetTraitModifier('death_die_mod')['Result'] <= (lastKnownVariables['Wounds'] + currentWoundDamage));
        var resultText = isdead ? i18next.t('deathroll_will_kill') : i18next.t('deathroll_will_save');

        console.log("rollResult.total: " + rollResult.total);
        console.log("lastKnownVariables['Wounds']: " + lastKnownVariables['Wounds']);
        console.log("currentWoundDamage: " + currentWoundDamage);
        console.log("isdead: " + isdead);

        if (SafeParseBool(lastKnownVariables['IsRelaxed'])) {
            resultText += "\n" + i18next.t('deathroll_relaxed');
            document.getElementById("relaxDiceRerollButton").style.display = "flex";
            document.getElementById("relaxDiceRerollButton").onclick = function () { RelaxDiceReroll(); };
        }

        var activeTrait = GetTraitTriggerKey('death_save_xp_trigger');
        if (activeTrait) {
            resultText += "\n" + i18next.t('deathroll_xp_save');
            document.getElementById("deathSaveXPTriggerButton").style.display = "flex";
            document.getElementById("deathSaveXPTriggerButton").onclick = function () { DeathSaveTraitActivated(activeTrait); };
        }

        SetupRollAcceptData(CreateRollText(resultText, "white"), function () {
            PlayerDamageResult(true, rollResult.total);
        });
    });
}

function RelaxDiceReroll() {
    UpdateCharacterElement("IsRelaxed", false);
    lastKnownVariables['IsRelaxed'] = false;
    SetStatistic("Resurected", 1);
    MakeDeathRoll('character_death_roll_relaxed_survived');
}

function DeathSaveTraitActivated(activeTrait) {
    CloseDiceRollPanel();
    SetStatistic("XpLost", lastKnownVariables['XP']);
    UpdateCharacterElement("XP", SafeParseInt(0));
    RemoveCharacterElement("Traits/" + activeTrait);
    SetStatistic("Resurected", 1);
    AddToLog(i18next.t('popups.character_death_roll_trait_survived'));
}

function PlayerDamageResult(checkIfDead, deathRoll) {
    var resultstring;
    var deathMod = GetTraitModifier('death_die_mod');
    deathRoll += deathMod['Result'];
    console.log("deathMod['Result']: " + deathMod['Result']);

    var characterDied = checkIfDead && (deathRoll <= (lastKnownVariables['Wounds'] + currentWoundDamage));
    var enemyAttackName = "";
    if (gm.selectedEnemy != -1 && Object.keys(gm.activeEnemies).length > 0)
        enemyAttackName = gm.activeEnemies[gm.selectedEnemy]['EnemyName'];

    if (currentWoundDamage > 0)
        SetStatistic("DamageTaken", currentWoundDamage);
    if (currentArmorDamage > 0)
        SetStatistic("ArmorDamage", currentArmorDamage);

    if (currentArmorDamage > 0 && currentWoundDamage < 1)
        resultstring = i18next.t('popups.character_damage_armor' + (enemyAttackName == "" ? "" : "_enemy"), { characterName: lastKnownVariables['CharacterName'], armorDamage: currentArmorDamage, enemyAttackName });
    else if (currentArmorDamage < 1 && currentWoundDamage > 0)
        resultstring = i18next.t('popups.character_took_wounds' + (enemyAttackName == "" ? "" : "_enemy"), { characterName: lastKnownVariables['CharacterName'], armorDamage: currentArmorDamage, count: currentWoundDamage, enemyAttackName });
    else
        resultstring = i18next.t('popups.character_took_wounds_and_damage_armor' + (enemyAttackName == "" ? "" : "_enemy"), { characterName: lastKnownVariables['CharacterName'], armorDamage: currentArmorDamage, count: currentWoundDamage, enemyAttackName });

    var rollNeeded = (lastKnownVariables['Wounds'] + currentWoundDamage) + 1;

    if (checkIfDead) {
        resultstring += " ";
        resultstring += characterDied ?
            i18next.t('popups.character_death_check_result_failed', { deathRoll: deathRoll, rollNeeded: rollNeeded }) :
            i18next.t('popups.character_death_check_result_success', { deathRoll: deathRoll, rollNeeded: rollNeeded });
    }

    document.getElementById('RollResultSmallText').replaceChildren(CreateRollText(characterDied ?
        i18next.t('popups.character_death_check_result_failed_explain', { deathRoll: deathRoll, rollNeeded: rollNeeded }) :
        i18next.t('popups.character_death_check_result_success_explain', { deathRoll: deathRoll, rollNeeded: rollNeeded }), "white"));

    document.getElementById("acceptAndCloseDiceRollButton").style.display = "flex";

    const updates = [];
    if (currentArmorDamage > 0) {
        updates.push({
            key: "CurrentArmor",
            value: SafeParseInt(lastKnownVariables['Armor']['Current'] - currentArmorDamage),
            isBasic: true
        });
    }
    if (currentWoundDamage > 0) {
        updates.push({
            key: "Wounds",
            value: SafeParseInt(lastKnownVariables['Wounds'] + currentWoundDamage),
            isBasic: true
        });
    }
    if (characterDied) {
        updates.push({
            key: "characterState",
            value: "Dead",
            isBasic: true
        });
    } else if (checkIfDead)
        SetStatistic("SurvivedDeath", 1);
    if (updates.length > 0) {
        UpdateCharacterElements(updates);
    }

    if (SafeParseInt(deathMod['Result'], -99, 99) != 0)
        resultstring += " " + i18next.t('trait_modifier.modified_explain', { traitName: deathMod['TraitName'], defaultValue: 0 })

    AddToLog(resultstring);
    harmControls.incoming.setValue(1);
    toolkitDamageAmountChanged();
}
//===================================================================================================

//DOWNTIME
//===================================================================================================

function toolkitSpellResearchLevelChanged() {
    if (toolkitControls.researchLevel == null || lastKnownVariables['Stats'] == null)
        return;

    //Research is capped by the spell power of your WIL
    var spellPower = GetSpellPower(lastKnownVariables['Stats']['WIL']);
    var maxLevel = spellPower >= 1 ? Math.min(5, spellPower) : 5;
    toolkitControls.researchLevel.setLimits(1, maxLevel);

    var spellLevelToResearch = toolkitControls.researchLevel.getValue();
    document.getElementById('researchSpellButton').textContent = i18next.t('research_spell_button', { spellLevelToResearch: spellLevelToResearch, researchCost: (spellLevelToResearch * 600) });
    document.getElementById('spellResearchSpellPowerNote').replaceChildren(CreateInfoRow(i18next.t('research_spell_max_level'), maxLevel, "isBase"));
}

document.getElementById('researchSpellButton').addEventListener('click', (event) => {
    var spellLevelToResearch = toolkitControls.researchLevel.getValue();
    var spellResearchCost = (spellLevelToResearch * 600);

    var spellPower = GetSpellPower(lastKnownVariables['Stats']['WIL']);
    if (spellLevelToResearch > spellPower) {
        NegativeAlert(i18next.t('popups.research_spell_above_spell_power', { spellLevelToResearch: spellLevelToResearch, spellPower: spellPower }));
        return;
    }

    if (lastKnownVariables['Gold'] < spellResearchCost) {
        NegativeAlert(i18next.t('popups.research_spell_failed', { spellLevelToResearch: spellLevelToResearch }));
        return;
    }

    ConfirmWindowPopup(i18next.t('popups.research_spell_confirm', { researchCost: (spellResearchCost), spellLevelToResearch: spellLevelToResearch }), function () {
        var eventHappened = false;
        RollDice("1d6", i18next.t('popups.research_spell_event_roll_title', { characterName: lastKnownVariables['CharacterName'] }), function (rollResult) {

            eventHappened = rollResult.total == 6;
            var randomResearchEventName = null;
            var randomResearchEventEffect = null;
            if (researchEventsAmount < 1)
                eventHappened = false;
            else {
                var randomEventInt = (Math.floor(Math.random() * researchEventsAmount));
                randomResearchEventName = i18next.t('research_events.event_' + randomEventInt + "_name");
                randomResearchEventEffect = i18next.t('research_events.event_' + randomEventInt + "_effect");
            }

            var spellResult = GetRandomSpell(spellLevelToResearch);
            UpdateCharacterElement("Gold", lastKnownVariables['Gold'] - spellResearchCost);
            SetStatistic("SpendOnSpellResearch", spellResearchCost);

            var resultString = i18next.t('popups.character_researched_spell', { characterName: lastKnownVariables['CharacterName'], spellName: spellResult['SpellName'], spellEffect: spellResult['SpellEffect'] });
            var combinedText = resultString + "\n" + (eventHappened ? i18next.t('popups.research_event_happened', { researchEventTitle: randomResearchEventName, researchEventEffect: randomResearchEventEffect }) : "");

            SetupRollAcceptData(combinedText, function () {
                AddToLog(combinedText);
            });
        })
    });
});

//===================================================================================================

//ADD XP
//===================================================================================================
function ResetXPPage() {
    if (toolkitControls.xpAmount == null)
        return;
    toolkitControls.xpMode.setValue('gain');
    toolkitControls.xpAmount.setValue(0);
    toolkitXPAmountChanged();
}

function toolkitXPAmountChanged() {
    if (toolkitControls.xpAmount == null || character.selectedCharacter == -1)
        return;

    var isGain = toolkitControls.xpMode.getValue() == 'gain';
    var xpAmount = toolkitControls.xpAmount.getValue();
    var currentXP = SafeParseInt(lastKnownVariables['XP']);
    var nextLevelXP = GetNextLevelXP(lastKnownVariables['HD']);

    document.getElementById('xpCurrentSummary').textContent = i18next.t('xp_current_summary', { xp: currentXP, nextLevelXP: nextLevelXP });

    var info = "";
    if (isGain) {
        if (currentXP >= nextLevelXP)
            info = i18next.t('xp_gain_info_levelup');
        else if (xpAmount > 0 && xpAmount + currentXP >= nextLevelXP)
            info = i18next.t('xp_gain_info_levelup_reached');
    }
    document.getElementById('ToolkitXPInfo').textContent = info;

    var applyButton = document.getElementById('applyXPButton');
    applyButton.textContent = i18next.t(isGain ? 'gain_xp_amount_button' : 'lose_xp_amount_button', { amount: xpAmount });
    applyButton.disabled = xpAmount < 1;
}

document.getElementById('applyXPButton').addEventListener('click', (event) => {
    var xpAmount = toolkitControls.xpAmount.getValue();
    if (xpAmount < 1)
        return;

    if (toolkitControls.xpMode.getValue() == 'gain') {
        var newXP = SafeParseInt(xpAmount + lastKnownVariables['XP']);
        SetStatistic("XpGained", xpAmount);
        UpdateCharacterElement("XP", newXP);

        if (newXP >= GetNextLevelXP(lastKnownVariables['HD'])) {
            if ((lastKnownVariables['HD'] + 1) > maxHitDice)
                InformationAlert(i18next.t('popups.xp_gained_retire', { characterName: lastKnownVariables['CharacterName'], xpAmount: xpAmount }));
            else
                InformationAlert(i18next.t('popups.xp_gained_level_up', { characterName: lastKnownVariables['CharacterName'], xpAmount: xpAmount }));
        }
        else
            InformationAlert(i18next.t('popups.xp_gained_regular', { characterName: lastKnownVariables['CharacterName'], xpAmount: xpAmount }));
    }
    else {
        SetStatistic("XpLost", Math.min(xpAmount, SafeParseInt(lastKnownVariables['XP'])));
        UpdateCharacterElement("XP", SafeParseInt(lastKnownVariables['XP'] - xpAmount));
        InformationAlert(i18next.t('popups.xp_lost_title', { characterName: lastKnownVariables['CharacterName'], xpAmount: xpAmount }));
    }

    toolkitControls.xpAmount.setValue(0);
    toolkitXPAmountChanged();
});
//===================================================================================================

//ADD GOLD
//===================================================================================================
function ResetGoldPage() {
    if (toolkitControls.goldAmount == null)
        return;
    toolkitControls.goldMode.setValue('gain');
    toolkitControls.goldAmount.setValue(0);
    toolkitControls.goldAsXP.setValue(false);
    toolkitGoldAmountChanged();
}

function toolkitGoldAmountChanged() {
    if (toolkitControls.goldAmount == null || character.selectedCharacter == -1)
        return;

    var isGain = toolkitControls.goldMode.getValue() == 'gain';
    var goldAmount = toolkitControls.goldAmount.getValue();
    var currentGold = lastKnownVariables['Gold'];
    var notEnoughGold = !isGain && goldAmount > currentGold;

    document.getElementById('goldCurrentSummary').textContent = i18next.t('gold_current_summary', { gold: currentGold });
    document.getElementById('goldGainAlsoGainXPRow').style.display = isGain ? "" : "none";

    //Info about the result
    var info = "";
    if (isGain && goldAmount > 0 && toolkitControls.goldAsXP.getValue()) {
        if (lastKnownVariables['XP'] >= GetNextLevelXP(lastKnownVariables['HD']))
            info = i18next.t('gold_as_xp_gained_excess', { goldGainedAmount: goldAmount });
        else if (goldAmount + lastKnownVariables['XP'] >= GetNextLevelXP(lastKnownVariables['HD'])) {
            if ((lastKnownVariables['HD'] + 1) > maxHitDice)
                info = i18next.t('gold_as_xp_gained_retire', { goldGainedAmount: goldAmount });
            else
                info = i18next.t('gold_as_xp_gained_level_up', { goldGainedAmount: goldAmount });
        }
        else
            info = i18next.t('gold_as_xp_gained_regular', { goldGainedAmount: goldAmount });
    }
    if (notEnoughGold)
        info = i18next.t('spend_gold_failed');
    var infoElement = document.getElementById('ToolkitGoldInfo');
    infoElement.textContent = info;
    infoElement.classList.toggle('isDanger', notEnoughGold);

    var applyButton = document.getElementById('applyGoldButton');
    applyButton.textContent = i18next.t(isGain ? 'gain_gold_amount_button' : 'spend_gold_amount_button', { amount: goldAmount });
    applyButton.disabled = goldAmount < 1 || notEnoughGold;
    var transferButton = document.getElementById('transferGoldButton');
    transferButton.style.display = isGain ? "none" : "";
    transferButton.disabled = goldAmount < 1 || notEnoughGold;
}

document.getElementById('applyGoldButton').addEventListener('click', (event) => {
    var goldAmount = toolkitControls.goldAmount.getValue();
    if (goldAmount < 1)
        return;

    if (toolkitControls.goldMode.getValue() == 'gain') {
        const updates = [];
        updates.push({
            key: "Gold",
            value: SafeParseInt(goldAmount + lastKnownVariables['Gold'], -9999999, 9999999),
            isBasic: false
        });

        SetStatistic("OtherGainedGold", goldAmount);
        if (toolkitControls.goldAsXP.getValue()) {
            SetStatistic("XpGained", goldAmount);
            updates.push({
                key: "XP",
                value: SafeParseInt(goldAmount + lastKnownVariables['XP']),
                isBasic: false
            });
            if (goldAmount + lastKnownVariables['XP'] >= GetNextLevelXP(lastKnownVariables['HD'])) {
                if ((lastKnownVariables['HD'] + 1) > maxHitDice)
                    InformationAlert(i18next.t('popups.gained_gold_and_xp_retire', { characterName: lastKnownVariables['CharacterName'], goldGained: goldAmount }));
                else
                    InformationAlert(i18next.t('popups.gained_gold_and_xp_level_up', { characterName: lastKnownVariables['CharacterName'], goldGained: goldAmount }));
            }
            else
                InformationAlert(i18next.t('popups.gained_gold_and_xp_regular', { characterName: lastKnownVariables['CharacterName'], goldGained: goldAmount }));
        }
        else
            InformationAlert(i18next.t('popups.gained_gold', { characterName: lastKnownVariables['CharacterName'], goldGained: goldAmount }));
        UpdateCharacterElements(updates);
    }
    else {
        var newGoldAmount = lastKnownVariables['Gold'] - goldAmount;
        if (newGoldAmount < 0) {
            NegativeAlert(i18next.t('spend_gold_failed'));
            return;
        }
        SetStatistic("OtherSpendGold", goldAmount);
        UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));
        InformationAlert(i18next.t('popups.spend_gold', { characterName: lastKnownVariables['CharacterName'], goldAmount: goldAmount, count: newGoldAmount }));
    }

    toolkitControls.goldAmount.setValue(0);
    toolkitGoldAmountChanged();
});

function BookKeeperToggled(wantsBookKeeper) {
    var revertToggle = () => toolkitControls.bookKeeper.setValue(session.hasBookKeeper);
    if (!wantsBookKeeper) {
        ConfirmWindowPopup(i18next.t('popups.fire_bookkeeper_confirm'), function () {
            set(ref(fb.db, 'Parties/' + session.currentPartyID + '/HasBookKeeper'), false);
            AddToLog(i18next.t('popups.fire_bookkeeper_success', { characterName: lastKnownVariables['CharacterName'] }));
        }, revertToggle);
        return;
    }

    var bookKeeperCost = SafeParseInt(defaultValues['bookKeeperCost']);
    if (lastKnownVariables['Gold'] < bookKeeperCost) {
        NegativeAlert(i18next.t('popups.hire_bookkeeper_not_enough_gold', { goldAmount: bookKeeperCost }));
        revertToggle();
        return;
    }

    ConfirmWindowPopup(i18next.t('popups.hire_bookkeeper_confirm', { goldAmount: bookKeeperCost }), function () {
        RollDice("1d6", i18next.t('popups.hire_bookkeeper_roll_title', { characterName: lastKnownVariables['CharacterName'] }), function (rollResult) {

            set(ref(fb.db, 'Parties/' + session.currentPartyID + '/HasBookKeeper'), true);
            UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] - bookKeeperCost, 0, 9999999));
            SetStatistic("SpendOnBookKeeper", bookKeeperCost);

            var resultText = i18next.t('popups.hire_bookkeeper_success', { characterName: lastKnownVariables['CharacterName'], goldAmount: bookKeeperCost });
            resultText += " ";

            if (rollResult.total == 6 && accountingEventsAmount > 0) {
                var randomEventInt = Math.floor(Math.random() * accountingEventsAmount);
                resultText += i18next.t('popups.accounting_event_happened', {
                    accountingEventName: i18next.t('accounting_events.accounting_' + randomEventInt + '_name'),
                    accountingEventEffect: i18next.t('accounting_events.accounting_' + randomEventInt + '_effect')
                });
            }
            else
                resultText += i18next.t('popups.accounting_no_event_happened');

            SetupRollAcceptData(resultText, function () {
                AddToLog(resultText);
            });
        });
    }, revertToggle);
}

document.getElementById('payTaxesButton').addEventListener('click', (event) => {
    var taxAmount = 30 * lastKnownVariables['HD'];
    taxAmount = SafeParseInt(taxAmount + GetTraitModifier('tax_deduction_mod')['Result']);
    if (session.hasBookKeeper)
        taxAmount = Math.round(taxAmount * .5);

    ConfirmWindowPopup(i18next.t('popups.pay_taxes_confirm', { goldAmount: taxAmount }), function () {
        //Shortfall is paid in XP, existing debt is left untouched
        var xpSpend = Math.max(0, taxAmount - SafeParseInt(lastKnownVariables['Gold']));
        var newGoldAmount = lastKnownVariables['Gold'] - (taxAmount - xpSpend);
        const updates = [];
        if (xpSpend > 0) {
            updates.push({
                key: "XP",
                value: SafeParseInt(lastKnownVariables['XP'] - xpSpend, 0, 9999999),
                isBasic: false
            });
        }
        updates.push({
            key: "Gold",
            value: SafeParseInt(newGoldAmount, -9999999, 9999999),
            isBasic: false
        });
        UpdateCharacterElements(updates);

        var taxMessage = i18next.t('popups.tax_spend_message', { characterName: lastKnownVariables['CharacterName'], count: (taxAmount - xpSpend), newGoldAmount: newGoldAmount });

        SetStatistic("TaxSpend", taxAmount);
        if (xpSpend > 0) {
            SetStatistic("XpLost", xpSpend);
            taxMessage += " ";
            taxMessage += i18next.t('popups.tax_spend_xp', { xpSpend: xpSpend });
        }
        AddToLog(taxMessage);
        ResetGoldPage();
    });
});

document.getElementById('carouseButton').addEventListener('click', (event) => {
    var carousingMinCost = (1 + lastKnownVariables['HD']) * 100;
    var carousingMaxCost = (6 + lastKnownVariables['HD']) * 100;
    var carousingPromt = "";
    if (lastKnownVariables['Gold'] < carousingMaxCost)
        carousingPromt = i18next.t('popups.carousing_confirm_debt', { carousingMinCost: carousingMinCost, carousingMaxCost: carousingMaxCost });
    else
        carousingPromt = i18next.t('popups.carousing_confirm_can_pay', { carousingMinCost: carousingMinCost, carousingMaxCost: carousingMaxCost });

    ConfirmWindowPopup(carousingPromt, function () {
        RollDice("2d6", i18next.t('popups.carousing_roll_title', { characterName: lastKnownVariables['CharacterName'] }), function (rollResult) {
            var costDie = rollResult.sets[0].rolls[0].value;
            var eventDie = rollResult.sets[0].rolls[1].value;
            ResolveCarousing(costDie, eventDie);
        });
    });
});

function ResolveCarousing(costDieResult, eventDieResult) {
    var actualCarousingCost = (costDieResult + lastKnownVariables['HD']) * 100;
    //Only gold actually paid counts for XP, the rest becomes debt (negative gold)
    var goldPaid = Math.min(actualCarousingCost, SafeParseInt(lastKnownVariables['Gold']));
    var newGoldAmount = lastKnownVariables['Gold'] - actualCarousingCost;
    var debt = Math.max(0, -newGoldAmount);
    var xpGained = Math.floor(goldPaid * 0.5);
    const updates = [];
    if (actualCarousingCost > goldPaid)
        SetStatistic("Debt", actualCarousingCost - goldPaid);
    updates.push({
        key: "Gold",
        value: SafeParseInt(newGoldAmount, -9999999, 9999999),
        isBasic: false
    });

    //XP
    updates.push({
        key: "XP",
        value: SafeParseInt(lastKnownVariables['XP'] + xpGained, 0, 9999999),
        isBasic: false
    });
    SetStatistic("XpGained", xpGained);
    SetStatistic("SpendOnCarousing", actualCarousingCost);
    UpdateCharacterElements(updates);

    var carousingResult = "";
    if (debt > 0)
        carousingResult = i18next.t('popups.carousing_success_debt', { characterName: lastKnownVariables['CharacterName'], debt: debt, xpGained: xpGained });
    else
        carousingResult = i18next.t('popups.carousing_success', { characterName: lastKnownVariables['CharacterName'], actualCarousingCost: actualCarousingCost, xpGained: xpGained });

    carousingResult += " ";

    if (eventDieResult == 6 && carousingEventsAmount > 0) {
        var randomEventInt = Math.floor(Math.random() * carousingEventsAmount);
        var randomCarousingEventName = i18next.t('carousing_events.carousing_' + randomEventInt + "_name");
        var randomCarousingEventEffect = i18next.t('carousing_events.carousing_' + randomEventInt + "_effect");

        carousingResult += i18next.t('popups.carousing_event_happened', { randomCarousingEventEffect: randomCarousingEventEffect, randomCarousingEventName: randomCarousingEventName });
    }
    else
        carousingResult += i18next.t('popups.carousing_no_event_happened');

    var diceExplain = i18next.t('popups.carousing_dice_explain', {
        costDie: costDieResult,
        currentHD: lastKnownVariables['HD'],
        actualCarousingCost: actualCarousingCost,
        eventDie: eventDieResult
    });

    SetupRollAcceptData(diceExplain + "\n" + carousingResult, function () {
        AddToLog(carousingResult);
    });
}

function CheckRelaxStatus() {
    var isRelaxed = SafeParseBool(lastKnownVariables['IsRelaxed']);
    toolkitControls.relax?.setValue(isRelaxed);
    document.getElementById("RelaxStatus").textContent = isRelaxed ? i18next.t('relax_status_explain') : "";
    document.getElementById("RelaxSavingInfo").textContent = isRelaxed ? i18next.t('relax_status_explain') : "";
}

//===================================================================================================

//REST
//===================================================================================================
document.getElementById('restButton').addEventListener('click', (event) => {
    RestoreStuff('full', 1, 1, 999, 999, 999, 999);
});

document.getElementById('nightRestButton').addEventListener('click', (event) => {
    var amounts = GetNightRestAmounts(true);
    RestoreStuff('nights', 0, 0, amounts.wounds, 0, amounts.stress, 0);
});

function NightRestToggled(changed, value) {
    //Removing a wound and releasing stress are exclusive choices while keeping vigil
    if (value && changed == "wound")
        toolkitControls.nightRestStress.setValue(false);
    if (value && changed == "stress")
        toolkitControls.nightRestWound.setValue(false);
    if (value && changed == "awake" && !toolkitControls.nightRestStress.getValue())
        toolkitControls.nightRestWound.setValue(true);
    UpdateRestoreText();
}

function GetNightRestMode() {
    if (toolkitControls.nightRestAwake == null || !toolkitControls.nightRestAwake.getValue())
        return "sleep";
    if (toolkitControls.nightRestWound.getValue())
        return "vigilWound";
    if (toolkitControls.nightRestStress.getValue())
        return "vigilStress";
    return "vigilAlone";
}

//Night rest amounts per mode
function GetNightRestAmounts(rolled) {
    switch (GetNightRestMode()) {
        case "vigilWound":
            return { wounds: defaultValues['healingNightRestVigil'], stress: 0 };
        case "vigilStress":
            return { wounds: 0, stress: rolled ? d20.roll(defaultValues['stressReleaseNightRestVigil']) : defaultValues['stressReleaseNightRestVigil'] };
        case "vigilAlone":
            return { wounds: 0, stress: 0 };
    }

    var woundsHealMod = GetTraitModifier('healing_night_rest_mod');
    var stressHealMod = GetTraitModifier('stress_night_rest_mod');
    var stressRelease;
    if (rolled)
        stressRelease = d20.roll(defaultValues['stressReleaseNightRest']) + stressHealMod['Result'];
    else {
        stressRelease = defaultValues['stressReleaseNightRest'];
        if (stressHealMod['Result'] > 0)
            stressRelease += " + " + stressHealMod['Result'];
    }
    return { wounds: defaultValues['healingNightRest'] + woundsHealMod['Result'], stress: stressRelease };
}

//Lone wolf vigil
function UpdateNightRestModes() {
    var loneWolfKey = GetTraitTriggerKey('lone_wolf_trigger');
    var isAwake = toolkitControls.nightRestAwake != null && toolkitControls.nightRestAwake.getValue();
    document.getElementById('nightRestWoundRow').style.display = isAwake ? "" : "none";
    document.getElementById('nightRestStressRow').style.display = isAwake ? "" : "none";

    var loneWolfText = document.getElementById('nightRestLoneWolfText');
    loneWolfText.style.display = loneWolfKey != null ? "" : "none";
    if (loneWolfKey != null)
        SetTranslatedText(loneWolfText, 'night_rest_lone_wolf_explain', { traitName: character.selecterCharTraitList[loneWolfKey]['TraitName'] });
}

document.getElementById('shortRestButton').addEventListener('click', (event) => {
    var woundsHealMod = GetTraitModifier('healing_short_rest_mod');
    var woundsToHeal = woundsHealMod['Result'];

    var stressHealMod = GetTraitModifier('stress_short_rest_mod');
    var stressRelease = stressHealMod['Result'];

    //A short rest always spends a supply, which repairs all broken/worn items
    var supplyKey = GetSupplyItemKey();
    if (supplyKey == null) {
        NegativeAlert(i18next.t('popups.short_rest_no_supply'));
        return;
    }
    RemoveItems([supplyKey]);
    RestoreStuff('short', 0, 0, woundsToHeal, 0, stressRelease, 999, " " + i18next.t('popups.rested_used_supply'));
});

function GetSupplyItemKey() {
    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (value['SpecialItemTag'] == "supply")
            return key;
    }
    return null;
}

function UpdateRestoreText() {

    //FULL
    //Rest buttons are only enabled when at least one effect would change something
    var fullRestText = GetRestoreText('full', 1, 1, 999, 999, 999, 999);
    document.getElementById("restButton").disabled = fullRestText.querySelector(".isApplied") == null;
    document.getElementById("fullRestExplainText").replaceChildren(fullRestText);

    //NIGHT
    UpdateNightRestModes();
    var nightAmounts = GetNightRestAmounts(false);
    var nightRestText = GetRestoreText('nights', 0, 0, nightAmounts.wounds, 0, nightAmounts.stress, 0, false,
        { wounds: defaultValues['healingNightRestVigil'], stress: defaultValues['stressReleaseNightRestVigil'] });
    document.getElementById("nightRestButton").disabled = nightRestText.querySelector(".isApplied") == null;
    document.getElementById("nightsRestExplain").replaceChildren(nightRestText);

    //SHORT
    var woundsHealMod = GetTraitModifier('healing_short_rest_mod');
    var woundsToHeal = woundsHealMod['Result'];
    var stressHealMod = GetTraitModifier('stress_short_rest_mod');
    var stressRelease = stressHealMod['Result'];
    var noSupply = GetSupplyItemKey() == null;
    //Item repair is already part of the short rest explanation
    document.getElementById("shortRestExplainText").replaceChildren(GetRestoreText('short', 0, 0, woundsToHeal, 0, stressRelease, 0));
    document.getElementById("shortRestSupplyNotice").textContent = noSupply ? i18next.t('popups.short_rest_no_supply') : "";
    document.getElementById("shortRestButton").disabled = noSupply;
}

function GetRestoreText(type, restoreStats, restoreHD, restoreWounds, restoreArmor, restoreStress, restoreBrokenItems, showIntro = true, alwaysShow = null) {
    var result = document.createDocumentFragment();
    if (showIntro)
        result.appendChild(CreateElement("p", "", i18next.t('restore_explain_' + type + '_rest')));
    var restedResult = result.appendChild(CreateElement("div", "InfoList"));

    //Stat drain
    var restoreText = "";
    if (restoreStats > 0) {
        characterStats.forEach(stat => {
            const drainKey = stat + 'Drain';
            restoreText = GetRestoreResultText(lastKnownVariables['Stats'][drainKey], SafeParseInt(lastKnownVariables['Stats'][drainKey] - restoreStats));
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_regain_stat_explain', { statName: i18next.t(`${stat.toLowerCase()}_title`), count: restoreStats, resultValue: "" }), restoreText));
        });
    }

    //HD drain        
    if (restoreHD > 0) {
        restoreText = GetRestoreResultText(lastKnownVariables['HDDrain'], SafeParseInt(lastKnownVariables['HDDrain'] - restoreStats));
        restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_regain_stat_explain', { statName: i18next.t(`hd_title`), count: restoreStats, resultValue: "" }), restoreText));
    }

    //Healing (alwaysShow keeps the row visible with a fallback amount for the label)
    if (restoreWounds == 0 && alwaysShow != null) {
        restoreText = GetRestoreResultText(lastKnownVariables['Wounds'], lastKnownVariables['Wounds']);
        restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_healing_explain', { count: alwaysShow.wounds, resultValue: "" }), restoreText));
    }
    if (restoreWounds > 0) {
        restoreText = GetRestoreResultText(lastKnownVariables['Wounds'], SafeParseInt(lastKnownVariables['Wounds'] - restoreWounds));
        if (restoreWounds >= 999)
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_healing_explain_all', { resultValue: "" }), restoreText));
        else
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_healing_explain', { count: restoreWounds, resultValue: "" }), restoreText));

    }

    //Armor
    if (lastKnownVariables['Armor'] == null) {
        lastKnownVariables['Armor'] = [];
        lastKnownVariables['Armor']['Current'] = 0;
        lastKnownVariables['Armor']['Max'] = 0;
    }
    if (restoreArmor > 0) {
        var newMaxAmor = lastKnownVariables['Armor']['Current'] + restoreArmor;
        if (newMaxAmor > lastKnownVariables['Armor']['Max']) newMaxAmor = lastKnownVariables['Armor']['Max'];
        restoreText = GetRestoreResultText(lastKnownVariables['Armor']['Current'], newMaxAmor);
        if (restoreArmor >= 999)
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_restore_armor_explain_all', { resultValue: "" }), restoreText));
        else
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_restore_armor_explain', { armorRestored: restoreArmor, resultValue: "" }), restoreText));
    }

    //Item restore (stress and broken items)
    if (restoreStress > 0 || (typeof restoreStress === 'string') || restoreBrokenItems > 0 || alwaysShow != null) {
        var stressInInventory = 0;
        var brokenItemsInInventory = 0;
        for (const [key, value] of Object.entries(inventory.itemList)) {
            if (value['IsBroken']) {
                brokenItemsInInventory++;
            }
            if (value['SpecialItemTag'] == "stress") {
                stressInInventory++;
            }
        }

        if (restoreStress == 0 && alwaysShow != null) {
            restoreText = GetRestoreResultText(stressInInventory, stressInInventory);
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_released_explain', { stressAmount: alwaysShow.stress, resultValue: "" }), restoreText));
        }

        if (restoreStress > 0) {
            restoreText = GetRestoreResultText(stressInInventory, SafeParseInt(stressInInventory - restoreStress));
            if (restoreStress >= 999)
                restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_released_explain_all', { resultValue: "" }), restoreText));
            else
                restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_released_explain', { stressAmount: restoreStress, resultValue: "" }), restoreText));
        }

        if (typeof restoreStress === 'string') {
            restoreText = GetRestoreResultText(stressInInventory, stressInInventory > 0 ? "?" : stressInInventory);
            restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_released_explain', { stressAmount: restoreStress, resultValue: "" }), restoreText));
        }

        if (restoreBrokenItems > 0) {
            restoreText = GetRestoreResultText(brokenItemsInInventory, SafeParseInt(brokenItemsInInventory - restoreBrokenItems));
            if (restoreBrokenItems >= 999)
                restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_fixing_item_explain_all', { resultValue: "" }), restoreText));
            else
                restedResult.appendChild(GetRestoreEffectRow(i18next.t('popups.rested_fixing_item_explain', { count: restoreBrokenItems, resultValue: "" }), restoreText));
        }
    }
    return result;
}

function GetRestoreEffectRow(text, restoreResult) {
    var label = text.trim().replace(/\.$/, "");
    label = label.charAt(0).toUpperCase() + label.slice(1);
    return CreateInfoRow(label, restoreResult.text, restoreResult.isApplied ? "isApplied" : "");
}

function CreateInfoRow(label, value, state = "") {
    const row = CreateElement("div", "InfoRow" + (state ? " " + state : ""));
    row.append(CreateElement("span", "", label), CreateElement("b", "", value));
    return row;
}

//Unchanged values still show their current value, just not highlighted
function GetRestoreResultText(currentValue, newValue) {
    if (currentValue == newValue)
        return { isApplied: false, text: SafeParseInt(currentValue) };
    return { isApplied: true, text: i18next.t('restore_value_change', { from: currentValue, to: newValue }) };
}

document.getElementById("FullRestEntirepartyButton").addEventListener("click", async function () {
    var restText = i18next.t('popups.full_rest_entire_party_completed');
    const restDBUpdates = {};
    await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic')).then(async (snapshot) => {
        if (snapshot.exists()) {
            for (const [charKey, charElement] of Object.entries(snapshot.val())) {

                //Armor repair
                if (charElement.CurrentArmor != undefined && charElement.MaxArmor != undefined) {
                    if (charElement.MaxArmor > charElement.CurrentArmor) {
                        restDBUpdates['Parties/' + session.currentPartyID + '/CharactersBasic/' + charKey + '/CurrentArmor'] = charElement.MaxArmor;
                        console.log("Repaired " + (charElement.MaxArmor - charElement.CurrentArmor) + " armor");
                    }
                    else
                        console.log("Armor was already at max or no armor equiped");
                }
                else {
                    //TODO: Notify that this characters armor couldn't be restored, open character once first and retry
                    console.log("Armor couldn't be restored for X");
                }

                //Wounds
                if (charElement.Wounds != undefined) {
                    if (charElement.Wounds > 0) {
                        restDBUpdates['Parties/' + session.currentPartyID + '/CharactersBasic/' + charKey + '/Wounds'] = 0;
                        console.log("Healed " + (charElement.Wounds) + " wounds");
                    }
                    else
                        console.log("Wounds was already at 0");
                }
                else {
                    //TODO: Notify that this characters wounds couldn't be restored
                    console.log("Armor couldn't be restored for X");
                }

                //HD Drain
                if (charElement.HDDrain != undefined) {
                    if (charElement.HDDrain > 0) {
                        restDBUpdates['Parties/' + session.currentPartyID + '/CharactersBasic/' + charKey + '/HDDrain'] = charElement.HDDrain - 1;
                        restDBUpdates['Parties/' + session.currentPartyID + '/CharactersBasic/' + charKey + '/HD'] = charElement.HD + 1;
                        console.log("Healed " + (charElement.HDDrain) + " drained HD");
                    }
                    else
                        console.log("HD were not drained");
                }
            }
        }
    });

    await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/Characters')).then(async (snapshot) => {

        console.log("Normal: " + snapshot.exists());
        if (snapshot.exists()) {
            for (const [charKey, charElement] of Object.entries(snapshot.val())) {

                //Stat drain
                characterStats.forEach(element => {
                    if (charElement['Stats'][element + 'Drain'] != undefined) {
                        if (charElement['Stats'][element + 'Drain'] > 0) {
                            restDBUpdates['Parties/' + session.currentPartyID + '/Characters/' + charKey + '/Stats/' + element + 'Drain'] = charElement['Stats'][element + 'Drain'] - 1;
                            restDBUpdates['Parties/' + session.currentPartyID + '/Characters/' + charKey + '/Stats/' + element] = charElement['Stats'][element] + 1;
                            console.log("Healed " + (charElement['Stats'][element + 'Drain']) + " drained " + element);
                        }
                        else
                            console.log(element + " were not drained");
                    }
                });

                //Item restore
                if (charElement['Items'] != undefined)
                    for (const [key, value] of Object.entries(charElement['Items'])) {
                        if (value['IsBroken']) {
                            restDBUpdates['Parties/' + session.currentPartyID + '/Characters/' + charKey + '/Items/' + key + '/IsBroken'] = false;
                            console.log("Restored broken item");
                        }
                        if (value['SpecialItemTag'] == "stress") {
                            restDBUpdates['Parties/' + session.currentPartyID + '/Characters/' + charKey + '/Items/' + key] = null;
                            console.log("Released stress");
                        }
                    }
            }
        }
    });

    //Update all healed stuff at the end in one go

    GMToolsModal.style.display = "none";

    InformationAlert(restText);

    const rootRef = ref(fb.db);
    update(rootRef, restDBUpdates);
});

function RestoreStuff(restoreType, restoreStats, restoreHD, restoreWounds, restoreArmor, restoreStress, restoreBrokenItems, extraResult = "") {
    var restedResult = extraResult;

    //Stat drain
    if (restoreStats > 0) {
        characterStats.forEach(stat => {
            const drainKey = stat + 'Drain';

            if (lastKnownVariables['Stats'][drainKey] > 0) {
                lastKnownVariables['Stats'][stat] += restoreStats;
                restedResult += " " + i18next.t('popups.rested_regained_stat_value', { statName: i18next.t(`${stat.toLowerCase()}_title`) });
            }
            lastKnownVariables['Stats'][drainKey] = SafeParseInt(lastKnownVariables['Stats'][drainKey] - restoreStats);
        });
    }

    //HD drain
    if (restoreHD > 0) {
        if (lastKnownVariables['HDDrain'] > 0) {
            lastKnownVariables['HD'] += restoreHD;
            restedResult += " " + i18next.t('popups.rested_regained_stat_value', { statName: i18next.t(`hd_title`) });
        }
        lastKnownVariables['HDDrain'] = SafeParseInt(lastKnownVariables['HDDrain'] - restoreHD);
    }

    //Healing
    if (restoreWounds > lastKnownVariables['Wounds'])
        restoreWounds = lastKnownVariables['Wounds'];
    if (restoreWounds > 0) {
        SetStatistic("Healed", restoreWounds);
        restedResult += " " + i18next.t('popups.rested_healing_value', { count: restoreWounds });
        lastKnownVariables['Wounds'] -= restoreWounds;
    }

    //Armor
    if (lastKnownVariables['Armor'] == null) {
        lastKnownVariables['Armor'] = [];
        lastKnownVariables['Armor']['Current'] = 0;
        lastKnownVariables['Armor']['Max'] = 0;
    }
    var armorInNeedOfRepair = SafeParseInt(lastKnownVariables['Armor']['Max']) - lastKnownVariables['Armor']['Current'];
    if (restoreArmor > armorInNeedOfRepair)
        restoreArmor = armorInNeedOfRepair;
    if (restoreArmor > 0) {
        SetStatistic("ArmorRepaired", restoreArmor);
        restedResult += " " + i18next.t('popups.rested_restore_armor_value', { armorRestored: restoreArmor });
        lastKnownVariables['Armor']['Current'] = lastKnownVariables['Armor']['Current'] + restoreArmor;
    }

    //Item restore (stress and broken items)
    var stressItemsToRemove = [];
    var stressAmountRemoved = 0;
    var brokenItemsRestored = 0;
    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (restoreBrokenItems > 0) {
            if (value['IsBroken']) {
                brokenItemsRestored++;
                restoreBrokenItems--;
            }
            value['IsBroken'] = false;
        }
        if (restoreStress > 0) {
            if (value['SpecialItemTag'] == "stress") {
                stressItemsToRemove.push(key);
                stressAmountRemoved++;
                restoreStress--;
            }
        }
    }
    if (brokenItemsRestored > 0)
        restedResult += " " + i18next.t('popups.rested_fixing_item_value', { count: brokenItemsRestored });
    if (stressAmountRemoved > 0)
        restedResult += " " + i18next.t('popups.rested_released_stress_value', { stressHealed: stressAmountRemoved });
    RemoveItems(stressItemsToRemove);

    //Update actual new stats
    UpdateCharacterElements([
        { key: "Wounds", value: lastKnownVariables['Wounds'], isBasic: true },
        { key: "CurrentArmor", value: lastKnownVariables['Armor']['Current'], isBasic: true },
        { key: "HD", value: lastKnownVariables['HD'], isBasic: true },
        { key: "HDDrain", value: lastKnownVariables['HDDrain'], isBasic: true },
        { key: "Stats/STR", value: lastKnownVariables['Stats']['STR'], isBasic: false },
        { key: "Stats/STRDrain", value: lastKnownVariables['Stats']['STRDrain'], isBasic: false },
        { key: "Stats/DEX", value: lastKnownVariables['Stats']['DEX'], isBasic: false },
        { key: "Stats/DEXDrain", value: lastKnownVariables['Stats']['DEXDrain'], isBasic: false },
        { key: "Stats/WIL", value: lastKnownVariables['Stats']['WIL'], isBasic: false },
        { key: "Stats/WILDrain", value: lastKnownVariables['Stats']['WILDrain'], isBasic: false },
    ]);

    //Combine the results to show to the player
    InformationAlert(i18next.t('popups.' + restoreType + '_rest_result_text', { characterName: lastKnownVariables['CharacterName'], restedResult: restedResult }));
    UpdateRestoreText();
}

function RemoveStressFromInventory(stressToHeal) {
    var healingLeft = stressToHeal;
    var stressItemsToRemove = [];
    var actualStressRemoved = 0;
    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (value['SpecialItemTag'] == "stress" && healingLeft > 0) {
            stressItemsToRemove.push(key);
            healingLeft--;
            actualStressRemoved++;
        }
    }
    if (stressItemsToRemove.length > 0)
        RemoveItems(stressItemsToRemove);
    return actualStressRemoved;
}

//Using a supply always restores a fixed amount, otherwise the amount is free to pick
//Both are capped to the armor that is actually missing
function UpdateRepairArmorSupplyLock() {
    if (toolkitControls.repairAmount == null)
        return;
    var armor = lastKnownVariables['Armor'];
    var missingArmor = armor == null ? 99 : Math.max(1, SafeParseInt(armor['Max']) - SafeParseInt(armor['Current']));
    var supplyAmount = Math.min(missingArmor, SafeParseInt(defaultValues['armorRestoredPerSupply']));
    if (toolkitControls.useSupply.getValue()) {
        toolkitControls.repairAmount.setValue(supplyAmount);
        toolkitControls.repairAmount.setLimits(supplyAmount, supplyAmount);
    }
    else
        toolkitControls.repairAmount.setLimits(1, missingArmor);
    UpdateRepairArmorInfo();
}

function UpdateRepairArmorInfo() {
    var armor = lastKnownVariables['Armor'];
    if (armor == null || armor['Max'] == null || toolkitControls.repairAmount == null) {
        document.getElementById('repairArmorInfo').innerHTML = "";
        return;
    }
    var current = SafeParseInt(armor['Current']);
    var max = SafeParseInt(armor['Max']);

    //Same checks as RepairArmor, shown up front so the button can be disabled
    var blockReason = "";
    if (max == 0)
        blockReason = i18next.t('popups.repair_armor_nothing_equiped_error');
    else if (current >= max)
        blockReason = i18next.t('popups.repair_armor_maxed_error');
    else if (toolkitControls.useSupply.getValue() && GetSupplyItemKey() == null)
        blockReason = i18next.t('popups.short_rest_no_supply');
    document.getElementById('repairArmorNotice').textContent = blockReason;
    document.getElementById('repairArmorButton').disabled = blockReason != "";

    var restoreText = GetRestoreResultText(current, Math.min(max, current + toolkitControls.repairAmount.getValue()));
    document.getElementById('repairArmorInfo').replaceChildren(GetRestoreEffectRow(i18next.t('repair_armor_after'), restoreText));
}

document.getElementById('repairArmorButton').addEventListener('click', (event) => {

    var repairAmount = toolkitControls.repairAmount.getValue();
    if (repairAmount > 0)
        RepairArmor(repairAmount);
    else
        NegativeAlert(i18next.t('popups.repair_armor_failed'));
});

function RepairArmor(amountToRepair) {
    if (lastKnownVariables['Armor']['Max'] == 0) {
        NegativeAlert(i18next.t('popups.repair_armor_nothing_equiped_error'));
        return;
    }

    if (lastKnownVariables['Armor']['Max'] == lastKnownVariables['Armor']['Current']) {
        NegativeAlert(i18next.t('popups.repair_armor_maxed_error'));
        return;
    }

    var useSupply = toolkitControls.useSupply.getValue();

    if (useSupply)
        amountToRepair = defaultValues['armorRestoredPerSupply'];

    if (lastKnownVariables['Armor']['Current'] + amountToRepair > lastKnownVariables['Armor']['Max'])
        amountToRepair = lastKnownVariables['Armor']['Max'] - lastKnownVariables['Armor']['Current'];

    if (amountToRepair > 0)
        SetStatistic("ArmorRepaired", amountToRepair);

    ConfirmWindowPopup(useSupply ? i18next.t('popups.repair_armor_use_supply_confirm', { amountToRepair: amountToRepair }) : i18next.t('popups.repair_armor_confirm', { amountToRepair: amountToRepair }), function () {
        var supplyToRemove = null;
        const updates = [];
        if (useSupply) {
            for (const [key, value] of Object.entries(inventory.itemList)) {
                if (value['SpecialItemTag'] == "supply")
                    supplyToRemove = key;
            }
            if (supplyToRemove == null) {
                NegativeAlert(i18next.t('popups.no_supplies_error'));
                return;
            }

            SetStatistic("SuppliesUsed", 1);
            RemoveItem(supplyToRemove);
        }
        updates.push({
            key: "CurrentArmor",
            value: (lastKnownVariables['Armor']['Current'] + amountToRepair),
            isBasic: true
        });
        UpdateCharacterElements(updates);
        var repairResult = (supplyToRemove != null) ?
            i18next.t('popups.repair_armor_used_supply_success', { characterName: lastKnownVariables['CharacterName'], amountToRepair: amountToRepair }) :
            i18next.t('popups.repair_armor_success', { characterName: lastKnownVariables['CharacterName'], amountToRepair: amountToRepair });
        InformationAlert(repairResult, "Repaired armor");
    });
}

//===================================================================================================
//STRESS
//===================================================================================================

function AddStress(amount = 1) {
    return AddStressItems(GetDefaultItemClass(i18next.t('stress_title'), i18next.t('explain_stress_item_title'), "stress"), amount, "StressTaken");
}

function AddHardStress(amount = 1) {
    return AddStressItems(GetDefaultItemClass(i18next.t('hard_stress_title'), i18next.t('explain_hard_stress_item_title'), "hard_stress"), amount, "HardStressTaken");
}

//Stress past a full backpack knocks the character out
function AddStressItems(stressItem, amount, statisticKey) {
    var openSlots = Math.max(0, SafeParseInt(inventory.InventorySystem['backpack']?.OpenInventorySlots));
    var fits = Math.min(amount, openSlots);
    if (fits > 0)
        AddItem(stressItem, fits, 0, false, false);
    SetStatistic(statisticKey, amount);
    if (fits < amount)
        KnockUnconscious();
    return true;
}

function KnockUnconscious() {
    if (lastKnownVariables['CharacterState'] == "Unconscious")
        return;
    ChangeCharacterState("Unconscious");
    AddToLog(i18next.t('popups.character_fell_unconscious', { characterName: lastKnownVariables['CharacterName'] }));
}

function CountHardStress() {
    var returnValue = 0;
    if (character.selectedCharacter == -1)
        return 0;

    for (const [key, value] of Object.entries(inventory.itemList)) {
        if (value['SpecialItemTag'] == "hard_stress")
            returnValue++;
    }
    return returnValue;
}

//===================================================================================================

//Blunder table
//===================================================================================================

function RollExtraBlunder() {
    var blunderText = i18next.t('blunder_table.blunder_' + Math.floor(Math.random() * blunderTableAmount));
    var resultText = i18next.t('popups.extra_blunder_rolled', { characterName: lastKnownVariables['CharacterName'], blunderText });

    CloseDiceRollPanel();
    InformationAlert(resultText, i18next.t('popups.extra_blunder_title'));
}

//DICE ROLLS
//===================================================================================================

async function CustomSkillCheck() {
    const form = await PanelForm({
        title: i18next.t('popups.custom_roll_title'),
        message: i18next.t('custom_roll_explain'),
        fields: [{ key: 'dice', label: i18next.t('popups.dice_title'), placeholder: '1d6', required: true }]
    });
    if (!form)
        return;
    var url = form.dice;
    if (!CheckIfDiceInput(url)) {
        NegativeAlert(i18next.t('popups.skill_check_enter_dice_error'));
        return;
    }
    RollDice(url, i18next.t('popups.character_rolling_custom', { characterName: lastKnownVariables['CharacterName'], diceToRoll: url }), CustomRollComplete);
}

var currentSkillCheck = null;

var currentOpposedEnemyRollResult = 0;
var currentOpposedEnemyName = "";

//Only NPCs the GM has revealed, and that are still alive, can be rolled against.
function IsEnemyTargetable(value) {
    return value != null && SafeParseBool(value['VisibleToPlayer']) && !SafeParseBool(value['IsDead']);
}

function StartSkillCheck(stat) {
    currentSkillCheck = stat;
    ui.currentSkillCheckIsSpell = false;
    ui.currentSpellIsScroll = false;
    ui.currentSkillCheckIsOpposed = false;
    SkillCheckStart(0, 0);
}

function StartOpposedRoll(stat) {
    var enemyKey = gm.selectedEnemy;
    var enemy = gm.activeEnemies?.[enemyKey];
    if (!IsEnemyTargetable(enemy) || lastKnownVariables['Stats'] == null)
        return;

    ConfirmWindowPopup(i18next.t('opposed_roll_confirm', { stat, enemyName: GetEncounterEnemyName(enemy) }), function () {
        var target = gm.activeEnemies?.[enemyKey];
        if (!IsEnemyTargetable(target) || lastKnownVariables['Stats'] == null)
            return;

        currentSkillCheck = stat;
        ui.currentSkillCheckIsSpell = false;
        ui.currentSpellIsScroll = false;
        ui.currentSkillCheckIsOpposed = true;
        currentOpposedEnemyName = target['EnemyName'];
        currentOpposedEnemyRollResult = d20.roll("1d20") + SafeParseInt(target['Skill']);
        document.getElementById('OpposedRollResultText').textContent = currentOpposedEnemyName + ": " + currentOpposedEnemyRollResult;
        SkillCheckStart(0, 0);
    });
}

function SkillCheckStart(diceBuff, diceBreak) {
    diceBreak += CountHardStress();
    ui.BuffBreakTotal = diceBuff - diceBreak;
    stressRoll = false;
    var skillCheckTranslation = i18next.t(currentSkillCheck.toLowerCase() + '_title');
    var rollingMessage = ui.currentSkillCheckIsSpell ?
        i18next.t('popups.character_rolling_spell', { characterName: lastKnownVariables['CharacterName'], spellName: ui.currentSpellName }) :
        i18next.t('popups.character_rolling_skillcheck', { characterName: lastKnownVariables['CharacterName'], skillCheckTranslation: skillCheckTranslation });
    if (ui.BuffBreakTotal == 0)
        RollDice('1d20', rollingMessage, SkillCheckComplete);
    else
        RollDice('1d20+' + Math.abs(ui.BuffBreakTotal) + 'd6', rollingMessage, SkillCheckComplete);

    SetStatDiceResultText("??", 0, "??");
}

function SkillCheckComplete(rollResult) {
    if (stressRoll) {
        SkillCheckActivate();
        return;
    }
    skillCheckBuffs = [];
    skillCheckDiceIds = [];

    rollResult.sets.forEach(set => {
        if (set.type == "d20") {
            skillCheckD20result = set.total;
        }
        else
            set.rolls.forEach(die => {
                skillCheckBuffs.push(die.value);
                skillCheckDiceIds.push(die.id);
            });
    });
    SkillCheckActivate();
}

function CustomRollComplete(rollResult) {
    var allDice = "";
    var highest = 0;
    var total = 0;

    rollResult.sets.forEach(set => {
        allDice += set.type + ": ";
        set.rolls.forEach(die => {
            if (die.value > highest)
                highest = die.value;
            allDice += die.value + ", ";
        });
    });
    total = rollResult.total;

    const customRollHeading = CreateElement("h1");
    AppendMultilineText(customRollHeading, i18next.t('popups.custom_diceroll_results_display', { highest: highest, total: total }));
    SetupRollAcceptData(customRollHeading, function () {
        AddToLog(i18next.t('popups.custom_diceroll_results', { characterName: lastKnownVariables['CharacterName'], allDice: allDice, highest: highest, total: total }));
        ResetDiceRollInfo(false);
    });
}

var lastSkillCheckTotalValue;
var skillCheckD20result = 1;
var skillCheckBuffs = [];
//Dice box indexes of the buff/break dice, lined up 1:1 with skillCheckBuffs so a die can be
//taken back off the table again.
var skillCheckDiceIds = [];
var stressRoll = false;

document.getElementById('pushForStressButton').addEventListener('click', (event) => {

    if (SkillCheckDiceAtLimit(1)) {
        NegativeAlert(i18next.t('popups.push_limit_reached_error'), i18next.t('popups.push_limit_reached_title'));
        return;
    }
    AddStress();
    AddSkillCheckDie(1, 'popups.character_rolling_pushed_skillcheck');
});

document.getElementById('addBuffButton').addEventListener('click', (event) => {

    if (SkillCheckDiceAtLimit(1)) {
        NegativeAlert(i18next.t('popups.push_limit_reached_error'), i18next.t('popups.push_limit_reached_title'));
        return;
    }
    AddSkillCheckDie(1, 'popups.character_rolling_buffed_skillcheck');
});

document.getElementById('addBreakButton').addEventListener('click', (event) => {

    if (SkillCheckDiceAtLimit(-1)) {
        NegativeAlert(i18next.t('popups.break_limit_reached_error'), i18next.t('popups.break_limit_reached_title'));
        return;
    }
    AddSkillCheckDie(-1, 'popups.character_rolling_broken_skillcheck');
});

//Adding another die on the winning side can never change the result once a 6 is already showing.
function SkillCheckDiceAtLimit(direction) {
    return ui.BuffBreakTotal * direction > 0 && skillCheckBuffs.includes(6);
}

//Buffs and breaks cancel each other 1 to 1, so a buff thrown while breaks are on the table
//would just cancel one out again. Instead of rolling a die that is doomed to cancel, we take
//the opposing die straight back off the table. That keeps the pool at |buffs - breaks| dice
//and doubles as the way to remove a buff or break you added by mistake.
async function AddSkillCheckDie(direction, logReasonKey) {
    if (ui.BuffBreakTotal * direction < 0) {
        RemoveSkillCheckDie(direction);
        return;
    }

    var logReason = i18next.t(logReasonKey, { characterName: lastKnownVariables['CharacterName'] });
    stressRoll = true;

    //Same side as before: keep the frozen dice and add a single new one to the box.
    var addedDice = await AddDice("1d6", logReason);
    if (addedDice == null) {
        SkillCheckActivate();
        return;
    }

    ui.BuffBreakTotal += direction;

    addedDice.forEach(die => {
        skillCheckBuffs.push(die.value);
        skillCheckDiceIds.push(die.id);
    });

    SkillCheckActivate();
}

//Greys a button out while pressing it could not change the outcome.
function SetSkillCheckButtonDisabled(buttonId, isDisabled) {
    var button = document.getElementById(buttonId);

    button.disabled = isDisabled;
    button.classList.toggle("DisabledRollButton", isDisabled);
}

//Buttons swap between adding and removing, so their label, icon and colour follow what
//they do next.
function SetSkillCheckDieButtonText(buttonId, translationKey, addIcon, isRemoving) {
    var button = document.getElementById(buttonId);
    var label = button.querySelector("p");
    var icon = button.querySelector("img");

    label.setAttribute("static-i18n", translationKey);
    SetTranslatedText(label, translationKey);

    icon.src = isRemoving ? "SVG/trash-can.svg" : addIcon;
    button.classList.toggle("RemoveDieButton", isRemoving);
}

//Cancels out the most recently added die on the opposing side by taking it off the table.
async function RemoveSkillCheckDie(direction) {
    var removedIndex = skillCheckDiceIds.length - 1;
    if (removedIndex < 0)
        return;

    await RemoveDiceFromBox([skillCheckDiceIds[removedIndex]]);

    skillCheckDiceIds.splice(removedIndex, 1);
    skillCheckBuffs.splice(removedIndex, 1);
    ui.BuffBreakTotal += direction;

    if (ui.BuffBreakTotal == 0)
        stressRoll = false;

    SkillCheckActivate();
}

function SetStatDiceResultText(d20Result, highestBuff, totalValue) {
    var statIcon = "fa-solid fa-chart-simple";
    if (currentSkillCheck.includes("STR")) statIcon = "fa-solid fa-hand-fist";
    if (currentSkillCheck.includes("DEX")) statIcon = "fa-solid fa-person-running";
    if (currentSkillCheck.includes("WIL")) statIcon = "fa-solid fa-hat-wizard";

    var parts = [String(d20Result), CreateIcon("fa-solid fa-dice-d20"), " + " + lastKnownVariables['Stats'][currentSkillCheck], CreateIcon(statIcon)];
    if (highestBuff != 0)
        parts.push((ui.BuffBreakTotal > 0 ? " + " : " - ") + highestBuff, CreateIcon("fa-solid fa-dice-d6"));
    parts.push(" = " + totalValue);
    document.getElementById('RollResultLargeText').replaceChildren(...parts);

}

function SkillCheckActivate() {

    var BuffsExplain = "";
    var D6Highest = 0;
    var skillCheckTranslation = i18next.t(currentSkillCheck.toLowerCase() + '_title');
    var combineDice = GetTraitTriggerKey('combine_buffs_trigger') != null;

    for (var i = 0; i < skillCheckBuffs.length; i++) {
        if (combineDice)
            D6Highest += skillCheckBuffs[i];
        else
            if (skillCheckBuffs[i] > D6Highest)
                D6Highest = skillCheckBuffs[i];

        BuffsExplain += ((ui.BuffBreakTotal > 0) ? i18next.t('buff_roll') : i18next.t('break_roll')) + " " + (i + 1) + ": " + skillCheckBuffs[i] + "\n";
    }

    var hardStressBreaks = CountHardStress();
    if (hardStressBreaks > 0)
        BuffsExplain += i18next.t('breaks_skillcheck_hard_stress_roll', { breaksAdded: hardStressBreaks }) + "\n";

    lastSkillCheckTotalValue = skillCheckD20result + SafeParseInt(lastKnownVariables['Stats'][currentSkillCheck]) + (ui.BuffBreakTotal > 0 ? D6Highest : -D6Highest);

    document.getElementById("pushForStressButton").style.display = "flex";
    document.getElementById("addBuffButton").style.display = "flex";
    document.getElementById("addBreakButton").style.display = "flex";

    //When breaks are on the table a buff cancels one instead of adding a die, so the button
    //says what it will actually do.
    var buffCancels = ui.BuffBreakTotal < 0;
    var breakCancels = ui.BuffBreakTotal > 0;
    SetSkillCheckDieButtonText("addBuffButton", buffCancels ? 'remove_break_button' : 'add_buff_button', "SVG/upgrade.svg", buffCancels);
    SetSkillCheckDieButtonText("addBreakButton", breakCancels ? 'remove_buff_button' : 'add_break_button', "SVG/broken-axe.svg", breakCancels);

    //The best a buff can ever add is a 6, so once even that falls short of the target there is
    //no point in letting the player spend stress or buffs on it. An opposed roll's target is the
    //enemy's total, already rolled by now, and a tie goes to the instigator, so matching it is
    //enough. Removing a break still helps, and combined buffs have no ceiling, so neither is blocked.
    var targetValue = ui.currentSkillCheckIsOpposed ? SafeParseInt(currentOpposedEnemyRollResult) : 16;
    var buffIsHopeless = !combineDice && !buffCancels &&
        skillCheckD20result + SafeParseInt(lastKnownVariables['Stats'][currentSkillCheck]) + 6 < targetValue;

    SetSkillCheckButtonDisabled("pushForStressButton", buffIsHopeless);
    SetSkillCheckButtonDisabled("addBuffButton", buffIsHopeless);
    document.getElementById("acceptAndCloseDiceRollButton").style.display = "flex";

    SetStatDiceResultText(skillCheckD20result, D6Highest, lastSkillCheckTotalValue);

    SetMultilineText(document.getElementById('RollResultBuffs'), BuffsExplain);

    var skillcheckLogResult = "";
    var skillCheckSucceed = lastSkillCheckTotalValue >= 16;

    //Check if this is an Opposed check

    if (ui.currentSkillCheckIsOpposed) {

        var enemyName = currentOpposedEnemyName;
        var opposedRollType = currentSkillCheck;

        if (SafeParseInt(lastSkillCheckTotalValue) > SafeParseInt(currentOpposedEnemyRollResult)) {
            skillCheckSucceedImage.src = "SVG/check-mark.svg";
            document.getElementById('SkillCheckResultText').textContent = i18next.t('opposed_roll_winner', { winnerName: lastKnownVariables['CharacterName'], loserName: enemyName });

            skillcheckLogResult = i18next.t('popups.opposed_check_result', { winnerName: lastKnownVariables['CharacterName'], skillType: opposedRollType, loserName: enemyName, highvalue: lastSkillCheckTotalValue, lowvalue: currentOpposedEnemyRollResult });
        }
        else if (SafeParseInt(lastSkillCheckTotalValue) == SafeParseInt(currentOpposedEnemyRollResult)) {
            skillCheckSucceedImage.src = "SVG/uncertainty.svg"
            document.getElementById('SkillCheckResultText').textContent = i18next.t('opposed_roll_tie', { characterName: lastKnownVariables['CharacterName'], enemyName });
            skillcheckLogResult = i18next.t('popups.opposed_check_result_tied', { characterA: lastKnownVariables['CharacterName'], skillType: opposedRollType, characterB: enemyName, sameValue: lastSkillCheckTotalValue });
        }
        else {
            skillCheckSucceedImage.src = "SVG/hazard-sign.svg"
            document.getElementById('SkillCheckResultText').textContent = i18next.t('opposed_roll_winner', { winnerName: enemyName, loserName: lastKnownVariables['CharacterName'] });
            skillcheckLogResult = i18next.t('popups.opposed_check_result', { winnerName: enemyName, skillType: opposedRollType, loserName: lastKnownVariables['CharacterName'], highvalue: currentOpposedEnemyRollResult, lowvalue: lastSkillCheckTotalValue });
        }

        document.getElementById('skillCheckSucceedDiv').style.display = "flex";
    }
    else {
        //Skill checks and casting spells
        skillCheckSucceedImage.src = skillCheckSucceed ? "SVG/check-mark.svg" : "SVG/hazard-sign.svg";
        if (ui.currentSkillCheckIsSpell) {
            document.getElementById('SkillCheckResultText').textContent = i18next.t(skillCheckSucceed ? 'spell_casting_success' : 'spell_casting_failed', { spellName: ui.currentSpellName });
            skillcheckLogResult = i18next.t('popups.spell_cast_result_' + (skillCheckSucceed ? "success" : "failed"), { characterName: lastKnownVariables['CharacterName'], spellName: ui.currentSpellName, lastSkillCheckTotalValue: lastSkillCheckTotalValue })

            if (!skillCheckSucceed)
                skillcheckLogResult += " " + i18next.t('blunder_table.blunder_' + Math.floor(Math.random() * blunderTableAmount));
            else {
                document.getElementById("blunderButton").style.display = "flex";
                document.getElementById("blunderButton").onclick = function () { RollExtraBlunder(); };
            }
        }
        else {
            document.getElementById('SkillCheckResultText').textContent = skillCheckSucceed ? i18next.t('skill_check_success', { skill: skillCheckTranslation }) : i18next.t('skill_check_failed', { skill: skillCheckTranslation });
            skillcheckLogResult = i18next.t('popups.skill_check_result_' + (skillCheckSucceed ? "success" : "failed"), { characterName: lastKnownVariables['CharacterName'], skillCheckTranslation: skillCheckTranslation, lastSkillCheckTotalValue: lastSkillCheckTotalValue })
        }
        document.getElementById('skillCheckSucceedDiv').style.display = "flex";
    }

    var critModData = GetTraitModifier('crit_number_mod');
    var critModResult = critModData['Result'];
    var citThreshold = (defaultValues['critNumber'] + critModResult);
    var resultSmallString = "";
    if (skillCheckD20result >= citThreshold) {

        document.getElementById('RollResults').className = "RollingCurrentResult crit-hit";
        resultSmallString = CreateRollText(i18next.t('popups.skill_check_crit_explain', { critNumber: citThreshold }), "#71ff49");
        skillcheckLogResult += " ";
        skillcheckLogResult += i18next.t('popups.skill_check_result_20') + (critModResult != 0 ? (" " + i18next.t('trait_modifier.modified_explain', { defaultValue: defaultValues['critNumber'], traitName: critModData['TraitName'] })) : "");
    }
    else if (skillCheckD20result == 1) {
        document.getElementById('RollResults').className = "RollingCurrentResult crit-fail";
        resultSmallString = CreateRollText(i18next.t('popups.skill_check_fumble_explain'), "#9a1c1c");
        skillcheckLogResult += " ";
        skillcheckLogResult += i18next.t('popups.skill_check_result_1');
    }

    SetupRollAcceptData(resultSmallString, function () {

        console.log("currentSkillCheckIsSpell: " + ui.currentSkillCheckIsSpell);
        console.log("skillCheckSucceed: " + skillCheckSucceed);
        if (ui.currentSkillCheckIsSpell && !ui.currentSpellIsScroll && skillCheckSucceed && skillCheckD20result != 20)
            AddStress();

        //Natural 20 stress heal
        if (skillCheckD20result == 20) {
            var critModStressHealData = GetTraitModifier('release_stress_crit_mod');
            if (critModStressHealData['Result'] > 0) {
                var stressAmountRemoved = RemoveStressFromInventory(critModStressHealData['Result']);
                if (stressAmountRemoved > 0)
                    skillcheckLogResult += " " + i18next.t('trait_modifier.released_stress_crit_explained', { traitName: critModStressHealData['TraitName'], stressAmountRemoved });
            }
        }

        AddToLog(skillcheckLogResult);
        ResetDiceRollInfo(false);
    });
}

//===================================================================================================

//List panels
function GetHitDamage(amount, hitType, dualWield) {
    return (amount + (dualWield ? 1 : 0)) * hitMultipliers[hitType];
}

function GetEncounterDamageText() {
    if (encounterWeaponSelected == manualWeaponID)
        return document.getElementById('EncounterManualDamage').value;
    return encounterWeapons.find(weapon => weapon.id == encounterWeaponSelected)?.damage ?? "";
}

function DealEncounterDamage() {
    var damageText = String(GetEncounterDamageText());
    var range = GetDamageRange(damageText);
    if (range == null || !IsEnemyTargetable(gm.activeEnemies?.[gm.selectedEnemy]))
        return;

    var attack = {
        enemyKey: gm.selectedEnemy,
        weaponName: encounterWeapons.find(weapon => weapon.id == encounterWeaponSelected)?.name ?? "",
        hitType: encounterHitType,
        dualWield: encounterControls.dualWield.getValue(),
        ignoreArmor: encounterControls.ignoreArmor.getValue()
    };

    if (!range.isDice) {
        ConfirmEncounterDamage(GetHitDamage(range.min, attack.hitType, attack.dualWield), attack);
        return;
    }

    RollDice(damageText, i18next.t('player_damage_enemy_amount', { characterName: lastKnownVariables['CharacterName'] }), function (rollResult) {
        if (rollResult == null)
            return;
        var amount = GetHitDamage(rollResult.total, attack.hitType, attack.dualWield);
        SetupRollAcceptData(CreateRollHeading("fa-solid fa-burst", amount), function () {
            ConfirmEncounterDamage(amount, attack);
        });
    });
}

function ConfirmEncounterDamage(amount, attack) {
    var enemy = gm.activeEnemies?.[attack.enemyKey];
    if (enemy == null)
        return;

    if (amount <= 0) {
        NegativeAlert(i18next.t('popups.damage_enemy_no_damage_error', { characterName: lastKnownVariables['CharacterName'], enemyName: enemy['EnemyName'] }));
        return;
    }

    ConfirmWindowPopup(i18next.t('popups.deal_damage_confirm', { amount, enemyName: GetEncounterEnemyName(enemy) }), function () {
        ApplyDamageToEnemy(attack.enemyKey, amount, attack.weaponName, attack.ignoreArmor);
        ResetEncounterDamage();
    });
}

function ResetEncounterDamage() {
    encounterWeaponSelected = null;
    encounterHitType = "normal";
    encounterControls.dualWield.setValue(false);
    encounterControls.ignoreArmor.setValue(false);
    document.getElementById('EncounterManualDamage').value = "";
    RenderEncounterDamage();
}

function ApplyDamageToEnemy(enemyKey, amount, weaponName, ignoreArmor) {
    var enemy = gm.activeEnemies?.[enemyKey];
    if (enemy == null || SafeParseBool(enemy['IsDead'])) {
        NegativeAlert(i18next.t('popups.damage_enemy_pointless_error'));
        return;
    }

    var damageReduce = ignoreArmor ? 0 : SafeParseInt(enemy['DamageReduction']);
    var playerDamageAmount = Math.max(1, amount - damageReduce);

    SetStatistic("EnemyDamage", playerDamageAmount);

    var enemyCurrentArmor = SafeParseInt(enemy['Armor']);
    var armorDamage = ignoreArmor ? 0 : Math.min(playerDamageAmount, enemyCurrentArmor);
    var woundDamage = playerDamageAmount - armorDamage;

    enemy['Damage'] = SafeParseInt(enemy['Damage']) + playerDamageAmount;
    enemy['MaxArmor'] = GetEnemyMaxArmor(enemy);
    enemy['Armor'] = enemyCurrentArmor - armorDamage;
    enemy['Wounds'] = SafeParseInt(enemy['Wounds']) + woundDamage;
    var enemyHD = SafeParseInt(enemy['HD']);
    var enemyWounds = enemy['Wounds'];

    var enemyIsDead = false;
    var diceResult = 0;
    if (woundDamage > 0 && enemyWounds >= enemyHD) {
        diceResult = d20.roll(enemyHD + "d6");
        enemyIsDead = diceResult <= enemyWounds;
    }

    var characterName = lastKnownVariables['CharacterName'];
    var enemyName = enemy['EnemyName'];
    var logText = "";
    if (weaponName != "") {
        if (damageReduce > 0)
            logText = i18next.t('popups.player_damage_to_enemy_reduced_weapon', { weaponName, characterName, damageAmount: amount, reducedDamage: playerDamageAmount, enemyName });
        else
            logText = i18next.t('popups.player_damage_to_enemy_weapon', { weaponName, characterName, damageAmount: amount, enemyName });
    }
    else {
        if (damageReduce > 0)
            logText = i18next.t('popups.player_damage_to_enemy_reduced', { characterName, damageAmount: amount, reducedDamage: playerDamageAmount, enemyName });
        else
            logText = i18next.t('popups.player_damage_to_enemy', { characterName, damageAmount: amount, enemyName });
    }
    if (enemy['Armor'] == 0 && woundDamage == 0 && armorDamage > 0) {
        logText += " ";
        logText += i18next.t('popups.player_damage_enemy_armor_depleted');
    }
    else if (woundDamage > 0 && armorDamage)
        logText += " " + i18next.t('popups.player_damage_enemy_armor_depleted_and_wounded', { woundDamage: woundDamage });
    else if (armorDamage > 0)
        logText += " " + i18next.t('popups.player_damage_enemy_armor_damaged');
    else
        logText += " " + i18next.t('popups.player_damage_enemy_wounded', { woundDamage: woundDamage });

    if (enemyIsDead) {
        logText += " ";
        logText += i18next.t('popups.player_damage_enemy_died', { diceResult: diceResult, wounds: enemy['Wounds'] });
        enemy['IsDead'] = true;
    }
    else {
        if (woundDamage > 0) {
            logText += " ";
            logText += i18next.t('popups.player_damage_enemy_survived');
        }
    }
    UpdateEnemy(enemyKey, enemy);
    AddToLog(logText);
}

document.getElementById('EncounterDealDamage').addEventListener('click', DealEncounterDamage);
document.getElementById('EncounterManualDamage').addEventListener('input', RenderEncounterDamage);
document.querySelectorAll('.EncounterOpposedButton').forEach(button => {
    button.addEventListener('click', () => StartOpposedRoll(button.dataset.stat));
});

//Encounter panel
function GetEncounterGroups(includeHidden = false) {
    var groups = [];
    if (gm.activeEnemies == null)
        return groups;

    for (const [key, value] of Object.entries(gm.activeEnemies)) {
        if (!includeHidden && !SafeParseBool(value['VisibleToPlayer']))
            continue;
        var group = groups.find(entry => entry.name == value['EnemyName']);
        if (group == null) {
            group = { name: value['EnemyName'], enemies: [] };
            groups.push(group);
        }
        group.enemies.push({ key, value });
    }
    groups.forEach(group => group.enemies.sort((a, b) => SafeParseInt(a.value['EnemyNumber']) - SafeParseInt(b.value['EnemyNumber'])));
    return groups;
}

function GetEncounterEnemyName(enemy) {
    var group = GetEncounterGroups().find(entry => entry.name == enemy['EnemyName']);
    if (group == null || group.enemies.length < 2)
        return enemy['EnemyName'];
    return enemy['EnemyName'] + " " + enemy['EnemyNumber'];
}

function GetEnemyStatus(enemy) {
    var isDead = SafeParseBool(enemy['IsDead']);
    var armor = SafeParseInt(enemy['Armor']);
    var wounds = SafeParseInt(enemy['Wounds']);
    return {
        text: isDead ? i18next.t('status_dead') : i18next.t(GetWellnessKey(armor, SafeParseInt(enemy['HD']), wounds)),
        isHurt: isDead || (armor <= 0 && wounds > 0)
    };
}

//Enemy conditions
const conditionMenus = {};

function GetEnemyConditions(enemy) {
    var active = enemy?.['Conditions'] ?? {};
    return enemyConditions.filter(condition => SafeParseBool(active[condition.key]));
}

function CreateConditionIcon(condition) {
    var icon = document.createElement("img");
    icon.className = "EnemyConditionIcon";
    icon.src = "./SVG/" + condition.svg;
    icon.alt = i18next.t('conditions.' + condition.key + '_name');
    return icon;
}

function GetEnemyConditionNames(enemy) {
    return GetEnemyConditions(enemy).map(condition => i18next.t('conditions.' + condition.key + '_name'));
}

function AppendSelectConditionNames(container, enemies) {
    Array.from(container.children).forEach((button, index) => {
        if (enemies[index] == null)
            return;
        GetEnemyConditionNames(enemies[index].value).forEach(name => {
            var line = document.createElement("small");
            line.className = "EnemyConditionLine";
            line.textContent = name;
            button.appendChild(line);
        });
    });
}

function SetEnemyCondition(enemyKey, conditionKey, isActive) {
    var enemy = gm.activeEnemies?.[enemyKey];
    if (enemy == null || SafeParseBool(enemy['IsDead']))
        return;
    if (SafeParseBool(enemy['Conditions']?.[conditionKey]) == isActive)
        return;

    var logText = i18next.t(isActive ? 'popups.enemy_condition_added' : 'popups.enemy_condition_removed', {
        characterName: character.selectedCharacter != -1 ? lastKnownVariables['CharacterName'] : session.user?.displayName,
        enemyName: GetEncounterEnemyName(enemy),
        conditionName: i18next.t('conditions.' + conditionKey + '_name')
    });
    var conditionRef = ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies/" + enemyKey + "/Conditions/" + conditionKey);
    if (isActive)
        set(conditionRef, true);
    else
        remove(conditionRef);
    AddToLog(logText);
}

function RenderEnemyConditions(container, enemyKey, canEdit) {
    conditionMenus[container.id]?.destroy();
    delete conditionMenus[container.id];
    container.querySelectorAll('.EnemyCondition').forEach(chip => chip._tippy?.destroy());
    container.innerHTML = "";

    var active = GetEnemyConditions(gm.activeEnemies?.[enemyKey]);
    active.forEach(condition => {
        var chip = document.createElement("span");
        chip.className = "EnemyCondition";
        chip.appendChild(CreateConditionIcon(condition));
        var name = document.createElement("span");
        name.textContent = i18next.t('conditions.' + condition.key + '_name');
        chip.appendChild(name);
        if (canEdit) {
            var removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "EnemyConditionRemove";
            removeButton.replaceChildren(CreateIcon("fa-solid fa-xmark"));
            removeButton.onclick = () => SetEnemyCondition(enemyKey, condition.key, false);
            chip.appendChild(removeButton);
        }
        tippy(chip, { content: i18next.t('conditions.' + condition.key + '_description'), maxWidth: 300 });
        container.appendChild(chip);
    });

    if (!canEdit) {
        if (active.length == 0)
            container.textContent = i18next.t('encounter_conditions_none');
        return;
    }

    var addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "EnemyConditionAdd";
    addButton.replaceChildren(CreateIcon("fa-solid fa-plus"));
    if (active.length == 0)
        addButton.append(" " + i18next.t('encounter_conditions_add'));
    container.appendChild(addButton);

    var menu = document.createElement("div");
    menu.className = "EnemyConditionMenu";
    enemyConditions.forEach(condition => {
        var isActive = active.includes(condition);
        var option = document.createElement("button");
        option.type = "button";
        option.setAttribute('aria-pressed', isActive);
        option.appendChild(CreateConditionIcon(condition));
        option.append(i18next.t('conditions.' + condition.key + '_name'));
        option.onclick = () => {
            conditionMenus[container.id]?.hide();
            SetEnemyCondition(enemyKey, condition.key, !isActive);
        };
        menu.appendChild(option);
    });
    conditionMenus[container.id] = tippy(addButton, {
        content: menu,
        interactive: true,
        trigger: 'click',
        placement: 'bottom-end',
        appendTo: () => document.body,
        maxWidth: 380
    });
}

function CreateEncounterTab(group, isOpen, canOpen) {
    var tab = document.createElement("button");
    tab.type = "button";
    tab.className = "ToolkitTab EncounterTab" + (isOpen ? " isSelected" : "") + (canOpen ? "" : " isLocked");

    var isSingle = group.enemies.length == 1;
    var status = isSingle ? GetEnemyStatus(group.enemies[0].value) : null;

    if (isSingle) {
        var number = document.createElement("b");
        number.className = "EncounterTabNumber";
        number.textContent = group.enemies[0].value['EnemyNumber'] ?? "?";
        tab.appendChild(number);
    }

    var textDiv = document.createElement("div");
    textDiv.className = "EncounterTabText";
    tab.appendChild(textDiv);

    var name = document.createElement("span");
    name.textContent = group.name;
    textDiv.appendChild(name);

    var detail = document.createElement("small");
    var hiddenCount = group.enemies.filter(enemy => !SafeParseBool(enemy.value['VisibleToPlayer'])).length;
    detail.textContent = isSingle ? status.text : i18next.t('encounter_enemy_count', { count: group.enemies.length });
    if (hiddenCount > 0)
        detail.textContent += " · " + (isSingle ? i18next.t('gm_hidden_label') : i18next.t('encounter_hidden_count', { count: hiddenCount }));
    detail.classList.toggle("EncounterHurtText", isSingle && status.isHurt);
    textDiv.appendChild(detail);

    var conditionNames = isSingle ? GetEnemyConditionNames(group.enemies[0].value) : [];
    if (conditionNames.length > 0) {
        var conditionLine = document.createElement("small");
        conditionLine.className = "EnemyConditionLine";
        conditionLine.textContent = conditionNames.join(", ");
        textDiv.appendChild(conditionLine);
    }

    tab.onclick = function () {
        if (!canOpen)
            return;
        if (isOpen)
            InspectEnemy(gm.selectedEnemy);
        else
            InspectEnemy((group.enemies.find(enemy => !SafeParseBool(enemy.value['IsDead'])) ?? group.enemies[0]).key);
    };
    return tab;
}

function RenderEncounterPanel() {
    var groups = GetEncounterGroups();
    var canOpen = character.selectedCharacter != -1;
    var openGroup = canOpen ? groups.find(group => group.enemies.some(enemy => enemy.key == gm.selectedEnemy)) : null;

    var isGM = session.user != null && session.user.uid == session.activeGMIDID;
    document.getElementById('CurrentEncounterPanel').style.display = (groups.length > 0 || isGM) ? "block" : "none";
    document.getElementById('EncounterTabRow').style.display = groups.length > 0 ? "" : "none";

    var tabRow = document.getElementById('EncounterTabRow');
    tabRow.innerHTML = "";
    tabRow.classList.toggle("isCollapsed", openGroup == null);
    groups.forEach(group => tabRow.appendChild(CreateEncounterTab(group, group == openGroup, canOpen)));

    document.getElementById('EncounterCollapsedActions').style.display = openGroup == null ? "flex" : "none";
    document.querySelector('#EncounterCollapsedActions .rollCombatOrder').style.display = groups.length > 0 ? "" : "none";
    document.getElementById('OpenEnemyMenu').style.display = isGM ? "" : "none";
    document.getElementById('EncounterGMToolsButton').style.display = isGM ? "" : "none";

    document.getElementById('EncounterPage').style.display = openGroup != null ? "block" : "none";
    if (openGroup == null)
        return;

    var enemy = gm.activeEnemies[gm.selectedEnemy];
    var isGroup = openGroup.enemies.length > 1;

    document.getElementById('EncounterEnemyRow').style.display = isGroup ? "flex" : "none";
    if (isGroup) {
        document.getElementById('EncounterGroupName').textContent = openGroup.name;
        CreateSegmented(document.getElementById('EncounterEnemySelect'), {
            options: openGroup.enemies.map(entry => ({
                value: entry.key,
                label: String(entry.value['EnemyNumber'] ?? "?"),
                detail: GetEnemyStatus(entry.value).text
            })),
            value: gm.selectedEnemy,
            onChange: (key) => InspectEnemy(key)
        });
        AppendSelectConditionNames(document.getElementById('EncounterEnemySelect'), openGroup.enemies);
    }

    var status = GetEnemyStatus(enemy);
    var damageDealt = SafeParseInt(enemy['Damage']);
    var statusEl = document.getElementById('EncounterEnemyStatus');
    var damageEl = document.getElementById('EncounterEnemyDamage');
    document.getElementById('EncounterEnemyName').textContent = GetEncounterEnemyName(enemy);
    statusEl.textContent = status.text;
    statusEl.classList.toggle("EncounterHurtText", status.isHurt);
    damageEl.textContent = damageDealt;
    damageEl.classList.toggle("EncounterHurtText", damageDealt > 0);
    damageEl.classList.toggle("EncounterMutedText", damageDealt <= 0);

    var canTarget = IsEnemyTargetable(enemy);
    document.querySelectorAll('.EncounterOpposedButton').forEach(button => { button.disabled = !canTarget; });
    RenderEnemyConditions(document.getElementById('EncounterEnemyConditions'), gm.selectedEnemy, canTarget);

    RenderEncounterDamage();
}

function RenderGMEncounterPanel() {
    var groups = GetEncounterGroups(true);
    var totalCount = Object.keys(gm.activeEnemies ?? {}).length;
    var visibleCount = GetEncounterGroups().reduce((count, group) => count + group.enemies.length, 0);
    var openGroup = groups.find(group => group.enemies.some(enemy => enemy.key == gm.selectedEnemy));

    document.getElementById('GMEncounterVisibleCount').textContent = i18next.t('gm_encounter_visible_count', { visible: visibleCount, total: totalCount });
    document.getElementById('GMEncounterEmpty').style.display = totalCount == 0 ? "" : "none";
    document.getElementById('removeAllEnemies').disabled = totalCount == 0;

    var tabRow = document.getElementById('GMEncounterTabRow');
    tabRow.innerHTML = "";
    tabRow.classList.toggle("isCollapsed", openGroup == null);
    groups.forEach(group => tabRow.appendChild(CreateEncounterTab(group, group == openGroup, true)));

    document.getElementById('InspectingEnemyPanel').style.display = openGroup != null ? "block" : "none";
    document.getElementById('ActiveEnemiesButtons').style.display = openGroup != null ? "none" : "block";
    if (openGroup == null)
        return;

    var isGroup = openGroup.enemies.length > 1;
    document.getElementById('GMEnemyRow').style.display = isGroup ? "flex" : "none";
    if (isGroup) {
        document.getElementById('GMGroupName').textContent = openGroup.name;
        CreateSegmented(document.getElementById('GMEnemySelect'), {
            options: openGroup.enemies.map(entry => ({
                value: entry.key,
                label: String(entry.value['EnemyNumber'] ?? "?"),
                detail: GetEnemyStatus(entry.value).text
            })),
            value: gm.selectedEnemy,
            onChange: (key) => InspectEnemy(key)
        });
        AppendSelectConditionNames(document.getElementById('GMEnemySelect'), openGroup.enemies);
    }

    var enemy = gm.activeEnemies[gm.selectedEnemy];
    if (enemy['EnemyName'] != document.getElementById('spawnEnemyName').textContent)
        document.getElementById('spawnEnemyName').textContent = enemy['EnemyName'];

    var maxArmor = GetEnemyMaxArmor(enemy);
    gmControls.enemyStats['Armor'].setLimits(0, maxArmor);
    enemyStatblocks.forEach(key => gmControls.enemyStats[key].setValue(key == "MaxArmor" ? maxArmor : enemy[key]));
    gmControls.enemyDead.setValue(SafeParseBool(enemy['IsDead']));
    gmControls.enemyVisible.setValue(SafeParseBool(enemy['VisibleToPlayer']));
    RenderEnemyConditions(document.getElementById('GMEnemyConditions'), gm.selectedEnemy, !SafeParseBool(enemy['IsDead']));

    document.getElementById('removeMonsterButton').textContent = i18next.t('remove_enemy_button', { enemyName: enemy['EnemyName'] });
    document.getElementById('enemyDeathRollButton').disabled = SafeParseBool(enemy['IsDead']) || SafeParseInt(enemy['Wounds']) <= 0;
}

function RenderEncounterDamage() {
    var weaponOptions = encounterWeapons.map(weapon => ({ value: weapon.id, label: weapon.name, detail: String(weapon.damage) }));
    weaponOptions.push({ value: manualWeaponID, label: i18next.t('encounter_manual_button') });
    CreateSegmented(document.getElementById('EncounterWeaponSelect'), {
        options: weaponOptions,
        value: encounterWeaponSelected,
        deselectable: true,
        onChange: (weaponID) => {
            encounterWeaponSelected = weaponID;
            RenderEncounterDamage();
        }
    });

    document.getElementById('EncounterDamageOptions').style.display = encounterWeaponSelected != null ? "" : "none";
    if (encounterWeaponSelected == null)
        return;

    document.getElementById('EncounterManualDamage').style.display = encounterWeaponSelected == manualWeaponID ? "" : "none";

    var range = GetDamageRange(GetEncounterDamageText());
    var dualWield = encounterControls.dualWield.getValue();
    var FormatHit = (amount, hitType) => Math.max(0, GetHitDamage(amount, hitType, dualWield));
    var FormatRange = (hitType) => {
        if (range == null)
            return "?";
        return range.isDice ? FormatHit(range.min, hitType) + "-" + FormatHit(range.max, hitType) : String(FormatHit(range.min, hitType));
    };

    CreateSegmented(document.getElementById('EncounterHitType'), {
        options: Object.keys(hitMultipliers).map(hitType => ({
            value: hitType,
            label: i18next.t('encounter_hit_' + hitType),
            detail: FormatRange(hitType)
        })),
        value: encounterHitType,
        onChange: (hitType) => {
            encounterHitType = hitType;
            RenderEncounterDamage();
        }
    });

    var dealButton = document.getElementById('EncounterDealDamage');
    var bestHit = range == null ? 0 : FormatHit(range.max, encounterHitType);
    dealButton.disabled = bestHit <= 0 || !IsEnemyTargetable(gm.activeEnemies?.[gm.selectedEnemy]);
    if (range != null && range.isDice)
        dealButton.textContent = i18next.t('encounter_roll_damage_button', { range: FormatRange(encounterHitType) });
    else
        dealButton.textContent = i18next.t('encounter_deal_damage_button', { amount: FormatRange(encounterHitType) });
}

//Monsters
// Initialize enemy extra info note Quill
const enemyExtraInfoNoteQuill = new Quill('#EnemyInfo-editor-container', {
    theme: 'snow',
    formats: quilFormats,
    modules: {
        toolbar: '#enemyNoteToolbar'
    }
});

let enemyExtraInfoNoteQuillNameSaveTimeout;
enemyExtraInfoNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(enemyExtraInfoNoteQuillNameSaveTimeout);
        enemyExtraInfoNoteQuillNameSaveTimeout = setTimeout(() => {
            if (gm.selectedEnemy != -1) {
                var markdownText = deltaToMarkdownSingleLine(enemyExtraInfoNoteQuill.getContents());
                console.log("Saved as: " + markdownText);
                set(ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies/" + gm.selectedEnemy + "/Notes"), markdownText);
            }
        }, 300); // Save .3 second after user stops typing
    }
});

function deltaToMarkdownSingleLine(delta) {
    return delta.ops.map(op => {
        let text = op.insert;
        text = text.replace(/(\r\n|\n|\r)/gm, "<br>");
        console.log("Testing " + text);

        if (op.attributes) {
            if (op.attributes.bold) text = `**${text}**`;
            if (op.attributes.italic) text = `*${text}*`;
            if (op.attributes.underline) text = `__${text}__`;
        }

        return text;
    }).join('');
}

function setMarkdownAsHtml(markdown, quillInstance) {
    if (typeof markdown === 'string' || markdown instanceof String) {
        const html = marked.parse(markdown);
        const htmlWithNewlines = html.replace(/\n/g, '<br>');
        quillInstance.clipboard.dangerouslyPasteHTML(htmlWithNewlines);
        return;
    }
    enemyExtraInfoNoteQuill.setSelection(null);
    enemyExtraInfoNoteQuill.setText(i18next.t('enter_notes_here_explain'));
}

function UpdateActiveEnemylist() {
    if (gm.activeEnemies?.[gm.selectedEnemy] == null)
        gm.selectedEnemy = -1;

    UpdateInspectEnemyPanel();
}

function InspectEnemy(enemyID) {

    if (gm.selectedEnemy == enemyID)
        gm.selectedEnemy = -1;
    else
        gm.selectedEnemy = enemyID;

    //Update the enemy notes
    enemyExtraInfoNoteQuill.setSelection(null);
    enemyExtraInfoNoteQuill.setText(i18next.t('enter_notes_here_explain_enemies'));

    if (gm.selectedEnemy != -1) {
        get(ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies/" + gm.selectedEnemy + "/Notes")).then((snapshot) => {
            if (snapshot.exists()) {
                setMarkdownAsHtml(snapshot.val(), enemyExtraInfoNoteQuill);
            }
            UpdateInspectEnemyPanel();
        });

        UpdateInspectEnemyPanel();
    }
    else
        UpdateInspectEnemyPanel();

    toolkitDamageAmountChanged();
}

function UpdateInspectEnemyPanel() {
    RenderGMEncounterPanel();
    RenderEncounterPanel();
}

document.getElementById('spawnEnemyName').addEventListener('input', inspectEnemyChanged);

function inspectEnemyChanged() {

    if (gm.selectedEnemy == -1)
        return;

    if (gm.activeEnemies[gm.selectedEnemy] == null)
        return;

    var newEnemyState = gm.activeEnemies[gm.selectedEnemy];
    newEnemyState['EnemyName'] = LimitStringLength(document.getElementById('spawnEnemyName').textContent);

    UpdateEnemy(gm.selectedEnemy, newEnemyState);
}

function GetWellnessColor(armor, hd, wounds) {
    if (armor > 0)
        return "rgba(40, 48, 51, 0.85)";
    if (wounds <= 0)
        return "rgb(255, 255, 255)";
    return "rgb(255, " + (255 - (wounds / (hd * 6) * 200)) + ", 0)";
}

function GetWellnessKey(armor, hd, wounds) {
    if (armor > 0) return 'wellnessstate_armored';
    if (wounds <= 0) return 'wellnessstate_5';

    var currentState = wounds / (hd * 6);
    if (currentState < 0.2) return 'wellnessstate_4';
    if (currentState < 0.4) return 'wellnessstate_3';
    if (currentState < 0.6) return 'wellnessstate_2';
    if (currentState < 0.8) return 'wellnessstate_1';
    return 'wellnessstate_0';
}

document.getElementById('rollNPCCheck').addEventListener('click', function () {
    if (gm.selectedEnemy == -1)
        return;

    var roll = d20.roll("1d20");
    var skillValue = SafeParseInt(gm.activeEnemies[gm.selectedEnemy]['Skill']);
    var resultValue = roll + skillValue;
    if (resultValue >= 16)
        AddToLog(i18next.t('npc_skillcheck_result_won', { value: resultValue, enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
    else
        AddToLog(i18next.t('npc_skillcheck_result_lost', { value: resultValue, enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'] }));
});

document.querySelectorAll('.rollCombatOrder').forEach(button => {
    button.addEventListener('click', function () {

        if (lightDice.lightDiceTotal <= 0) {
            InformationAlert(i18next.t('popups.combat_order_no_light'), i18next.t('popups.combat_order_title'), true);
            return;
        }
        if (lightDice.lightDiceTotal >= lightDice.uniquePlayersThatNeedLight) {
            InformationAlert(i18next.t('popups.combat_order_bright_light'), i18next.t('popups.combat_order_title'), true);
            return;
        }

        RollDice("2d6", i18next.t('popups.rolling_combat_order_explain'), function (rollResult) {

            var pcRoll = rollResult.sets[0].rolls[0].value;
            var enemyRoll = rollResult.sets[0].rolls[1].value;
            var result = "";

            if (enemyRoll >= pcRoll)
                result += i18next.t('popups.combat_order_result_enemies', { pcRoll: pcRoll, enemyRoll: enemyRoll });
            else
                result += i18next.t('popups.combat_order_result_players', { pcRoll: pcRoll, enemyRoll: enemyRoll });

            SetupRollAcceptData(result, function () {
                AddToLog(result);
            });
        });
    });
});

document.getElementById("removeAllEnemies").addEventListener("click", function (event) {
    ConfirmWindowPopup(i18next.t('popups.remove_all_enemies_confirm'), function () {
        for (const [key, value] of Object.entries(gm.activeEnemies)) {
            if (value != null)
                push(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/Session/DefeatedEnemies"), value);
        }
        set(ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies"), []);
        InformationAlert(i18next.t('popups.remove_all_enemies_success'), i18next.t('popups.remove_all_enemies_title'), false);
    });
});

document.getElementById("addCustomMonster").addEventListener("click", function (event) {
    var randomID = GetUniqueID();
    UpdateEnemy(randomID, GetCustomMonster(i18next.t('unknown_enemy')));
    InspectEnemy(randomID);
});

function GetCustomMonster(enemyName) {
    var newEnemy = [];
    newEnemy['EnemyName'] = enemyName;
    newEnemy['HD'] = 1;
    newEnemy['Armor'] = 0;
    newEnemy['MaxArmor'] = 0;
    newEnemy['Skill'] = 1;
    newEnemy['Morale'] = 10;
    newEnemy['Wounds'] = 0;
    newEnemy['Notes'] = "";
    newEnemy['IsDead'] = false;
    newEnemy['VisibleToPlayer'] = false;
    return newEnemy;
}

//Preset stats given as dice or as HD+N
function ResolvePresetEnemyStat(value, hd = 0) {
    if (typeof value !== "string")
        return SafeParseInt(value);
    if (value.startsWith("HD"))
        return hd + (parseInt(value.slice(2)) || 0);
    return isValidDice(value) ? d20.roll(value) : SafeParseInt(value);
}

function AddEnemyFromDatabase(presetEnemyKey) {
    if (presets.databasePresetEnemies[presetEnemyKey] != null) {
        var newEnemy = GetCustomMonster(i18next.t('preset_enemies.' + presetEnemyKey + "_name"));
        newEnemy['HD'] = ResolvePresetEnemyStat(presets.databasePresetEnemies[presetEnemyKey]['HD']);
        newEnemy['Armor'] = SafeParseInt(presets.databasePresetEnemies[presetEnemyKey]['Armor']);
        newEnemy['MaxArmor'] = newEnemy['Armor'];
        newEnemy['Skill'] = ResolvePresetEnemyStat(presets.databasePresetEnemies[presetEnemyKey]['Skill'], newEnemy['HD']);
        newEnemy['DamageReduction'] = SafeParseInt(presets.databasePresetEnemies[presetEnemyKey]['DamageReduction']);
        newEnemy['Morale'] = SafeParseInt(presets.databasePresetEnemies[presetEnemyKey]['Morale']);
        newEnemy['Notes'] = i18next.t('preset_enemies.' + presetEnemyKey + "_md_description");
        UpdateEnemy(GetUniqueID(), newEnemy);
    }
}

function AddEnemyFromSaved(savedEnemyKey) {
    if (gm.savedEnemies == null || gm.savedEnemies[savedEnemyKey] == null)
        return;
    var savedEnemy = gm.savedEnemies[savedEnemyKey];
    var newEnemy = GetCustomMonster(savedEnemy['EnemyName']);
    newEnemy['HD'] = SafeParseInt(savedEnemy['HD']);
    newEnemy['MaxArmor'] = SafeParseInt(savedEnemy['MaxArmor']);
    newEnemy['Armor'] = newEnemy['MaxArmor'];
    if (savedEnemy['DamageReduction'] != null)
        newEnemy['DamageReduction'] = SafeParseInt(savedEnemy['DamageReduction']);
    newEnemy['Skill'] = SafeParseInt(savedEnemy['Skill']);
    newEnemy['Morale'] = SafeParseInt(savedEnemy['Morale']);
    if (savedEnemy['Notes'] != null)
        newEnemy['Notes'] = savedEnemy['Notes'];
    UpdateEnemy(GetUniqueID(), newEnemy);
}

function UpdateEnemy(id, enemyToAdd) {
    if (enemyToAdd['EnemyNumber'] == null || enemyToAdd['EnemyNumber'] == undefined) {
        var numberExludeArray = [];
        if (gm.activeEnemies != null)
            for (const [key, value] of Object.entries(gm.activeEnemies)) {
                numberExludeArray.push(SafeParseInt(value['EnemyNumber']));
            }
        for (let index = 1; index < 100; index++) {
            if (!numberExludeArray.includes(index)) {
                enemyToAdd['EnemyNumber'] = index;
                break;
            }
        }
    }
    set(ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies/" + id), enemyToAdd);
}

document.getElementById("moraleRollButton").addEventListener("click", function (event) {
    if (gm.selectedEnemy != -1) {
        if (gm.activeEnemies[gm.selectedEnemy] != null) {
            RollDice("2d6", i18next.t('gm_roll_morale_title'), function (rollResult) {

                var total = rollResult.total;
                var morale = SafeParseInt(gm.activeEnemies[gm.selectedEnemy]['Morale']);

                var resultText = "";
                if (total > morale)
                    resultText = i18next.t('popups.gm_roll_morale_result_failed', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'], morale: morale, total: total });
                else
                    resultText = i18next.t('popups.gm_roll_morale_result_success', { enemyName: gm.activeEnemies[gm.selectedEnemy]['EnemyName'], morale: morale, total: total });

                SetupRollAcceptData(resultText, function () {
                    AddToLog(resultText);
                });
            });
        }
    }
});

document.getElementById("enemyDeathRollButton").addEventListener("click", function (event) {
    var enemyID = gm.selectedEnemy;
    var enemy = gm.activeEnemies?.[enemyID];
    if (enemy == null)
        return;

    var diceResult = d20.roll(SafeParseInt(enemy['HD']) + "d6");
    var enemyIsDead = diceResult <= SafeParseInt(enemy['Wounds']);
    InformationAlert(i18next.t(enemyIsDead ? 'popups.enemy_death_roll_died' : 'popups.enemy_death_roll_survived', { enemyName: enemy['EnemyName'] }), i18next.t('popups.enemy_death_roll_title'), true);
    if (enemyIsDead) {
        enemy['IsDead'] = true;
        UpdateEnemy(enemyID, enemy);
    }
});

document.getElementById("enemyCopy").addEventListener("click", function (event) {
    if (gm.selectedEnemy != -1) {
        if (gm.activeEnemies[gm.selectedEnemy] != null) {
            var copiedEnemy = { ...gm.activeEnemies[gm.selectedEnemy] }
            copiedEnemy['EnemyNumber'] = null;
            UpdateEnemy(GetUniqueID(), copiedEnemy);
        }
    }
});

document.getElementById("saveEnemyButton").addEventListener("click", function (event) {
    if (gm.selectedEnemy == -1 || gm.activeEnemies == null || gm.activeEnemies[gm.selectedEnemy] == null)
        return;
    var enemy = gm.activeEnemies[gm.selectedEnemy];
    var savedEnemy = {
        EnemyName: enemy['EnemyName'],
        HD: SafeParseInt(enemy['HD']),
        MaxArmor: GetEnemyMaxArmor(enemy),
        Skill: SafeParseInt(enemy['Skill']),
        Morale: SafeParseInt(enemy['Morale']),
        Notes: enemy['Notes'] ?? ""
    };
    if (enemy['DamageReduction'] != null)
        savedEnemy['DamageReduction'] = SafeParseInt(enemy['DamageReduction']);

    var savedEnemiesPath = "Parties/" + session.currentPartyID + "/GameMaster/SavedEnemies";
    var existingKey = null;
    if (gm.savedEnemies != null)
        for (const [key, value] of Object.entries(gm.savedEnemies))
            if (value['EnemyName'] == savedEnemy['EnemyName'])
                existingKey = key;

    var onSaved = () => LogUpdateToast(i18next.t('popups.saved_enemy_success', { enemyName: savedEnemy['EnemyName'] }));
    if (existingKey != null)
        ConfirmWindowPopup(i18next.t('popups.saved_enemy_overwrite_confirm', { enemyName: savedEnemy['EnemyName'] }), function () {
            set(ref(fb.db, savedEnemiesPath + "/" + existingKey), savedEnemy).then(onSaved);
        });
    else
        push(ref(fb.db, savedEnemiesPath), savedEnemy).then(onSaved);
});

document.getElementById("removeMonsterButton").addEventListener("click", function (event) {
    if (gm.selectedEnemy != -1)
        if (gm.activeEnemies[gm.selectedEnemy]['IsDead'])
            RemoveEnemy(gm.selectedEnemy);
        else {
            ConfirmWindowPopup(i18next.t('popups.remove_enemy_not_dead_confirm'), function () {
                RemoveEnemy(gm.selectedEnemy);
            });
        }
});

function RemoveEnemy(id) {
    var enemyName = "??";
    if (gm.selectedEnemy == id)
        gm.selectedEnemy = -1;
    if (gm.activeEnemies[id] != null) {
        enemyName = gm.activeEnemies[id]['EnemyName']
        push(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/Session/DefeatedEnemies"), gm.activeEnemies[id]);
    }

    remove(ref(fb.db, "Parties/" + session.currentPartyID + "/ActiveEnemies/" + id));
    UpdateActiveEnemylist();

    InformationAlert(i18next.t('popups.remove_enemy_success', { enemyName: enemyName }), i18next.t('removed_enemy_title'), false);
}

//Events

document.getElementById("removeEventButton").addEventListener("click", function (event) {
    if (gm.selectedEvent == -1)
        return;
    ConfirmWindowPopup(i18next.t('popups.remove_event_confirm', { eventName: gm.worldEvents[gm.selectedEvent]['EventName'] }), function () {
        set(ref(fb.db, "Parties/" + session.currentPartyID + "/WorldEvents/" + gm.selectedEvent), null);
        gm.selectedEvent = -1;
        UpdateGMActiveEventList();
    });
});

document.getElementById("AddWorldEventButton").addEventListener("click", function (event) {
    var randomID = GetUniqueID();
    UpdateEvent(randomID, GetEmptyEvent(i18next.t('unknown_event')));
    InspectEvent(randomID);
});

function UpdateEvent(id, eventToUpdate) {
    console.log("eventToUpdate: " + eventToUpdate);
    set(ref(fb.db, "Parties/" + session.currentPartyID + "/WorldEvents/" + id), eventToUpdate);
}

function UpdateGMActiveEventList() {
    if (gm.worldEvents?.[gm.selectedEvent] == null)
        gm.selectedEvent = -1;

    var events = Object.entries(gm.worldEvents ?? {});
    var visibleCount = events.filter(([key, value]) => SafeParseBool(value['VisibleToPlayer'])).length;
    document.getElementById('GMWorldEventsVisibleCount').textContent = i18next.t('gm_encounter_visible_count', { visible: visibleCount, total: events.length });
    document.getElementById('GMWorldEventsEmpty').style.display = events.length == 0 ? "block" : "none";

    var eventList = document.getElementById('GMWorldEventList');
    eventList.innerHTML = "";
    events.forEach(([key, value]) => eventList.appendChild(CreateGMEventRow(key, value)));

    document.getElementById("editEventPanel").style.display = gm.selectedEvent != -1 ? "block" : "none";
    if (gm.selectedEvent == -1)
        return;

    var selectedEvent = gm.worldEvents[gm.selectedEvent];
    if (selectedEvent['EventName'] != document.getElementById('eventName').textContent)
        document.getElementById('eventName').textContent = selectedEvent['EventName'];

    if (selectedEvent['EventSource'] != document.getElementById('eventGiver').textContent)
        document.getElementById('eventGiver').textContent = selectedEvent['EventSource'];

    if (selectedEvent['EventContent'] != document.getElementById('eventContent').value)
        document.getElementById('eventContent').value = selectedEvent['EventContent'];

    gmControls.eventType.setValue(selectedEvent['EventType']);
    gmControls.eventVisible.setValue(SafeParseBool(selectedEvent['VisibleToPlayer']));
}

function CreateGMEventRow(eventID, value) {
    var isVisible = SafeParseBool(value['VisibleToPlayer']);

    var row = document.createElement("div");
    row.className = "ItemStatRow isClickable GMEventRow";
    row.classList.toggle("isSelected", gm.selectedEvent == eventID);
    row.onclick = function () { InspectEvent(eventID); };

    var textPanel = document.createElement("div");
    textPanel.className = "GMEventRowText";
    row.appendChild(textPanel);

    var eventName = document.createElement("b");
    eventName.textContent = value['EventName'];
    textPanel.appendChild(eventName);

    var eventDetails = document.createElement("small");
    eventDetails.textContent = i18next.t(value['EventType'] == "Quest" ? 'quest_title' : 'rumours_title') + " · " + i18next.t(isVisible ? 'gm_visible_label' : 'gm_hidden_label');
    textPanel.appendChild(eventDetails);

    var visibleToggle = document.createElement("div");
    visibleToggle.onclick = function (event) { event.stopPropagation(); };
    CreateToggle(visibleToggle, {
        value: isVisible,
        yesLabel: i18next.t('short_words.yes'),
        noLabel: i18next.t('short_words.no'),
        onChange: (newVisible) => EventTextChanged("VisibleToPlayer", newVisible, eventID)
    });
    row.appendChild(visibleToggle);

    return row;
}

document.getElementById('eventName').addEventListener('input', EventNameChanged);
document.getElementById('eventGiver').addEventListener('input', EventSourceChanged);
document.getElementById('eventContent').addEventListener('input', EventContentChanged);

function EventNameChanged() {
    EventTextChanged("EventName", LimitStringLength(document.getElementById("eventName").textContent));
}
function EventSourceChanged() {
    EventTextChanged("EventSource", LimitStringLength(document.getElementById("eventGiver").textContent));
}
function EventContentChanged() {
    EventTextChanged("EventContent", LimitStringLength(document.getElementById("eventContent").value, 2000));
}

function EventTextChanged(eventParameter, newValue, eventID = gm.selectedEvent) {
    if (eventID == -1)
        return;

    if (gm.worldEvents[eventID] == null)
        return;

    var eventName = gm.worldEvents[eventID];
    eventName[eventParameter] = newValue;

    UpdateEvent(eventID, eventName);
}

function InspectEvent(eventID) {
    if (gm.selectedEvent == eventID)
        gm.selectedEvent = -1;
    else
        gm.selectedEvent = eventID;
    UpdateGMActiveEventList();
}

function GetEmptyEvent(eventName) {
    var newEvent = [];
    newEvent['EventName'] = eventName;
    newEvent['EventSource'] = "Unknown";
    newEvent['EventContent'] = "Unknown";
    newEvent['EventType'] = "Rumour";
    newEvent['VisibleToPlayer'] = false;
    return newEvent;
}

var GMToolsModal = document.getElementById("GMToolsModal");
//Add new character
document.getElementById("GMToolsButton").addEventListener("click", function (event) {
    TryOpenGMTools();
});

document.getElementById("OpenEnemyMenu").addEventListener("click", function (event) {
    activeGMTab = "Enemies";
    TryOpenGMTools();
});

document.getElementById("EncounterGMToolsButton").addEventListener("click", function () {
    TryOpenGMTools();
});

function TryOpenGMTools() {
    if (!session.validParty) {
        NegativeAlert(i18next.t('popups.no_party_entered_error'));
        return;
    }

    get(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/GMID")).then((snapshot) => {
        if (snapshot.exists()) {

            if (snapshot.val() == session.user.uid)
                OpenGMTools();
            else {
                ConfirmWindowPopup(i18next.t('popups.replace_gamemaster_confirm'), function () {
                    AddToLog(i18next.t('popups.user_replaced_success', { userName: session.user.displayName }));
                    set(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/GMID"), session.user.uid);
                    OpenGMTools();
                });
            }

        } else {
            ConfirmWindowPopup(i18next.t('popups.set_gamemaster_confirm'), function () {
                AddToLog(i18next.t('popups.user_replaced_success', { userName: session.user.displayName }));
                set(ref(fb.db, "Parties/" + session.currentPartyID + "/GameMaster/GMID"), session.user.uid);
                OpenGMTools();
            });
        }
    }).catch((error) => {
        console.error(error);
    });
}

function OpenGMTools() {

    const characterContainer = document.getElementById("SelectCharacterList");
    characterContainer.innerHTML = "";

    gmRewardRows = [];

    const groupedCharacters = {
        Player: [],
        Hireling: []
    };

    for (const [key, value] of Object.entries(character.firebaseCharacterBasic)) {
        let characterID = key;
        let characterType = value['characterType'] ?? "Player";
        let characterState = value['characterState'];

        if ((characterType !== "Player" && characterType !== "Hireling") || characterState === "Dead" || characterState === "Retired") continue;
        if (characterType === "Hireling") {
            if (value['HirelingProffesion'] == null || value['HirelingProffesion'] === dropdownsHirlingProfessions[0]) continue;
        }

        let stateSuffix = "";
        if (characterState === "Away") {
            stateSuffix = " (" + i18next.t('status_away') + ")";
        }
        if (characterState === "Dead") {
            stateSuffix = " (" + i18next.t('status_dead') + ")";
        }
        else if (characterType === "Hireling") {
            stateSuffix = ` (${i18next.t('profession_' + value['HirelingProffesion'].toLowerCase() + "_title")})`;
        }
        let characterName = value['CharacterName'] + stateSuffix;

        const row = document.createElement('div');
        row.className = 'ItemStatRow';
        const nameLabel = document.createElement('span');
        nameLabel.textContent = characterName;
        const shareElement = document.createElement('b');
        shareElement.className = 'SessionRowValue';
        const toggleContainer = document.createElement('div');
        toggleContainer.className = 'ItemStatControl';
        row.append(nameLabel, shareElement, toggleContainer);

        const toggle = CreateToggle(toggleContainer, {
            value: characterState == "Active" || characterState == "Unconscious",
            yesLabel: i18next.t('short_words.yes'),
            noLabel: i18next.t('short_words.no'),
            onChange: UpdateSessionSplit
        });
        gmRewardRows.push({ id: characterID, isHireling: characterType === "Hireling", toggle: toggle, shareElement: shareElement });
        groupedCharacters[characterType].push(row);
    }

    for (const [type, rows] of Object.entries(groupedCharacters)) {
        if (rows.length === 0) continue;

        const column = document.createElement('div');
        column.className = 'SplitRewardColumn';
        const label = document.createElement('div');
        label.className = 'SplitRewardLabel';
        label.textContent = i18next.t('type_' + type.toLowerCase() + '_title', { count: 2 });
        column.append(label, ...rows);
        characterContainer.append(column);
    }

    UpdateSessionSplit();
    OpenGMTab(activeGMTab);
    document.getElementById("GMToolsModal").style.display = "block";
}

//Click events
//TOOLKIT BUTTONS
var activeGMTab = "GiveRewards";
var gmTabButtons = ["GiveRewards", "Enemies", "Downtime", "WorldEvents", "Notes", "Owlbear"];
gmTabButtons.forEach(element => {
    document.getElementById("gmKitButton" + element).addEventListener("click", function (event) {
        OpenGMTab(element);
    });
});

document.getElementById("gmGiveRewardButton").addEventListener("click", function () {
    var rewards = GetSessionRewards();
    var goldRewardAmount = rewards.gold;
    var xpRewardAmount = rewards.xp;
    var recapText = document.getElementById('sessionRecap').value.trim();

    if (recapText == "") {
        NegativeAlert(i18next.t('popups.enter_session_recap_error'));
        return;
    }

    if (goldRewardAmount < 1 && xpRewardAmount < 1) {
        ConfirmWindowPopup(i18next.t('popups.gamemaster_end_session_confirm_no_rewards'), function () {
            AddToLog(i18next.t('popups.gamemaster_end_session_no_rewards_success'));
            AddRecap(recapText);
            remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session'));
            ResetSessionPage();
        });
        return;
    }

    const selectedRows = gmRewardRows.filter(row => row.toggle.getValue());
    if (selectedRows.length < 1) {
        NegativeAlert(i18next.t('popups.no_character_selected'));
        return;
    }

    const split = GetRewardSplit(rewards, selectedRows);
    const formatter = new Intl.ListFormat(i18next.language, {
        style: 'long',
        type: 'conjunction'
    });
    const characterLabels = selectedRows.map(row => {
        const characterName = character.firebaseCharacterBasic[row.id]['CharacterName'];
        return row.isHireling ? `${characterName} (${i18next.t('half_share')})` : characterName;
    });
    ConfirmWindowPopup(i18next.t('popups.gamemaster_end_session_confirm', { goldAmount: goldRewardAmount, xpAmount: xpRewardAmount, characterList: formatter.format(characterLabels) }), function () {

        selectedRows.forEach((row, index) => {
            if (split.gold[index] > 0) {
                set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + row.id + "/Gold"), increment(split.gold[index]));
                SetStatistic("OtherGainedGold", split.gold[index], row.id);
            }
            if (split.xp[index] > 0) {
                set(ref(fb.db, "Parties/" + session.currentPartyID + "/Characters/" + row.id + "/XP"), increment(split.xp[index]));
                SetStatistic("XpGained", split.xp[index], row.id);
            }
        });
        SelectCharacter(-1);

        var sessionProgress = "";

        get(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session')).then((snapshot) => {
            if (snapshot.exists()) {
                var defeatedEnemiesObject = snapshot.val()['DefeatedEnemies'];
                var defeatedEnemyList = [];
                if (defeatedEnemiesObject != null) {
                    for (const [key, value] of Object.entries(defeatedEnemiesObject)) {
                        if (defeatedEnemyList.includes(value['EnemyName']))
                            defeatedEnemyList[value['EnemyName']]++;
                        else
                            defeatedEnemyList[value['EnemyName']] = 1;
                    }
                    sessionProgress += i18next.t('popups.gamemaster_end_session_enemy_result', { defeatedEnemies: FormatDictionaryToReadable(defeatedEnemyList) });
                }

                var collectedTreasureObject = snapshot.val()['Treasure'];
                var treasureList = [];
                if (collectedTreasureObject != null) {
                    for (const [key, value] of Object.entries(collectedTreasureObject)) {
                        if (treasureList.includes(value['ItemName']))
                            treasureList[value['ItemName']]++;
                        else
                            treasureList[value['ItemName']] = 1;
                    }
                    if (sessionProgress != "")
                        sessionProgress += " ";
                    sessionProgress += i18next.t('popups.gamemaster_end_session_treasure_result', { collectedTreasure: FormatDictionaryToReadable(treasureList) })
                }
            }

            var resultText = i18next.t('popups.gamemaster_end_sesion_result', { sessionProgress, sessionProgress, goldRewardAmount: goldRewardAmount, xpRewardAmount: xpRewardAmount })
            AddToLog(resultText);
            AddRecap(recapText);
            remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session'));
            ResetSessionPage();
        });
    });
});

document.getElementById("addCustomSessionTreasure").addEventListener("click", async function () {
    const form = await PanelForm({
        title: i18next.t('popups.add_treasure_title'),
        confirmText: i18next.t('short_words.add'),
        fields: [
            { key: 'name', label: i18next.t('item_name_title'), placeholder: i18next.t('item_name_title'), required: true },
            { key: 'value', label: i18next.t('item_value_title'), type: 'number', min: 0, max: 9999999, bigSteps: [10, 100], wide: true }
        ]
    });
    if (form) {
        var itemToAdd = GetDefaultItemClass(form.name);
        itemToAdd['ItemValue'] = form.value;
        push(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/Treasure'), itemToAdd);
    }
});

document.getElementById("addCustomSessionEnemy").addEventListener("click", async function () {
    const form = await PanelForm({
        title: i18next.t('popups.add_defeated_enemy_title'),
        confirmText: i18next.t('short_words.add'),
        fields: [
            { key: 'name', label: i18next.t('enemy_name_title'), placeholder: i18next.t('enemy_name_title'), required: true },
            { key: 'hd', label: i18next.t('enemy_hd_title'), type: 'number', min: 1, max: 99, value: 1 }
        ]
    });
    if (form) {
        var enemyToAdd = GetCustomMonster(form.name);
        enemyToAdd['HD'] = form.hd;
        push(ref(fb.db, 'Parties/' + session.currentPartyID + '/GameMaster/Session/DefeatedEnemies'), enemyToAdd);
    }
});

///
///Supplies
///
document.getElementById("SuppliesVillageButton").addEventListener("click", function () {
    rollForSupplies("1d6", "village");
});
document.getElementById("SuppliesTownButton").addEventListener("click", function () {
    rollForSupplies("2d6", "town");
});
document.getElementById("SuppliesCityButton").addEventListener("click", function () {
    rollForSupplies("4d6", "city");
});

function rollForSupplies(dice, locationKey) {
    const message = i18next.t(`popups.supplies.${locationKey}.message`);

    RollDice(dice, message, function (rollResult) {
        let total = rollResult.total;

        const logMessage = i18next.t('popups.supplies.result_log', {
            location: i18next.t(`settlement_size.${locationKey}`),
            total
        });

        SetupRollAcceptData(logMessage, function () {
            AddToLog(logMessage);
        });
    });
}

///
///
///

///
///Hirelings
///
document.getElementById("HirelingsVillageButton").addEventListener("click", function () {
    RollForHirelings("village", "1d6", "2d6", 1, 0.5);
});

document.getElementById("HirelingsTownButton").addEventListener("click", function () {
    RollForHirelings("town", "1d6", "2d6");
});

document.getElementById("HirelingsCityButton").addEventListener("click", function () {
    RollForHirelings("city", "2d6", "4d6", 2);
});

function RollForHirelings(settlementKey, normalRoll, doubleRoll, amountOfDice = 1, resultMultiplier = 1) {
    const isDouble = gmControls.doubleHirelingRoll.getValue();
    const diceAmount = isDouble ? doubleRoll : normalRoll;

    const message = i18next.t(`popups.hirelings.${settlementKey}.message`);
    const locationLabel = i18next.t(`settlement_size.${settlementKey}`);

    RollDice(diceAmount, message, function (rollResult) {
        let result = [];

        rollResult.sets[0].rolls.forEach(die => {
            result.push(die.value);
        });

        //Advertising rolls twice and keeps the higher result
        let total = 0;
        for (let start = 0; start < result.length; start += amountOfDice) {
            const rollTotal = Math.ceil(result.slice(start, start + amountOfDice).reduce((a, b) => a + b, 0) * resultMultiplier);
            total = Math.max(total, rollTotal);
        }

        var torch = i18next.t('profession_torch_bearer_title');
        var warior = i18next.t('profession_warrior_title');
        var magic = i18next.t('profession_magic_user_title');

        const hirelingsForHire = {};
        hirelingsForHire[torch] = 0;
        hirelingsForHire[warior] = 0;
        hirelingsForHire[magic] = 0;

        for (let i = 0; i < total; i++) {
            const typeRoll = d20.roll("1d6");
            if (typeRoll <= 3)
                hirelingsForHire[torch]++;
            else if (typeRoll <= 5)
                hirelingsForHire[warior]++;
            else
                hirelingsForHire[magic]++;
        }

        const resultString = i18next.t('popups.hirelings.result_log', {
            location: locationLabel,
            result: FormatDictionaryToReadable(hirelingsForHire)
        });

        SetupRollAcceptData(resultString, function () {
            AddToLog(resultString);
        });
    });
}

//One GM tab is always open
function OpenGMTab(tabToActivate) {
    activeGMTab = tabToActivate;
    gmTabButtons.forEach(element => {
        var isActive = element == tabToActivate;
        var tabButton = document.getElementById('gmKitButton' + element);
        tabButton.classList.toggle("isSelected", isActive);
        tabButton.setAttribute('aria-selected', isActive);
        document.getElementById('gmKit' + element).style.display = isActive ? "block" : "none";
    });
}

var isMobile = null;
function reportWindowSize() {
    var mobileVersion = window.innerWidth < 1200;

    if (mobileVersion != isMobile) {
        isMobile = mobileVersion;
        SetPanelScale();
    }
}

//Owlbear guide
const owlbearLinkButton = document.getElementById("CopyOwlbearLinkButton");
owlbearLinkButton.disabled = owlbearExtensionURL == "";
owlbearLinkButton.addEventListener("click", function () {
    navigator.clipboard.writeText(owlbearExtensionURL);
    LogUpdateToast(i18next.t('popups.copied_owlbear_link'));
});

document.getElementById("CopyOwlbearPartyID").addEventListener("click", function () {
    navigator.clipboard.writeText(session.currentPartyID);
    LogUpdateToast(i18next.t('popups.copied_party_id', { currentPartyID: session.currentPartyID }));
});

document.querySelectorAll('.PrivacyButton').forEach(button => {
    button.addEventListener('click', async function () {
        ShowPrivacyNotification();
    });
});

function ShowPrivacyNotification() {
    const paras = i18next.t("privacy_statement.paragraphs", { returnObjects: true });
    if (paras == null)
        return;
    InformationAlert(paras.join("\n"), null, false);
}

window.onresize = reportWindowSize;

onLocalisationReady(SetupApp);
initLocalisation();

