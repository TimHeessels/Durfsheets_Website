import {
    GetUniqueID, SafeParseInt, LimitStringLength, FormatListToReadable, NegativeAlert
} from '../lib/helpers.js?v=77';
import {
    characterStats, character_possible_names,
    hirelingPossibleBackgrounds, hirelingPossibleQuirks, spellbookQuirksAmount, giantSpellbookQuirk
} from '../core/constants.js?v=77';
import { presets, session, character } from '../core/state.js?v=77';
import d20 from '../lib/d20.js?v=77';
import { CreateToggle, CreateSegmented } from '../lib/value-controls.js?v=77';
import { AppendRichText } from '../lib/rich-text.js?v=77';

//Character type for new characters
export const dropdownsCharTypes = ["Player", "Pet", "Hireling", "Vehicle", "Storage"];
//Hireling proffesions
export const dropdownsHirlingProfessions = ["Torch_bearer", "Warrior", "Magic_user"];
//Player classes
export const dropdownsPlayerArchetypes = ["None", "Fighter", "Thief", "Wizard", "Priest", "Brawler", "Ranger", "Bard", "Alchemist", "Barbarian"];

const REQUIRED_ELEMENT_IDS = [
    'modalCharacterName', 'modalPlayerName',
    'characterGenStatPreviewText', 'characterGenTraitPreviewText', 'characterGenEquipmentPreviewText',
    'DropdownTypeNewCharacterString', 'DropdownNewHirelingTypeString', 'DropdownNewPlayerArchetypeString',
    'NewHirelingProfession', 'NewPlayerArchetype',
    'NewPlayerGenerationOptions', 'GenerateStartingTrait', 'GenerateStartingItems',
];

export function InitCharacterGeneratorUI() {
    var missing = REQUIRED_ELEMENT_IDS.filter(id => document.getElementById(id) == null);
    if (missing.length > 0)
        console.error("Character generator: host page is missing required element id(s): " + missing.join(", ")
            + ". See the host page contract in js/features/character-generator.js.");

    [
        { id: "RandomCharacterName", flag: "name" },
        { id: "RerollCharacterStats", flag: "stats" },
        { id: "RerollCharacterTrait", flag: "trait" },
        { id: "RerollCharacterItems", flag: "items" },
    ].forEach(function (rerollButton) {
        var button = document.getElementById(rerollButton.id);
        if (!button)
            return;
        button.title = i18next.t('new_character.reroll_' + rerollButton.flag);
        button.setAttribute('aria-label', button.title);
        button.addEventListener("click", function () {
            var flags = GetDefaultRerollFlags();
            flags[rerollButton.flag] = true;
            GenerateCharacter(flags);
        });
    });

    ['GenerateStartingTrait', 'GenerateStartingItems'].forEach(function (toggleID) {
        var toggle = document.getElementById(toggleID);
        if (!toggle)
            return;
        if (toggle.tagName == "INPUT")
            toggle.addEventListener("change", function () { GenerateCharacter(); });
        else
            generationToggles[toggleID] = CreateToggle(toggle, {
                value: true,
                yesLabel: i18next.t('short_words.yes'),
                noLabel: i18next.t('short_words.no'),
                onChange: function () { GenerateCharacter(); }
            });
    });

    var typeString = document.getElementById('DropdownTypeNewCharacterString');
    if (typeString)
        typeString.dataset.typeReference = dropdownsCharTypes[0];
    dropdownsCharTypes.forEach(function (characterType) {
        var button = document.getElementById("DropdownTypeNewCharacter" + characterType);
        if (button)
            button.addEventListener("click", function () { SetNewCharacterType(characterType); });
    });

    var hirelingString = document.getElementById('DropdownNewHirelingTypeString');
    if (hirelingString)
        hirelingString.dataset.typeReference = dropdownsHirlingProfessions[0];
    dropdownsHirlingProfessions.forEach(function (professionType) {
        var button = document.getElementById("DropdownNewHirelingType" + professionType);
        if (!button)
            return;
        button.addEventListener("click", function () {
            hirelingString.dataset.typeReference = professionType;
            hirelingString.textContent = i18next.t("profession_" + (professionType.toLowerCase() + "_title"));
            GenerateCharacter();
        });
    });

    var archetypeString = document.getElementById('DropdownNewPlayerArchetypeString');
    if (archetypeString)
        archetypeString.dataset.typeReference = dropdownsPlayerArchetypes[0];
    dropdownsPlayerArchetypes.forEach(function (archetype) {
        var button = document.getElementById("DropdownNewPlayerArchetype" + archetype);
        if (!button)
            return;
        button.addEventListener("click", function () {
            archetypeString.dataset.typeReference = archetype;
            archetypeString.textContent = i18next.t("archetype_" + (archetype.toLowerCase() + "_title"));
            GenerateCharacter();
        });
    });
}

