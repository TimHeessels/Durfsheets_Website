import {
    GetUniqueID, SafeParseInt, LimitStringLength, FormatListToReadable, NegativeAlert
} from '../lib/helpers.js?v=54';
import {
    characterStats, character_possible_names,
    hirelingPossibleBackgrounds, hirelingPossibleQuirks
} from '../core/constants.js?v=54';
import { presets, session, character } from '../core/state.js?v=54';
import d20 from '../lib/d20.js?v=54';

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

    var reroll = document.getElementById("RerollCharacterGeneration");
    if (reroll)
        reroll.addEventListener("click", function () { AskWhatToReroll(); });

    ['GenerateStartingTrait', 'GenerateStartingItems'].forEach(function (toggleID) {
        var toggle = document.getElementById(toggleID);
        if (toggle)
            toggle.addEventListener("change", function () { GenerateCharacter(); });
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
    GenerateCharacter({ stats: true, items: true, name: true });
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
var rolledHighestStat = null;
var rolledArchetypeGearKey = null;
var rolledGearChoiceArchetype = null;
var rolledHirelingGear = null;
var rolledBackground = null;
var rolledQuirk = null;

function GetDefaultRerollFlags() {
    return { stats: false, items: false, name: false };
}

//Generation toggles, Player only
function GenerateTraitEnabled() {
    var toggle = document.getElementById('GenerateStartingTrait');
    return toggle == null || toggle.checked;
}

function GenerateItemsEnabled() {
    var toggle = document.getElementById('GenerateStartingItems');
    return toggle == null || toggle.checked;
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

//Ask which parts of the character to reroll
function AskWhatToReroll() {
    let characterType = document.getElementById('DropdownTypeNewCharacterString').dataset.typeReference;
    if (characterType == null || characterType == "" || characterType == "player")
        characterType = "Player";

    var axes = [{ key: 'stats', label: i18next.t('reroll_axis.stats'), checked: true }];
    if (characterType != "Player" || GenerateItemsEnabled())
        axes.push({ key: 'items', label: i18next.t('reroll_axis.items'), checked: true });
    axes.push({ key: 'name', label: i18next.t('reroll_axis.name'), checked: false });

    var htmlText = '<div style="text-align:left">';
    axes.forEach(axis => {
        htmlText += '<label><input type="checkbox" id="rerollAxis_' + axis.key + '"'
            + (axis.checked ? ' checked' : '') + '> ' + axis.label + '</label><br>';
    });
    htmlText += '</div>';

    Swal.fire({
        title: i18next.t('popups.reroll_what_title'),
        html: htmlText,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: i18next.t('reroll_character_generation'),
        cancelButtonText: i18next.t('short_words.cancel'),
        preConfirm: () => {
            var flags = GetDefaultRerollFlags();
            var picked = false;
            axes.forEach(axis => {
                var box = document.getElementById('rerollAxis_' + axis.key);
                flags[axis.key] = box != null && box.checked;
                if (flags[axis.key])
                    picked = true;
            });
            if (!picked) {
                Swal.showValidationMessage(i18next.t('popups.reroll_nothing_selected'));
                return false;
            }
            return flags;
        }
    }).then((result) => {
        if (result.isConfirmed)
            GenerateCharacter(result.value);
    });
}

export function GenerateCharacter(reroll = null) {
    reroll = reroll || GetDefaultRerollFlags();
    let characterType = document.getElementById('DropdownTypeNewCharacterString').dataset.typeReference;
    if (characterType == null || characterType == "" || characterType == "player")
        characterType = "Player";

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
        rolledBackground = null;
        rolledQuirk = null;
        generatedGearChoice = 0;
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
        rolledHighestStat = null;
    }
    characterStats.forEach(stat => generatedCharacterInfo['Stats'][stat] = rolledStats[stat]);
    generatedCharacterInfo['XP'] = 0;
    generatedCharacterInfo['Items'] = {};
    generatedCharacterInfo['Traits'] = {};

    document.getElementById('characterGenTraitPreviewText').innerHTML = i18next.t('short_words.none');
    document.getElementById('characterGenStatPreviewText').innerHTML = i18next.t('short_words.none');
    document.getElementById('characterGenEquipmentPreviewText').innerHTML = i18next.t('short_words.none');

    if (characterType == "Player") {
        var traitsEnabled = GenerateTraitEnabled();
        var itemsEnabled = GenerateItemsEnabled();

        document.getElementById('characterGenEquipmentPreviewText').innerHTML = generatedCharacterInfo['Gold'] + " " + i18next.t('gold_title');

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
            generatedCharacterInfo['Traits'][GetUniqueID()] = BuildGeneratorTrait(rolledTraitID);

            if (playerArchetype != "None") {
                var archetypeData = presets.databaseCharacterGenerator['archetypes']['archetype_' + playerArchetype.toLocaleLowerCase()];
                var archetypeTraitList = [];
                if (archetypeData['traits'])
                    archetypeTraitList = archetypeData['traits'];

                archetypeTraitList.forEach(element => {
                    generatedCharacterInfo['Traits'][GetUniqueID()] = BuildGeneratorTrait(element);
                });
            }

            if (GetTraitTriggerKey('no_lightdice_check_trigger', generatedCharacterInfo['Traits']) != null)
                generatedCharacterBasicInfo['exemptFromLightDice'] = true;

            //Display list of all traits
            var htmlText = "<ul>";
            for (const [key, value] of Object.entries(generatedCharacterInfo['Traits'])) {
                htmlText += "<li style='list-style-type: disc;'>";
                htmlText += value['TraitName'] + ": " + value['TraitEffect'];
                htmlText += "</li>";
            }
            htmlText += "</ul>";
            document.getElementById('characterGenTraitPreviewText').innerHTML = htmlText;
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

            //Display the correct item list for highest stat, or class if selected other than None
            DisplaySelectedItemGenType(generatedCharacterInfo['Archetype'] == "None" ? rolledHighestStat : generatedCharacterInfo['Archetype'], values);
        }
        else {
            generatedCharacterInfo['Gold'] = 0;
            document.getElementById('characterGenEquipmentPreviewText').innerHTML = i18next.t('short_words.none');
        }

        //Display generated stats
        document.getElementById('characterGenStatPreviewText').innerHTML = '<ul><li style="list-style-type: disc;">STR: ' + generatedCharacterInfo['Stats']['STR']
            + '</li><li style="list-style-type: disc;">DEX: ' + generatedCharacterInfo['Stats']['DEX']
            + '</li><li style="list-style-type: disc;">WIL: ' + generatedCharacterInfo['Stats']['WIL'] + "</li></ul>";
    }
    else if (characterType == "Hireling") {
        if (rolledHirelingGear == null)
            rolledHirelingGear = {};

        if (generatedCharacterBasicInfo['HirelingProffesion'] == "Warrior") {
            if (rolledHirelingGear['warrior'] == null)
                rolledHirelingGear['warrior'] = [GetRandomShopItemKey('weapon'), GetRandomShopItemKey('armor')];
            var warriorGear = rolledHirelingGear['warrior'];
            var warriorGearNames = [];
            warriorGear.forEach(itemKey => {
                if (itemKey == null)
                    return;
                generatedCharacterInfo['Items'][GetUniqueID()] = GetPresetItemByKey(itemKey);
                warriorGearNames.push(i18next.t('preset_items.' + itemKey + '_name'));
            });
            document.getElementById('characterGenEquipmentPreviewText').innerHTML = FormatListToReadable(warriorGearNames);
        }

        if (generatedCharacterBasicInfo['HirelingProffesion'] == "Magic_user") {
            if (rolledHirelingGear['spellbook'] == null)
                rolledHirelingGear['spellbook'] = GenerateRandomSpellbook();
            var randomSpellbook = rolledHirelingGear['spellbook'];
            generatedCharacterInfo['Items'][GetUniqueID()] = randomSpellbook;

            var spellNames = [];
            for (const [spellKey, currentSpell] of Object.entries(randomSpellbook['Spells'])) {
                spellNames.push(currentSpell['SpellName']);
                //currentSpell['SpellEffect']
                //currentSpell['SpellLevel']
            }
            document.getElementById('characterGenEquipmentPreviewText').innerHTML = i18next.t('preset_items.spellbook_name') + " " + i18next.t('containing_title') + " " + FormatListToReadable(spellNames);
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
        document.getElementById('characterGenTraitPreviewText').innerHTML = '<ul><li style="list-style-type: disc;">' + newTrait["TraitName"] + " - " + newTrait["TraitEffect"] + "</li>";

        newTrait = {};
        newTrait["TraitName"] = "Quirk";
        newTrait["TraitEffect"] = i18next.t('character_generation.hireling_quirks.quirks_' + rolledQuirk + '_title');
        generatedCharacterInfo['Traits'][GetUniqueID()] = newTrait;
        document.getElementById('characterGenTraitPreviewText').innerHTML += "<li>" + newTrait["TraitName"] + " - " + newTrait["TraitEffect"] + "</li><ul>";

    }
    if (characterType == "Hireling" || characterType == "Pet")
        document.getElementById('characterGenStatPreviewText').innerHTML = '<ul><li style="list-style-type: disc;">SKILL: ' + generatedCharacterInfo['Stats']['STR'] + "</li></ul>";

    NotifyCharacterGenerated();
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

function BuildEquipmentPreviewLine(item, sourceLabel) {
    var line = "<li style='list-style-type: disc;'>" + item['ItemName'];

    if (item['Spells']) {
        var spellNames = [];
        for (const [spellKey, currentSpell] of Object.entries(item['Spells']))
            spellNames.push(currentSpell['SpellName']);
        line += " " + i18next.t('containing_title') + " " + FormatListToReadable(spellNames);
    }
    if (item['ExtraInfo'])
        line += ", " + item['ExtraInfo'];

    return line + " " + sourceLabel + "<br></li>";
}

//Stats tied for highest, as names
function GetHighestStats(statValues) {
    var max = Math.max(...statValues);
    return characterStats.filter((stat, index) => statValues[index] === max);
}

function DisplaySelectedItemGenType(tableName, statValues) {

    var htmlText = "<ul>";
    for (const [key, value] of Object.entries(generatedEquipment['General']))
        htmlText += BuildEquipmentPreviewLine(value, i18next.t('general_belongings'));
    for (const [key, value] of Object.entries(generatedBelongingTraits['General'] ?? {}))
        htmlText += BuildEquipmentPreviewLine({ ItemName: value['TraitName'], ExtraInfo: value['TraitEffect'] }, i18next.t('general_belongings'));

    if (generatedEquipment[tableName])
        for (const [key, value] of Object.entries(generatedEquipment[tableName]))
            htmlText += BuildEquipmentPreviewLine(value, i18next.t(tableName + '_belongings'));
    for (const [key, value] of Object.entries(generatedBelongingTraits[tableName] ?? {}))
        htmlText += BuildEquipmentPreviewLine({ ItemName: value['TraitName'], ExtraInfo: value['TraitEffect'] }, i18next.t(tableName + '_belongings'));

    var archetypeGearKey = generatedCharacterInfo['Archetype'] + "/" + generatedGearChoice;
    if (rolledArchetypeGearKey != archetypeGearKey) {
        generatedArchetypeGear = {};
        if (generatedCharacterInfo['Archetype'] && generatedCharacterInfo['Archetype'] != "None")
            AddArchetypeStartingGearTo(generatedArchetypeGear, generatedCharacterInfo['Archetype']);
        rolledArchetypeGearKey = archetypeGearKey;
    }

    for (const [key, value] of Object.entries(generatedArchetypeGear)) {
        if (value['FromArchetypeChoice'])
            continue;
        htmlText += BuildEquipmentPreviewLine(value, i18next.t('archetype_belongings', {
            archetypeName: i18next.t('archetype_' + generatedCharacterInfo['Archetype'].toLocaleLowerCase() + '_title')
        }));
    }
    var startingGold = SafeParseInt(generatedGold['General']) + SafeParseInt(generatedGold[tableName]);
    if (startingGold > 0) {
        var goldNote = generatedGoldNote[tableName] || generatedGoldNote['General'] || "";
        htmlText += "<li style='list-style-type: disc;'>" + i18next.t('starting_gold_preview', { goldAmount: startingGold })
            + (goldNote ? ", " + goldNote : "") + "</li>";
    }

    htmlText += "</ul>";
    document.getElementById('characterGenEquipmentPreviewText').innerHTML = htmlText;

    //Only show the stat select buttons when needed.
    if (generatedCharacterInfo['Archetype'] == dropdownsPlayerArchetypes[0]) {
        var preview = document.getElementById('characterGenEquipmentPreviewText');
        var tiedStats = GetHighestStats(statValues);
        var statName = function (stat) { return i18next.t(stat.toLocaleLowerCase() + "_title"); };

        preview.innerHTML += "<br>" + (tiedStats.length > 1
            ? i18next.t('explain_tied_starting_stat', { statList: FormatListToReadable(tiedStats.map(statName)) })
            : i18next.t('explain_highest_starting_stat', { statName: statName(tiedStats[0]) }));

        var buttonDiv = document.createElement("div");
        buttonDiv.className = "StatChoiceRow";
        characterStats.forEach((element, index) => {
            var isHighest = tiedStats.includes(element);
            var switchGeneratedTypeButton = document.createElement("button");
            switchGeneratedTypeButton.textContent = i18next.t('stat_with_value_label', {
                statName: statName(element), statValue: statValues[index]
            });
            switchGeneratedTypeButton.className = "ModuleButton StatChoiceButton"
                + (element == tableName ? " selectedButton" : "")
                + (isHighest ? "" : " DisabledStatButton");
            switchGeneratedTypeButton.disabled = !isHighest;
            if (isHighest)
                switchGeneratedTypeButton.addEventListener("click", function () {
                    rolledHighestStat = element;
                    DisplaySelectedItemGenType(element, statValues);
                    NotifyCharacterGenerated();
                });
            buttonDiv.appendChild(switchGeneratedTypeButton);
        });
        preview.appendChild(buttonDiv);
    }
    else {
        var preview = document.getElementById('characterGenEquipmentPreviewText');
        var gear = GetArchetypeStartingGear(tableName);

        if (gear) {
            if (gear.note)
                preview.innerHTML += "<br>" + i18next.t('archetype_gear_note.' + gear.note);
        }

        if (gear && gear.choice) {
            preview.innerHTML += "<br>" + i18next.t('archetype_gear_choice.' + gear.choice.label);
            var choiceDiv = document.createElement("div");
            gear.choice.options.forEach((option, index) => {
                var optionButton = document.createElement("button");
                optionButton.style = "margin-right: 20px; margin-top: 10px;";
                optionButton.innerHTML = option.label
                    ? i18next.t('archetype_gear_choice.' + option.label)
                    : i18next.t('preset_items.' + option.key + '_name');
                optionButton.className = "ModuleButton" + (index == generatedGearChoice ? " selectedButton" : "");
                optionButton.addEventListener("click", function () {
                    generatedGearChoice = index;
                    DisplaySelectedItemGenType(tableName, statValues);
                    NotifyCharacterGenerated();
                });
                choiceDiv.appendChild(optionButton);
            });
            preview.appendChild(choiceDiv);
        }
    }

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
    var returnItem = GetDefaultItemClass(i18next.t('preset_items.' + itemReference + "_name"), i18next.t('preset_items.' + itemReference + "_info"));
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
