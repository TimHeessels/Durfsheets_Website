import { SafeParseInt, ItemSpellsEnabled } from '../lib/helpers.js?v=47';

export const PRINTED_SLOT_COUNT = 20;

export const DITTO_MARK = '"';

export const SHEET_COORDS = {
    name: { left: 10.6, top: 7.0, width: 54, height: 6.0 },

    statValues: { left: 14.44, width: 10.44, tops: [14.24, 22.2, 30.15], height: 7.95 },

    hd: { left: 4.03, top: 47.94, width: 10.36, height: 8.0 },
    wounds: { left: 14.4, top: 47.94, width: 10.44, height: 8.0 },

    armorCurrent: { left: 4.03, top: 61.5, width: 10.36, height: 7.2 },
    armorMax: { left: 14.4, top: 61.5, width: 10.44, height: 7.2 },

    xp: { left: 9.8, top: 76.4, width: 14.4, height: 9.4 },

    slotRowTops: [14.36, 22.20, 30.15, 38.16, 46.11, 54.12, 62.07, 70.08, 78.03, 86.04],
    slotRowHeight: 7.95,
    slotColumns: [
        { item: 30.65, width: 16.1, hatchLeft: 26.61, hatchWidth: 20.16 },
        { item: 51.21, width: 16.5, hatchLeft: 47.26, hatchWidth: 20.48 },
    ],

    slotsValue: { left: 55.85, top: 79.46, width: 11.13, height: 6.47 },
    goldValue: { left: 55.85, top: 85.92, width: 11.13, height: 6.47 },

    notes: { left: 70.2, top: 17.5, width: 25.0, height: 40.0 },
    spells: { left: 70.2, top: 63.5, width: 25.0, height: 26.0 },
};

export function GetSlotCapacity(characterInfo, characterBasicInfo) {
    var type = (characterBasicInfo || {})['characterType'] || "Player";
    if (type == "Pet" || type == "Hireling") return 10;
    if (type == "Vehicle" || type == "Storage") return 27;

    var str = SafeParseInt((((characterInfo || {})['Stats']) || {})['STR']);
    var capacity = 10 + str;
    return capacity > 18 ? 18 : capacity;
}

export function PackItemsIntoSlots(items, slotCount) {
    var placed = [];
    var overflow = [];
    var nextSlot = 1;

    for (const item of items) {
        var size = SafeParseInt(item['BoxSize'], 1, PRINTED_SLOT_COUNT);
        if (size < 1) size = 1;

        if (nextSlot + size - 1 > slotCount) {
            overflow.push(item);
            continue;
        }

        placed.push({ item: item, startSlot: nextSlot, size: size });
        nextSlot += size;
    }

    return { placed: placed, overflow: overflow };
}

function MakeEditable(el) {
    el.contentEditable = 'true';
    el.addEventListener('paste', function (event) {
        event.preventDefault();
        var plain = (event.clipboardData || window.clipboardData).getData('text');
        document.execCommand('insertText', false, plain.replace(/\s+/g, ' '));
    });
    return el;
}

function Field(coords, className, text, editable) {
    var el = document.createElement('div');
    el.className = 'DurfSheetField ' + (className || '');
    el.style.left = coords.left + '%';
    el.style.top = coords.top + '%';
    if (coords.width != null) el.style.width = coords.width + '%';
    if (coords.height != null) el.style.height = coords.height + '%';
    if (text != null) el.textContent = text;

    if (editable !== false)
        MakeEditable(el);
    return el;
}

function EntryList(entries) {
    var list = document.createElement('ul');
    list.className = 'DurfSheetList';
    for (const entry of entries) {
        var li = document.createElement('li');
        var name = document.createElement('strong');
        name.textContent = entry.name;
        li.appendChild(name);
        if (entry.effect)
            li.appendChild(document.createTextNode(': ' + entry.effect));
        list.appendChild(li);
    }
    return list;
}