export function SetNewCharacterType(characterType) {
    //Reset specific stuff to default when switching character type
    document.getElementById('DropdownTypeNewCharacterString').dataset.typeReference = characterType;
    document.getElementById('DropdownTypeNewCharacterString').textContent = i18next.t('type_' + characterType.toLowerCase() + '_title_one');
    document.getElementById('DropdownNewPlayerArchetypeString').dataset.typeReference = dropdownsPlayerArchetypes[0];
    document.getElementById('DropdownNewPlayerArchetypeString').textContent = i18next.t("archetype_" + dropdownsPlayerArchetypes[0].toLowerCase() + "_title");
    document.getElementById('DropdownNewHirelingTypeString').dataset.typeReference = dropdownsHirlingProfessions[0];
    document.getElementById('DropdownNewHirelingTypeString').textContent = i18next.t("profession_" + (dropdownsHirlingProfessions[0].toLowerCase() + "_title"));
    document.getElementById('NewHirelingProfession').style.display = characterType == "Hireling" ? "block" : "none";
    document.getElementById('NewPlayerArchetype').style.display = characterType == "Player" ? "block" : "none";
    document.getElementById('NewPlayerGenerationOptions').style.display = characterType == "Player" ? "block" : "none";
    GenerateCharacter({ stats: true, trait: true, items: true, name: true });
}

var generatedCharacterInfo = {};
var generatedCharacterBasicInfo = {};
var generatedEquipment = {};
var generatedGold = {};
var generatedGoldNote = {};
var generatedGearChoice = 0;
var generatedArchetypeGear = {};
var generatedBelongingTraits = {};
var committedBelongingTraitIDs = [];

//Rolls kept between re-generations
var rolledStats = null;
var rolledStatsRange = null;
var rolledName = null;
var rolledNameType = null;
var rolledTraitID = null;
var rolledTraitSpell = null;
var rolledHighestStat = null;
var rolledArchetypeGearKey = null;
var rolledGearChoiceArchetype = null;
var rolledHirelingGear = null;
var rolledBackground = null;
var rolledQuirk = null;

function GetDefaultRerollFlags() {
    return { stats: false, trait: false, items: false, name: false };
}

//Card reroll buttons only show where there is something to reroll
function UpdateRerollButtons(characterType, hirelingProfession) {
    var isPlayer = characterType == "Player";
    var visibility = {
        RandomCharacterName: isPlayer || characterType == "Pet",
        RerollCharacterStats: isPlayer || characterType == "Pet" || characterType == "Hireling",
        RerollCharacterTrait: (isPlayer && GenerateTraitEnabled()) || characterType == "Hireling",
        RerollCharacterItems: (isPlayer && GenerateItemsEnabled())
            || (characterType == "Hireling" && hirelingProfession != dropdownsHirlingProfessions[0]),
    };
    for (const [buttonID, isVisible] of Object.entries(visibility)) {
        var button = document.getElementById(buttonID);
        if (button)
            button.hidden = !isVisible;
    }

    var statsButton = document.getElementById('RerollCharacterStats');
    if (statsButton) {
        statsButton.title = i18next.t(!isPlayer ? 'new_character.reroll_skill'
            : GenerateTraitEnabled() ? 'new_character.reroll_stats' : 'new_character.reroll_stats_only');
        statsButton.setAttribute('aria-label', statsButton.title);
    }
}

//Generation toggles, Player only
var generationToggles = {};

function GenerationToggleEnabled(toggleID) {
    if (generationToggles[toggleID])
        return generationToggles[toggleID].getValue();
    var toggle = document.getElementById(toggleID);
    return toggle == null || toggle.checked;
}

function GenerateTraitEnabled() { return GenerationToggleEnabled('GenerateStartingTrait'); }
function GenerateItemsEnabled() { return GenerationToggleEnabled('GenerateStartingItems'); }

//Selected option buttons
const optionGroups = [
    { stringID: 'DropdownTypeNewCharacterString', buttonPrefix: 'DropdownTypeNewCharacter', options: dropdownsCharTypes },
    { stringID: 'DropdownNewHirelingTypeString', buttonPrefix: 'DropdownNewHirelingType', options: dropdownsHirlingProfessions },
    { stringID: 'DropdownNewPlayerArchetypeString', buttonPrefix: 'DropdownNewPlayerArchetype', options: dropdownsPlayerArchetypes },
];

function MarkSelectedOptions() {
    optionGroups.forEach(group => {
        var selected = document.getElementById(group.stringID)?.dataset.typeReference;
        group.options.forEach(option =>
            document.getElementById(group.buttonPrefix + option)?.setAttribute('aria-pressed', option == selected));
    });
}

//Roll a belongings set into its bucket, keeping what is already there
function EnsureBelongingsFor(bucketName, tableName, rerollItems) {
    if (!rerollItems && generatedEquipment[bucketName] != null)
        return;

    generatedEquipment[bucketName] = {};
    delete generatedBelongingTraits[bucketName];
    delete generatedGold[bucketName];
    delete generatedGoldNote[bucketName];

    var belongings = presets.databaseCharacterGenerator[tableName];
    if (belongings == null) {
        console.log("There are no items for " + tableName + ".");
        return;
    }
    AddBelongingsSetTo(bucketName, belongings[Math.floor(Math.random() * belongings.length)]);
}

export function GetGeneratedCharacterInfo() { return generatedCharacterInfo; }
export function GetGeneratedCharacterBasicInfo() { return generatedCharacterBasicInfo; }

var onCharacterGenerated = null;
export function SetOnCharacterGenerated(callback) { onCharacterGenerated = callback; }

