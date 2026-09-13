import { SafeParseInt } from '../lib/helpers.js?v=29';
import {
    SHEET_COORDS, PRINTED_SLOT_COUNT, DITTO_MARK,
    GetSlotCapacity, PackItemsIntoSlots, SlotItemText, CollectSpells, CollectItemDescriptions
} from './character-sheet.js?v=29';

const ART_URL = 'img/DurfSheetPrint.png?v=29';

//The sheet's own handwriting face, so the PDF matches the screen.
const FONT_URL = 'fonts/Kalam-Regular.ttf?v=29';

//Both are large and only needed once Save as PDF is pressed, so they load on demand.
const PDFLIB_URL = 'js/vendor/pdf-lib.min.js';
const FONTKIT_URL = 'js/vendor/fontkit.umd.min.js';

//Artwork pixel size. The page is sized from this so nothing stretches.
const ART_WIDTH = 2480;
const ART_HEIGHT = 1748;

//A4 landscape at 72dpi. Width is the fit; height follows the artwork aspect.
const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = PAGE_WIDTH * (ART_HEIGHT / ART_WIDTH);

//Field text sits a little inside its box so glyphs never touch the printed rule.
const FIELD_PADDING = 1.5;

//Matches .DurfSheetField in css/character-sheet.css.
const FIELD_COLOUR = [0.067, 0.337, 0.8];

//Em scale, as a fraction of page height
const EM = PAGE_HEIGHT * 0.0165;
const SIZE_VALUE = EM * 1.7;
const SIZE_STAT = EM * 2.2;
const SIZE_NAME = EM * 1.8;
const SIZE_SLOT = EM * 1.05;
const SIZE_TEXTBOX = EM * 1.02;

//Margin around the item-details page, which has no artwork to align to.
const PAGE2_MARGIN = EM * 2.5;

//Percentages in SHEET_COORDS are measured from the top-left of the artwork;
//PDF user space counts up from the bottom-left.
function Rect(coords) {
    const width = (coords.width / 100) * PAGE_WIDTH;
    const height = (coords.height / 100) * PAGE_HEIGHT;
    return {
        x: (coords.left / 100) * PAGE_WIDTH + FIELD_PADDING,
        y: PAGE_HEIGHT - (coords.top / 100) * PAGE_HEIGHT - height + FIELD_PADDING,
        width: Math.max(width - FIELD_PADDING * 2, 1),
        height: Math.max(height - FIELD_PADDING * 2, 1),
    };
}

async function FetchBytes(url, label) {
    const response = await fetch(url);
    if (!response.ok)
        throw new Error(label + ' failed to load (' + response.status + ')');
    return await response.arrayBuffer();
}

function LoadScript(url) {
    return new Promise(function (resolve, reject) {
        const existing = document.querySelector('script[data-pdf-src="' + url + '"]');
        if (existing) {
            if (existing.dataset.loaded) return resolve();
            existing.addEventListener('load', function () { resolve(); });
            existing.addEventListener('error', function () { reject(new Error(url)); });
            return;
        }
        const script = document.createElement('script');
        script.src = url;
        script.dataset.pdfSrc = url;
        script.addEventListener('load', function () {
            script.dataset.loaded = '1';
            resolve();
        });
        script.addEventListener('error', function () {
            reject(new Error(url + ' failed to load'));
        });
        document.head.appendChild(script);
    });
}

async function LoadPdfLibraries() {
    if (!window.PDFLib) await LoadScript(PDFLIB_URL);
    if (!window.fontkit) await LoadScript(FONTKIT_URL);
    if (!window.PDFLib) throw new Error('pdf-lib did not register');
    if (!window.fontkit) throw new Error('fontkit did not register');
}

function EntryLines(entries) {
    return entries.map(function (entry) {
        return entry.effect ? entry.name + ': ' + entry.effect : entry.name;
    }).join('\n');
}