export function ItemStatsText(item) {
    var parts = [];

    var damage = SafeParseInt(item['WeaponValue']);
    if (damage > 0)
        parts.push(damage + ' DMG');

    var armor = SafeParseInt(item['ArmorValue']);
    if (armor > 0)
        parts.push(armor + ' ARMOR');

    var light = SafeParseInt(item['DepletableLightDice']) + SafeParseInt(item['PermanentLightDice']);
    if (light > 0)
        parts.push(light + ' LIGHT DICE');

    return parts.join(', ');
}

export function SlotItemText(item, showItemStats = true) {
    var text = item['ItemName'] || '';
    if (item['IsBroken'])
        text += ' (' + i18next.t('item_broken_title') + ')';
    if (showItemStats) {
        var stats = ItemStatsText(item);
        if (stats != '')
            text += ' (' + stats + ')';
    }
    return text;
}

export function CollectItemDescriptions(items) {
    var entries = [];
    var seen = {};
    for (const item of items) {
        var info = (item['ExtraInfo'] || '').trim();
        if (info == '') continue;

        //Carrying two torches does not need the same line twice.
        var name = item['ItemName'] || '';
        var key = name + String.fromCharCode(0) + info;
        if (seen[key]) continue;
        seen[key] = true;

        entries.push({ name: name, effect: info });
    }
    return entries;
}

function GetSpellPower(currentWil) {
    return Math.ceil(SafeParseInt(currentWil) * 0.5);
}

function GetSpellEffectWithX(effect, wil) {
    if (!effect) return '';
    return effect.split('$').join('X(' + GetSpellPower(wil) + ')');
}

export function CollectSpells(items, wil) {
    var spells = [];
    for (const item of items) {
        if (!item['Spells'] || !ItemSpellsEnabled(item)) continue;
        for (const spell of Object.values(item['Spells']))
            spells.push({
                name: spell['SpellName'],
                effect: GetSpellEffectWithX(spell['SpellEffect'], wil)
            });
    }
    return spells;
}