function NotifyCharacterGenerated() {
    if (onCharacterGenerated)
        onCharacterGenerated(generatedCharacterInfo, generatedCharacterBasicInfo);
}

export function GenerateCharacter(reroll = null) {
    reroll = reroll || GetDefaultRerollFlags();
    let characterType = document.getElementById('DropdownTypeNewCharacterString').dataset.typeReference;
    if (characterType == null || characterType == "" || characterType == "player")
        characterType = "Player";
    MarkSelectedOptions();

    //Keep the name so switching archetype does not discard a typed one
    var typedName = document.getElementById('modalCharacterName').textContent;
    if (!reroll.name && rolledNameType == characterType && typedName != null && typedName != "")
        rolledName = typedName;

    if (reroll.name || rolledName == null || rolledNameType != characterType) {
        var randomInt = Math.floor(Math.random() * character_possible_names);
        if (characterType == "Player")
            rolledName = i18next.t('character_generation.character_names.character_name_' + randomInt + '_title');
        else if (characterType == "Pet")
            rolledName = i18next.t('character_generation.pet_names.pet_name_' + randomInt + '_title');
        else
            rolledName = null;
        rolledNameType = characterType;
    }
    if (rolledName != null)
        document.getElementById('modalCharacterName').textContent = rolledName;

    let hirelingProfession = document.getElementById('DropdownNewHirelingTypeString').dataset.typeReference;
    if (hirelingProfession == null || hirelingProfession == "")
        hirelingProfession = dropdownsHirlingProfessions[0];

    let playerArchetype = document.getElementById('DropdownNewPlayerArchetypeString').dataset.typeReference;
    if (playerArchetype == null || playerArchetype == "")
        playerArchetype = dropdownsPlayerArchetypes[0];

    let userName = LimitStringLength(document.getElementById('modalPlayerName').textContent);
    if (userName == null || userName == "" || userName == "party")
        userName = "Party";

    let playerName = LimitStringLength(document.getElementById('modalCharacterName').textContent);
    if (playerName == null || playerName == "") {
        NegativeAlert(i18next.t('popups.name_cannot_be_empty_title'));
        return;
    }

    if (reroll.items) {
        generatedEquipment = {};
        generatedBelongingTraits = {};
        generatedGold = {};
        generatedGoldNote = {};
        generatedArchetypeGear = {};
        rolledArchetypeGearKey = null;
        rolledHighestStat = null;
        rolledHirelingGear = null;
        generatedGearChoice = 0;
    }
    if (reroll.trait) {
        rolledTraitID = null;
        rolledTraitSpell = null;
        rolledBackground = null;
        rolledQuirk = null;
    }
    if (playerArchetype != rolledGearChoiceArchetype) {
        generatedGearChoice = 0;
        rolledGearChoiceArchetype = playerArchetype;
    }
    generatedCharacterBasicInfo = {};
    generatedCharacterBasicInfo['CharacterName'] = playerName;
    generatedCharacterBasicInfo['CurrentArmor'] = 0;
    generatedCharacterBasicInfo['MaxArmor'] = 0;
    generatedCharacterBasicInfo['HD'] = 1;
    generatedCharacterBasicInfo['Wounds'] = 0;
    generatedCharacterBasicInfo['characterType'] = characterType;
    generatedCharacterBasicInfo['HirelingProffesion'] = hirelingProfession;
    generatedCharacterBasicInfo['characterState'] = "Active";
    generatedCharacterBasicInfo['DepletableLightDiceActive'] = 0;
    generatedCharacterBasicInfo['PermanentLightDiceActive'] = 0;

    generatedCharacterInfo = {};
    generatedCharacterInfo['User'] = session.user?.displayName ?? "Party";
    document.getElementById('modalPlayerName').textContent = generatedCharacterInfo['User'];
    generatedCharacterInfo['Gold'] = 0;

    generatedCharacterInfo['Stats'] = {};
    var wantedRange = (characterType != "Player") ? "skill" : "player";
    if (reroll.stats || rolledStats == null || rolledStatsRange != wantedRange) {
        if (wantedRange == "skill") {
            var randomSkill = 1 + Math.floor(Math.random() * 6);
            rolledStats = { STR: randomSkill, DEX: randomSkill, WIL: randomSkill };
        }
        else
            rolledStats = {
                STR: 1 + Math.floor(Math.random() * 3),
                DEX: 1 + Math.floor(Math.random() * 3),
                WIL: 1 + Math.floor(Math.random() * 3)
            };
        rolledStatsRange = wantedRange;
        rolledTraitID = null;
        rolledTraitSpell = null;
        rolledHighestStat = null;
    }
    characterStats.forEach(stat => generatedCharacterInfo['Stats'][stat] = rolledStats[stat]);
    generatedCharacterInfo['XP'] = 0;
    generatedCharacterInfo['Items'] = {};
    generatedCharacterInfo['Traits'] = {};

    var traitPreview = [];
    var highlightedStats = [];
    ClearChoiceHosts();

    if (characterType == "Player") {
        var traitsEnabled = GenerateTraitEnabled();
        var itemsEnabled = GenerateItemsEnabled();

        generatedCharacterInfo['Archetype'] = playerArchetype;

        if (traitsEnabled) {
            //Generate random trait based on Stats
            var statSum = (rolledStats['STR'] + rolledStats['DEX'] + rolledStats['WIL']);
            var wantedTraitType = statSum <= 4 ? 'boon' : (statSum >= 8 ? 'bane' : 'normal');
            if (rolledTraitID == null) {
                var traitPool = Object.keys(presets.databaseCharacterGenerator['TraitList']).filter(function (key) {
                    return /^\d+$/.test(key) && presets.databaseCharacterGenerator['TraitList'][key]['type'] == wantedTraitType;
                });
                rolledTraitID = traitPool[Math.floor(Math.random() * traitPool.length)];
            }
            var randomTrait = BuildGeneratorTrait(rolledTraitID);
            AddRolledTraitSpell(randomTrait, rolledTraitID);
            generatedCharacterInfo['Traits'][GetUniqueID()] = randomTrait;
            traitPreview.push(TraitPreviewEntry(randomTrait, i18next.t('new_character.source_random')));

            if (playerArchetype != "None") {
                var archetypeData = presets.databaseCharacterGenerator['archetypes']['archetype_' + playerArchetype.toLocaleLowerCase()];
                var archetypeTraitList = [];
                if (archetypeData['traits'])
                    archetypeTraitList = archetypeData['traits'];

                archetypeTraitList.forEach(element => {
                    var archetypeTrait = BuildGeneratorTrait(element);
                    generatedCharacterInfo['Traits'][GetUniqueID()] = archetypeTrait;
                    traitPreview.push(TraitPreviewEntry(archetypeTrait, ArchetypeLabel(playerArchetype)));
                });
            }

            if (GetTraitTriggerKey('no_lightdice_check_trigger', generatedCharacterInfo['Traits']) != null)
                generatedCharacterBasicInfo['exemptFromLightDice'] = true;
        }

        const values = characterStats.map(stat => rolledStats[stat]);

        if (itemsEnabled) {
            EnsureBelongingsFor('General', 'GeneralBelongings', reroll.items);
            characterStats.forEach(element => EnsureBelongingsFor(element, element + 'Belongings', reroll.items));
            dropdownsPlayerArchetypes.forEach(element => {
                if (element != "None") //Skip none as it should not have class items
                    EnsureBelongingsFor(element, element + 'Belongings', reroll.items);
            });

            //Keep the tie-break so switching archetype does not move the stat table
            const tiedStats = GetHighestStats(values);
            if (rolledHighestStat == null || !tiedStats.includes(rolledHighestStat))
                rolledHighestStat = tiedStats[Math.floor(Math.random() * tiedStats.length)];
            if (playerArchetype == "None")
                highlightedStats = tiedStats;

            //Display the correct item list for highest stat, or class if selected other than None
            DisplaySelectedItemGenType(generatedCharacterInfo['Archetype'] == "None" ? rolledHighestStat : generatedCharacterInfo['Archetype'], values);
        }
        else {
            generatedCharacterInfo['Gold'] = 0;
            RenderEquipmentPreview([]);
        }
    }
    else {
        var hirelingEquipment = [];
        if (characterType == "Hireling") {
            if (rolledHirelingGear == null)
                rolledHirelingGear = {};

            if (generatedCharacterBasicInfo['HirelingProffesion'] == "Warrior") {
                if (rolledHirelingGear['warrior'] == null)
                    rolledHirelingGear['warrior'] = [GetRandomShopItemKey('weapon'), GetRandomShopItemKey('armor')];
                rolledHirelingGear['warrior'].forEach(itemKey => {
                    if (itemKey == null)
                        return;
                    var warriorItem = GetPresetItemByKey(itemKey);
                    generatedCharacterInfo['Items'][GetUniqueID()] = warriorItem;
                    hirelingEquipment.push(ItemPreviewEntry(warriorItem, null));
                });
            }

            if (generatedCharacterBasicInfo['HirelingProffesion'] == "Magic_user") {
                if (rolledHirelingGear['spellbook'] == null)
                    rolledHirelingGear['spellbook'] = GenerateRandomSpellbook();
                generatedCharacterInfo['Items'][GetUniqueID()] = rolledHirelingGear['spellbook'];
                hirelingEquipment.push(ItemPreviewEntry(rolledHirelingGear['spellbook'], null));
            }

            //Add background as trait
            if (rolledBackground == null)
                rolledBackground = Math.floor(Math.random() * hirelingPossibleBackgrounds);
            if (rolledQuirk == null)
                rolledQuirk = Math.floor(Math.random() * hirelingPossibleQuirks);

            let newTrait = {};
            newTrait["TraitName"] = "Background";
            newTrait["TraitEffect"] = i18next.t('character_generation.hireling_backgrounds.background_' + rolledBackground + '_title');
            generatedCharacterInfo['Traits'][GetUniqueID()] = newTrait;
            traitPreview.push(TraitPreviewEntry(newTrait, null));

            newTrait = {};
            newTrait["TraitName"] = "Quirk";
            newTrait["TraitEffect"] = i18next.t('character_generation.hireling_quirks.quirks_' + rolledQuirk + '_title');
            generatedCharacterInfo['Traits'][GetUniqueID()] = newTrait;
            traitPreview.push(TraitPreviewEntry(newTrait, null));
        }
        RenderEquipmentPreview(hirelingEquipment);
    }

    RenderStatPreview(characterType, highlightedStats);
    RenderTraitPreview(traitPreview);
    UpdateRerollButtons(characterType, hirelingProfession);
    NotifyCharacterGenerated();
}