export async function BuildCharacterSheetPdf(characterInfo, characterBasicInfo, options) {
    await LoadPdfLibraries();

    const opts = options || {};
    const showItemStats = opts.showItemStats !== false;

    const PDFLib = window.PDFLib;
    const { PDFName, PDFString } = PDFLib;

    const info = characterInfo || {};
    const basic = characterBasicInfo || {};
    const stats = info['Stats'] || {};
    const items = Object.values(info['Items'] || {});
    const isPlayer = (basic['characterType'] || 'Player') == 'Player';
    const C = SHEET_COORDS;

    const pdf = await PDFLib.PDFDocument.create();
    pdf.registerFontkit(window.fontkit);

    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const form = pdf.getForm();

    //subset:false keeps every glyph, so characters the player types later still render.
    const font = await pdf.embedFont(await FetchBytes(FONT_URL, 'Sheet font'), { subset: false });

    const art = await pdf.embedPng(await FetchBytes(ART_URL, 'Sheet artwork'));
    page.drawImage(art, { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT });

    const colour = PDFLib.rgb(FIELD_COLOUR[0], FIELD_COLOUR[1], FIELD_COLOUR[2]);

    //A viewer rebuilds a field's appearance from /DA when the user types, and can
    //only resolve the font named there through the form's /DR. Without this the
    //text silently reverts to Helvetica on the first edit.
    const acroForm = form.acroForm;
    let resources = acroForm.dict.lookup(PDFName.of('DR'));
    if (!resources) {
        resources = pdf.context.obj({});
        acroForm.dict.set(PDFName.of('DR'), resources);
    }
    let resourceFonts = resources.lookup(PDFName.of('Font'));
    if (!resourceFonts) {
        resourceFonts = pdf.context.obj({});
        resources.set(PDFName.of('Font'), resourceFonts);
    }
    resourceFonts.set(PDFName.of(font.name), font.ref);

    function DefaultAppearance(size) {
        return FIELD_COLOUR.join(' ') + ' rg /' + font.name + ' ' + size.toFixed(2) + ' Tf';
    }
    acroForm.dict.set(PDFName.of('DA'), PDFString.of(DefaultAppearance(SIZE_VALUE)));

    //Field names must be unique within the form, and a duplicate throws.
    let fieldIndex = 0;
    function AddField(coords, value, size, options) {
        const opts = options || {};
        const field = form.createTextField('durf.' + (fieldIndex++) + '.' + (opts.name || 'field'));

        if (opts.multiline) field.enableMultiline();
        field.setText(value == null ? '' : String(value));
        if (opts.alignment) field.setAlignment(opts.alignment);

        //backgroundColor and borderColor must be passed as undefined rather than
        //left out: pdf-lib defaults them to pale blue and black when the key is
        //absent, which would tint and outline every box on the artwork.
        field.addToPage(opts.page || page, Object.assign({
            font: font,
            textColor: colour,
            borderWidth: 0,
            backgroundColor: undefined,
            borderColor: undefined,
        }, Rect(coords)));

        //Both only after addToPage, which creates the /DA this writes into.
        field.setFontSize(size);
        field.acroField.dict.set(PDFName.of('DA'), PDFString.of(DefaultAppearance(size)));

        return field;
    }

    const center = PDFLib.TextAlignment.Center;

    AddField(C.name, basic['CharacterName'] || '', SIZE_NAME, { name: 'name' });

    const statValues = isPlayer
        ? [stats['STR'], stats['DEX'], stats['WIL']]
        : [stats['STR'], null, null];

    C.statValues.tops.forEach(function (top, i) {
        if (statValues[i] == null) return;
        AddField(
            { left: C.statValues.left, top: top, width: C.statValues.width, height: C.statValues.height },
            SafeParseInt(statValues[i]), SIZE_STAT, { name: 'stat' + i, alignment: center });
    });

    AddField(C.hd, SafeParseInt(basic['HD']), SIZE_VALUE, { name: 'hd', alignment: center });
    AddField(C.wounds, SafeParseInt(basic['Wounds']), SIZE_VALUE, { name: 'wounds', alignment: center });
    AddField(C.armorCurrent, SafeParseInt(basic['CurrentArmor']), SIZE_VALUE, { name: 'armor', alignment: center });
    AddField(C.armorMax, SafeParseInt(basic['MaxArmor']), SIZE_VALUE, { name: 'armormax', alignment: center });
    AddField(C.xp, SafeParseInt(info['XP']), SIZE_VALUE, { name: 'xp', alignment: center });

    const capacity = GetSlotCapacity(info, basic);
    const packed = PackItemsIntoSlots(items, capacity);

    const slotContent = {};
    for (const entry of packed.placed) {
        for (let i = 0; i < entry.size; i++)
            slotContent[entry.startSlot + i] = { entry: entry, isContinuation: i > 0 };
    }

    //Every slot up to capacity gets a field even when empty, so the sheet stays
    //fillable after download. Slots past capacity are left as bare artwork.
    for (let slot = 1; slot <= PRINTED_SLOT_COUNT; slot++) {
        if (slot > capacity) continue;

        const column = C.slotColumns[slot > 10 ? 1 : 0];
        const top = C.slotRowTops[(slot - 1) % 10];
        const held = slotContent[slot];
        const text = held
            ? (held.isContinuation ? DITTO_MARK : SlotItemText(held.entry.item, showItemStats))
            : '';

        AddField(
            { left: column.item, top: top, width: column.width, height: C.slotRowHeight },
            text, SIZE_SLOT, { name: 'slot' + slot });
    }

    AddField(C.slotsValue, capacity, SIZE_VALUE, { name: 'slots', alignment: center });
    AddField(C.goldValue, SafeParseInt(info['Gold']), SIZE_VALUE, { name: 'gold', alignment: center });

    const traits = Object.values(info['Traits'] || {});
    AddField(C.notes, EntryLines(traits.map(function (t) {
        return { name: t['TraitName'], effect: t['TraitEffect'] };
    })), SIZE_TEXTBOX, { name: 'notes', multiline: true });

    AddField(C.spells, EntryLines(CollectSpells(items, stats['WIL'])), SIZE_TEXTBOX,
        { name: 'spells', multiline: true });

    //Item descriptions, on a page of their own: they do not fit in a slot box.
    //No artwork here, so the field is free to span the whole page.
    const descriptions = CollectItemDescriptions(items);
    if (descriptions.length > 0) {
        const detailsPage = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

        detailsPage.drawText(i18next.t('sheet_item_details_title'), {
            x: PAGE2_MARGIN,
            y: PAGE_HEIGHT - PAGE2_MARGIN - SIZE_NAME,
            size: SIZE_NAME,
            font: font,
            color: colour,
        });

        const top = (PAGE2_MARGIN + SIZE_NAME * 1.8) / PAGE_HEIGHT * 100;
        AddField({
            left: PAGE2_MARGIN / PAGE_WIDTH * 100,
            top: top,
            width: 100 - (PAGE2_MARGIN * 2 / PAGE_WIDTH * 100),
            height: 100 - top - (PAGE2_MARGIN / PAGE_HEIGHT * 100),
        }, EntryLines(descriptions), SIZE_TEXTBOX,
            { name: 'itemdetails', multiline: true, page: detailsPage });
    }

    //pdf-lib regenerates appearances on save and rewrites every /DA back to
    //Helvetica, undoing the font work above. The appearances are already correct.
    return await pdf.save({ updateFieldAppearances: false });
}

function SafeFileName(name) {
    const trimmed = (name || '').trim().replace(/[^a-z0-9 _-]/gi, '').replace(/\s+/g, '-');
    return (trimmed || 'durf-character') + '.pdf';
}

export async function DownloadCharacterSheetPdf(characterInfo, characterBasicInfo, options) {
    const bytes = await BuildCharacterSheetPdf(characterInfo, characterBasicInfo, options);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = SafeFileName((characterBasicInfo || {})['CharacterName']);
    document.body.appendChild(link);
    link.click();
    link.remove();

    //Revoking immediately can cancel the download in some browsers.
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}