export function RenderCharacterSheet(hostElement, characterInfo, characterBasicInfo, options) {
    if (!hostElement) return;
    hostElement.innerHTML = '';

    var opts = options || {};
    var greyOutUnusableSlots = opts.greyOutUnusableSlots !== false;
    var showItemStats = opts.showItemStats !== false;

    var info = characterInfo || {};
    var basic = characterBasicInfo || {};
    var stats = info['Stats'] || {};
    var items = Object.values(info['Items'] || {});
    var isPlayer = (basic['characterType'] || "Player") == "Player";
    var C = SHEET_COORDS;

    var sheet = document.createElement('div');
    sheet.className = 'DurfSheet';

    var art = document.createElement('img');
    art.className = 'DurfSheetArt';
    art.src = 'img/DurfSheetPrint.png?v=47';
    art.alt = '';
    sheet.appendChild(art);

    sheet.appendChild(Field(C.name, 'DurfSheetName', basic['CharacterName'] || ''));

    var statValues = isPlayer
        ? [stats['STR'], stats['DEX'], stats['WIL']]
        : [stats['STR'], null, null];

    C.statValues.tops.forEach(function (top, i) {
        if (statValues[i] == null) return;
        sheet.appendChild(Field(
            { left: C.statValues.left, top: top, width: C.statValues.width, height: C.statValues.height },
            'DurfSheetStatValue', SafeParseInt(statValues[i])));
    });

    if (!isPlayer) {
        sheet.appendChild(Field(
            { left: 4.03, top: C.statValues.tops[0], width: 20.8, height: C.statValues.height },
            'DurfSheetSkillTag', 'SKILL'));
    }

    sheet.appendChild(Field(C.hd, 'DurfSheetValue', SafeParseInt(basic['HD'])));
    sheet.appendChild(Field(C.wounds, 'DurfSheetValue', SafeParseInt(basic['Wounds'])));
    sheet.appendChild(Field(C.armorCurrent, 'DurfSheetValue', SafeParseInt(basic['CurrentArmor'])));
    sheet.appendChild(Field(C.armorMax, 'DurfSheetValue', SafeParseInt(basic['MaxArmor'])));
    sheet.appendChild(Field(C.xp, 'DurfSheetValue', SafeParseInt(info['XP'])));

    var capacity = GetSlotCapacity(info, basic);
    var packed = PackItemsIntoSlots(items, capacity);

    var slotContent = {};
    for (const entry of packed.placed) {
        for (let i = 0; i < entry.size; i++)
            slotContent[entry.startSlot + i] = { entry: entry, isContinuation: i > 0 };
    }

    for (let slot = 1; slot <= PRINTED_SLOT_COUNT; slot++) {
        var column = C.slotColumns[slot > 10 ? 1 : 0];
        var top = C.slotRowTops[(slot - 1) % 10];
        var held = slotContent[slot];

        if (slot > capacity && greyOutUnusableSlots && slot <= 18) {
            sheet.appendChild(Field({
                left: column.hatchLeft,
                top: top,
                width: column.hatchWidth,
                height: C.slotRowHeight
            }, 'DurfSheetSlotUnusable', null, false));
        }

        if (!held) {
            if (slot <= capacity)
                sheet.appendChild(Field(
                    { left: column.item, top: top, width: column.width, height: C.slotRowHeight },
                    'DurfSheetSlotItem', ''));
            continue;
        }

        var text = held.isContinuation ? DITTO_MARK : SlotItemText(held.entry.item, showItemStats);
        var itemField = Field(
            { left: column.item, top: top, width: column.width, height: C.slotRowHeight },
            'DurfSheetSlotItem' + (held.isContinuation ? ' DurfSheetSlotDitto' : ''), text);
        if (held.isContinuation) {
            itemField.title = held.entry.item['ItemName'] || '';
            itemField.setAttribute('aria-label', held.entry.item['ItemName'] || '');
        }
        sheet.appendChild(itemField);
    }

    sheet.appendChild(Field(C.slotsValue, 'DurfSheetValue', capacity));
    sheet.appendChild(Field(C.goldValue, 'DurfSheetValue', SafeParseInt(info['Gold'], -9999999, 9999999)));

    var traits = Object.values(info['Traits'] || {});
    var notesField = Field(C.notes, 'DurfSheetTextBox');
    if (traits.length > 0)
        notesField.appendChild(EntryList(traits.map(function (t) {
            return { name: t['TraitName'], effect: t['TraitEffect'] };
        })));
    sheet.appendChild(notesField);

    var spells = CollectSpells(items, stats['WIL']);
    var spellsField = Field(C.spells, 'DurfSheetTextBox');
    if (spells.length > 0)
        spellsField.appendChild(EntryList(spells));
    sheet.appendChild(spellsField);

    hostElement.appendChild(sheet);

    if (packed.overflow.length > 0) {
        var over = document.createElement('div');
        over.className = 'DurfSheetOverflow';
        var label = document.createElement('strong');
        label.textContent = i18next.t('sheet_overflow_title') + ' ';
        over.appendChild(label);
        over.appendChild(document.createTextNode(packed.overflow.map(function (item) {
            return SlotItemText(item, showItemStats);
        }).join(', ')));
        hostElement.appendChild(over);
    }

    //Item descriptions, as a second page: they do not fit in a slot box.
    var descriptions = CollectItemDescriptions(items);
    if (descriptions.length > 0) {
        var page2 = document.createElement('div');
        page2.className = 'DurfSheetPage2';

        var heading = document.createElement('h2');
        heading.className = 'DurfSheetPage2Title';
        heading.textContent = i18next.t('sheet_item_details_title');
        page2.appendChild(heading);

        var body = document.createElement('div');
        body.className = 'DurfSheetPage2Body';
        body.appendChild(EntryList(descriptions));
        MakeEditable(body);
        page2.appendChild(body);

        hostElement.appendChild(page2);
    }
}