//Preview rendering
function MakeElement(tagName, className = '', text = null) {
    var element = document.createElement(tagName);
    if (className)
        element.className = className;
    if (text != null)
        element.textContent = text;
    return element;
}

function GetPreviewHost(hostID) {
    var host = document.getElementById(hostID);
    if (host)
        host.replaceChildren();
    return host;
}

//Choice controls go to their own host, or after the equipment when the page has none
function GetChoiceHost(hostID) {
    return document.getElementById(hostID) ?? document.getElementById('characterGenEquipmentPreviewText');
}

function ClearChoiceHosts() {
    GetPreviewHost('characterGenStatChoice');
    GetPreviewHost('characterGenGearChoice');
}

function AppendPreviewNone(host) {
    host.append(MakeElement('div', 'ItemStatText isMuted', i18next.t('short_words.none')));
}

function BuildPreviewRow(name, { detail = null, tag = null, value = null, className = '' } = {}) {
    var row = MakeElement('div', 'ItemStatRow NewCharacterRow' + (className ? ' ' + className : ''));
    var label = MakeElement('span', 'NewCharacterRowName', name);
    if (detail)
        label.append(MakeElement('small', '', detail));
    row.append(label);
    if (tag)
        row.append(MakeElement('span', 'NewCharacterRowTag', tag));
    if (value != null)
        row.append(MakeElement('b', 'NewCharacterRowValue', value));
    return row;
}

function StatLabel(stat) {
    return i18next.t(stat.toLocaleLowerCase() + "_title");
}

function ArchetypeLabel(archetype) {
    return i18next.t('new_character.archetype_names.' + archetype.toLocaleLowerCase());
}

function TraitPreviewEntry(trait, source) {
    return { name: trait['TraitName'], effect: trait['TraitEffect'], source: source };
}

function ItemPreviewEntry(item, source) {
    var details = [];
    if (item['ExtraInfo'])
        details.push(item['ExtraInfo']);
    if (item['Spells'] && Object.keys(item['Spells']).length > 0)
        details.push(i18next.t('new_character.spells_detail', {
            spellList: FormatListToReadable(Object.values(item['Spells']).map(spell => spell['SpellName']))
        }));
    return { name: item['ItemName'], detail: details.join(' · '), source: source };
}

function RenderStatPreview(characterType, highlightedStats) {
    var host = GetPreviewHost('characterGenStatPreviewText');
    if (!host)
        return;

    if (characterType == "Player")
        characterStats.forEach(stat => {
            var isHighlighted = highlightedStats.includes(stat);
            host.append(BuildPreviewRow(StatLabel(stat), {
                tag: isHighlighted ? i18next.t('new_character.highest_tag') : null,
                value: rolledStats[stat],
                className: isHighlighted ? 'isHighlighted' : ''
            }));
        });
    else if (characterType == "Hireling" || characterType == "Pet")
        host.append(BuildPreviewRow(i18next.t('skill_title'), { value: rolledStats['STR'] }));
    else
        AppendPreviewNone(host);
}

function RenderTraitPreview(entries) {
    var host = GetPreviewHost('characterGenTraitPreviewText');
    if (!host)
        return;
    if (entries.length == 0) {
        AppendPreviewNone(host);
        return;
    }
    entries.forEach(entry => {
        host.append(BuildPreviewRow(entry.name, { tag: entry.source }));
        host.append(MakeElement('div', 'ItemStatText', entry.effect));
    });
}

function RenderEquipmentPreview(entries, notes = []) {
    var host = GetPreviewHost('characterGenEquipmentPreviewText');
    if (!host)
        return;
    if (entries.length == 0 && notes.length == 0) {
        AppendPreviewNone(host);
        return;
    }

    //Identical items share a row
    var grouped = [];
    entries.forEach(entry => {
        var match = grouped.find(other => other.name == entry.name && other.detail == entry.detail && other.source == entry.source);
        if (match)
            match.count++;
        else
            grouped.push(Object.assign({ count: 1 }, entry));
    });
    grouped.forEach(entry => host.append(BuildPreviewRow(
        entry.count > 1 ? i18next.t('new_character.item_count', { itemName: entry.name, count: entry.count }) : entry.name,
        { detail: entry.detail, tag: entry.source })));

    notes.forEach(note => {
        var noteText = MakeElement('div', 'ItemStatText NewCharacterNote');
        AppendRichText(noteText, note);
        host.append(noteText);
    });
}

function RenderStatChoice(tableName, statValues) {
    var host = GetChoiceHost('characterGenStatChoice');
    if (!host)
        return;
    var tiedStats = GetHighestStats(statValues);

    var row = MakeElement('div', 'ItemStatRow');
    row.append(MakeElement('span', '', i18next.t('new_character.gear_from')));
    var control = MakeElement('div');
    row.append(control);
    CreateSegmented(control, {
        options: characterStats.map(stat => ({ value: stat, label: StatLabel(stat), disabled: !tiedStats.includes(stat) })),
        value: tableName,
        onChange: function (stat) {
            rolledHighestStat = stat;
            DisplaySelectedItemGenType(stat, statValues);
            NotifyCharacterGenerated();
        }
    });
    host.append(row);

    host.append(MakeElement('div', 'ItemStatText NewCharacterNote', tiedStats.length > 1
        ? i18next.t('explain_tied_starting_stat', { statList: FormatListToReadable(tiedStats.map(StatLabel)) })
        : i18next.t('explain_highest_starting_stat', { statName: StatLabel(tiedStats[0]) })));
}

function RenderGearChoice(gear, tableName, statValues) {
    if (!gear || !gear.choice)
        return;
    var host = GetChoiceHost('characterGenGearChoice');
    if (!host)
        return;

    host.append(MakeElement('div', 'ItemStatText NewCharacterNote', i18next.t('archetype_gear_choice.' + gear.choice.label)));
    var list = MakeElement('div', 'ChoiceList');
    gear.choice.options.forEach((option, index) => {
        var button = MakeElement('button', '', option.label
            ? i18next.t('archetype_gear_choice.' + option.label)
            : i18next.t('preset_items.' + option.key + '_name'));
        button.type = 'button';
        button.setAttribute('aria-pressed', index == generatedGearChoice);
        button.addEventListener('click', function () {
            generatedGearChoice = index;
            DisplaySelectedItemGenType(tableName, statValues);
            NotifyCharacterGenerated();
        });
        list.append(button);
    });
    host.append(list);
}

//Build a trait from its TraitList entry
function BuildGeneratorTrait(traitKey) {
    var traitData = presets.databaseCharacterGenerator['TraitList'][traitKey];
    var newTrait = {};
    newTrait['TraitEffect'] = i18next.t('character_generation.character_traits.trait_' + traitKey + '_description');
    newTrait['TraitName'] = i18next.t('character_generation.character_traits.trait_' + traitKey + '_title');
    if (traitData['TraitModifiers'])
        newTrait['TraitModifiers'] = traitData['TraitModifiers'];
    if (traitData['TraitTriggers'])
        newTrait['TraitTriggers'] = traitData['TraitTriggers'];
    return newTrait;
}

//Spell granted by a trait
function AddRolledTraitSpell(trait, traitKey) {
    var spellLevel = presets.databaseCharacterGenerator['TraitList'][traitKey]['randomSpell'];
    if (spellLevel == null)
        return;
    rolledTraitSpell ??= GetSpellForBelongings(spellLevel);
    if (!rolledTraitSpell)
        return;
    trait['TraitEffect'] += " " + i18next.t('new_character.trait_spell', {
        spellName: rolledTraitSpell['SpellName'],
        spellEffect: rolledTraitSpell['SpellEffect'].replaceAll('$', 'SP'),
        interpolation: { escapeValue: false }
    });
}

//Stats tied for highest, as names
function GetHighestStats(statValues) {
    var max = Math.max(...statValues);
    return characterStats.filter((stat, index) => statValues[index] === max);
}

function DisplaySelectedItemGenType(tableName, statValues) {
    var archetype = generatedCharacterInfo['Archetype'];
    var archetypeLabel = archetype && archetype != "None" ? ArchetypeLabel(archetype) : null;
    var belongingSource = i18next.t('new_character.source_belonging');
    var tableSource = characterStats.includes(tableName)
        ? i18next.t('new_character.source_stat_kit', { statName: StatLabel(tableName) })
        : archetypeLabel;

    var entries = [];
    Object.values(generatedEquipment['General'] ?? {}).forEach(item => entries.push(ItemPreviewEntry(item, belongingSource)));
    Object.values(generatedBelongingTraits['General'] ?? {}).forEach(trait =>
        entries.push({ name: trait['TraitName'], detail: trait['TraitEffect'], source: belongingSource }));
    Object.values(generatedEquipment[tableName] ?? {}).forEach(item => entries.push(ItemPreviewEntry(item, tableSource)));
    Object.values(generatedBelongingTraits[tableName] ?? {}).forEach(trait =>
        entries.push({ name: trait['TraitName'], detail: trait['TraitEffect'], source: tableSource }));

    var archetypeGearKey = generatedCharacterInfo['Archetype'] + "/" + generatedGearChoice;
    if (rolledArchetypeGearKey != archetypeGearKey) {
        generatedArchetypeGear = {};
        if (generatedCharacterInfo['Archetype'] && generatedCharacterInfo['Archetype'] != "None")
            AddArchetypeStartingGearTo(generatedArchetypeGear, generatedCharacterInfo['Archetype']);
        rolledArchetypeGearKey = archetypeGearKey;
    }

    Object.values(generatedArchetypeGear).forEach(item => entries.push(ItemPreviewEntry(item, archetypeLabel)));

    var startingGold = SafeParseInt(generatedGold['General']) + SafeParseInt(generatedGold[tableName]);
    if (startingGold > 0)
        entries.push({
            name: i18next.t('new_character.gold_row', { goldAmount: startingGold }),
            detail: generatedGoldNote[tableName] || generatedGoldNote['General'] || "",
            source: i18next.t('stored_gold_title')
        });

    var gear = archetypeLabel ? GetArchetypeStartingGear(tableName) : null;
    RenderEquipmentPreview(entries, gear && gear.note ? [i18next.t('archetype_gear_note.' + gear.note)] : []);

    ClearChoiceHosts();
    if (archetype == dropdownsPlayerArchetypes[0])
        RenderStatChoice(tableName, statValues);
    else
        RenderGearChoice(gear, tableName, statValues);

    CommitSelectedItems(tableName);
}

//Write the selected equipment bucket into the character
function CommitSelectedItems(tableName) {
    generatedCharacterInfo['Items'] = Object.assign(
        {},
        generatedEquipment['General'],
        generatedEquipment[tableName]
    );

    for (const [key, value] of Object.entries(generatedArchetypeGear)) {
        var gearItem = Object.assign({}, value);
        delete gearItem['FromArchetypeChoice'];
        generatedCharacterInfo['Items'][key] = gearItem;
    }

    generatedCharacterInfo['Gold'] = SafeParseInt(generatedGold['General']) + SafeParseInt(generatedGold[tableName]);

    //Traits granted by belongings
    committedBelongingTraitIDs.forEach(traitID => delete generatedCharacterInfo['Traits'][traitID]);
    committedBelongingTraitIDs = [];
    [generatedBelongingTraits['General'], generatedBelongingTraits[tableName]].forEach(bucket => {
        for (const [traitID, trait] of Object.entries(bucket ?? {})) {
            generatedCharacterInfo['Traits'][traitID] = trait;
            committedBelongingTraitIDs.push(traitID);
        }
    });
    if (GetTraitTriggerKey('no_lightdice_check_trigger', generatedCharacterInfo['Traits']) != null)
        generatedCharacterBasicInfo['exemptFromLightDice'] = true;
}

function GenerateItemCharacterCreation(itemKey, overrideInfo, randomSpells) {
    var returnItem = GetPresetItemByKey(itemKey);

    if (randomSpells) {
        returnItem['Spells'] = {};
        for (let i = 0; i < randomSpells.length; i++) {
            var spell = GetSpellForBelongings(randomSpells[i]);
            if (spell)
                returnItem['Spells'][GetUniqueID()] = spell;
        }
    }

    if (overrideInfo)
        returnItem['ExtraInfo'] = i18next.t('preset_items.' + overrideInfo);

    return returnItem;
}

function GetArchetypeStartingGear(archetype) {
    var gearTable = presets.databaseCharacterGenerator['ArchetypeStartingGear'];
    return (gearTable && gearTable[archetype]) ? gearTable[archetype] : null;
}

function AddArchetypeStartingGearTo(items, archetype) {
    var gear = GetArchetypeStartingGear(archetype);
    if (!gear) return;

    var entries = (gear.fixed ?? []).map(entry => ({ entry: entry, isChoice: false }));
    if (gear.choice)
        entries.push({ entry: gear.choice.options[generatedGearChoice] ?? gear.choice.options[0], isChoice: true });

    entries.forEach(({ entry, isChoice }) => {
        var isPlainKey = (typeof entry === 'string');
        var newItem = GenerateItemCharacterCreation(isPlainKey ? entry : entry.key, null, isPlainKey ? null : entry.randomSpells);
        if (!isPlainKey && entry.randomSpellbook)
            newItem['Spells'] = GenerateRandomSpellbook()['Spells'];
        if (isChoice)
            newItem['FromArchetypeChoice'] = true;
        items[GetUniqueID()] = newItem;
    });
}

function AddBelongingsSetTo(bucketName, belongingsSet) {
    var equipmentBucket = generatedEquipment[bucketName];
    for (const [itemName, value] of Object.entries(belongingsSet)) {
        if (value.grantsTrait) {
            generatedBelongingTraits[bucketName] ??= {};
            generatedBelongingTraits[bucketName][GetUniqueID()] = BuildGeneratorTrait(value.grantsTrait);
            continue;
        }
        if (itemName == "gold") {
            generatedGold[bucketName] = SafeParseInt(value.goldValue);
            generatedGoldNote[bucketName] = value.overrideInfo ? i18next.t('preset_items.' + value.overrideInfo) : "";
            continue;
        }

        var amount = SafeParseInt(value.amount, 1, 99);
        for (let i = 0; i < amount; i++) {
            var genId = GetUniqueID();
            equipmentBucket[genId] = GenerateItemCharacterCreation(itemName, value.overrideInfo, value.randomSpells);
            if (value.petStats)
                equipmentBucket[genId]['PetStats'] = value.petStats;
        }
    }
}

export function GenerateRandomSpellbook() {
    var spellBook = GetDefaultItemClass(i18next.t('preset_items.spellbook_name'), i18next.t('preset_items.spellbook_info'));
    spellBook['SpellMode'] = "spellbook";
    var spellAmount = d20.roll("d3");
    spellBook['Spells'] = {};
    for (let index = 0; index < spellAmount; index++) {
        const thresholds = [2, 7, 12, 16, 19];
        const randomSpell = d20.roll("d20");
        let tier = 0;
        while (tier < thresholds.length && randomSpell > thresholds[tier]) {
            tier++;
        }
        spellBook['Spells'][GetUniqueID()] = GetRandomSpell(tier);
    }
    return spellBook;
}

export function AddSpellbookQuirk(spellBook) {
    var quirkIndex = Math.floor(Math.random() * spellbookQuirksAmount);
    var quirkText = i18next.t('spellbook_quirks.quirk_' + quirkIndex);
    spellBook['ExtraInfo'] = (spellBook['ExtraInfo'] ? spellBook['ExtraInfo'] + " " : "") +
        i18next.t('spellbook_quirk_line', { quirk: quirkText, interpolation: { escapeValue: false } });
    if (quirkIndex == giantSpellbookQuirk)
        spellBook['BoxSize'] = 2;
}

export function GetTraitTriggerKey(trigger, traitList = character.selecterCharTraitList) {
    for (const [key, value] of Object.entries(traitList)) {
        if (!value['TraitTriggers'])
            continue;
        var asd = value['TraitTriggers'][trigger];
        if (asd) {
            return key;
        }
    }
    return null;
}

export function GetRandomSpell(spellLevel) {

    var spellOptions = [];
    var searchSpellList = Object.keys(presets.databasePresetSpells);
    for (let i = 0; i < searchSpellList.length; i++) {
        if (SafeParseInt(presets.databasePresetSpells[i]['SpellLevel']) == spellLevel)
            spellOptions.push(presets.databasePresetSpells[i])
    }
    return spellOptions[Math.floor(Math.random() * spellOptions.length)];
}

function GetSpellForBelongings(spellReference) {
    if (typeof spellReference === 'string' && isNaN(spellReference)) {
        if (/^\d*d\d+$/i.test(spellReference.trim()))
            return GetRandomSpell(d20.roll(spellReference));

        var wanted = spellReference.trim().toLowerCase();
        for (const spell of Object.values(presets.databasePresetSpells)) {
            if (spell['SpellName'].trim().toLowerCase() == wanted)
                return spell;
        }
        console.warn("No spell named '" + spellReference + "'; rolling a random level 1 spell instead.");
        return GetRandomSpell(1);
    }

    return GetRandomSpell(SafeParseInt(spellReference));
}

export function GetDefaultItemClass(itemName = "New item", ExtraInfo = "", SpecialItemTag = "") {
    var itemClass = {};
    itemClass['ItemName'] = itemName;
    itemClass['ExtraInfo'] = ExtraInfo;
    itemClass['BoxSize'] = 1;
    itemClass['ItemSize'] = 1;
    itemClass['IsBroken'] = false;
    itemClass['ItemValue'] = 1;
    itemClass['WeaponValue'] = 0;
    itemClass['ArmorValue'] = 0;
    itemClass['DepletableLightDice'] = 0;
    itemClass['PermanentLightDice'] = 0;
    if (SpecialItemTag != "")
        itemClass['SpecialItemTag'] = SpecialItemTag;
    return itemClass;
}

function GetRandomShopItemKey(category = null) {
    var options = Object.keys(presets.databasePresetItems).filter(key => {
        var item = presets.databasePresetItems[key];
        if (item == null || item['table'] != "shop")
            return false;
        if (item['notAWeapon'])
            return false;
        return category == null || item['category'] == category;
    });

    if (options.length < 1) {
        console.warn("No shop items found" + (category == null ? "" : " for category " + category));
        return null;
    }
    return options[Math.floor(Math.random() * options.length)];
}

export function GetPresetItemByKey(itemReference) {
    var infoKey = 'preset_items.' + itemReference + "_info";
    var returnItem = GetDefaultItemClass(i18next.t('preset_items.' + itemReference + "_name"), i18next.exists(infoKey) ? i18next.t(infoKey) : "");
    var presetItem = presets.databasePresetItems[itemReference];

    if (presetItem != null) {
        if (presetItem.BoxSize != null) returnItem['BoxSize'] = presetItem.BoxSize;
        if (presetItem.ItemSize != null) returnItem['ItemSize'] = presetItem.ItemSize;
        if (presetItem.IsBroken != null) returnItem['IsBroken'] = presetItem.IsBroken;
        if (presetItem.ItemValue != null) returnItem['ItemValue'] = presetItem.ItemValue;
        if (presetItem.WeaponValue != null) returnItem['WeaponValue'] = presetItem.WeaponValue;
        if (presetItem.ArmorValue != null) returnItem['ArmorValue'] = presetItem.ArmorValue;
        if (presetItem.DepletableLightDice != null) returnItem['DepletableLightDice'] = presetItem.DepletableLightDice;
        if (presetItem.PermanentLightDice != null) returnItem['PermanentLightDice'] = presetItem.PermanentLightDice;
        if (presetItem.DamageReduction != null) returnItem['DamageReduction'] = presetItem.DamageReduction;
        if (presetItem.ArcaneStrikes != null) returnItem['ArcaneStrikes'] = presetItem.ArcaneStrikes;
        if (presetItem.ArcaneBlocks != null) returnItem['ArcaneBlocks'] = presetItem.ArcaneBlocks;
        if (presetItem.IsMagical != null) returnItem['IsMagical'] = presetItem.IsMagical;
        if (presetItem.SpecialItemTag != null) returnItem['SpecialItemTag'] = presetItem.SpecialItemTag;
        if (presetItem.SpellMode != null) returnItem['SpellMode'] = presetItem.SpellMode;
        return returnItem;
    }

    console.warn(itemReference + " had no reference in preset items and is now using default item values");
    return returnItem;
}
