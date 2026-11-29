import { initLocalisation, onLocalisationReady } from './core/i18n.js?v=69';
import { LoadPresetData } from './core/presets-loader.js?v=69';
import {
    InitCharacterGeneratorUI, SetNewCharacterType, SetOnCharacterGenerated, GenerateCharacter
} from './features/character-generator.js?v=69';
import { RenderCharacterSheet } from './features/character-sheet.js?v=69';
import { DownloadCharacterSheetPdf } from './features/character-sheet-pdf.js?v=69';
import { PanelAlert } from './lib/panel-popup.js?v=69';
import { CreateToggle } from './lib/value-controls.js?v=69';

onLocalisationReady(async () => {
    await LoadPresetData();

    const sheetHost = document.getElementById('characterSheetHost');

    let lastInfo = null;
    let lastBasicInfo = null;

    function GetSheetOptions() {
        return {
            greyOutUnusableSlots: greyOutToggle.getValue(),
            showItemStats: itemStatsToggle.getValue()
        };
    }

    function DrawSheet() {
        if (lastInfo)
            RenderCharacterSheet(sheetHost, lastInfo, lastBasicInfo, GetSheetOptions());
    }

    function CreateSheetOptionToggle(containerID) {
        return CreateToggle(document.getElementById(containerID), {
            value: true,
            yesLabel: i18next.t('short_words.yes'),
            noLabel: i18next.t('short_words.no'),
            onChange: DrawSheet
        });
    }

    const greyOutToggle = CreateSheetOptionToggle('GreyOutUnusableSlots');
    const itemStatsToggle = CreateSheetOptionToggle('ShowItemStats');

    SetOnCharacterGenerated((characterInfo, characterBasicInfo) => {
        lastInfo = characterInfo;
        lastBasicInfo = characterBasicInfo;
        DrawSheet();
    });

    //Typed name reaches the sheet on blur
    const nameField = document.getElementById('modalCharacterName');
    nameField.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            nameField.blur();
        }
    });
    nameField.addEventListener('blur', () => {
        if (nameField.textContent.trim() != '' && nameField.textContent != lastBasicInfo?.CharacterName)
            GenerateCharacter();
    });

    InitCharacterGeneratorUI();

    SetNewCharacterType("Player");

    const pdfButton = document.getElementById('DownloadCharacterSheetPdf');
    pdfButton.addEventListener('click', async function () {
        if (!lastInfo) return;

        pdfButton.disabled = true;
        try {
            await DownloadCharacterSheetPdf(lastInfo, lastBasicInfo, GetSheetOptions());
        } catch (error) {
            console.error(error);
            PanelAlert(i18next.t('pdf_export_failed_text'), { title: i18next.t('pdf_export_failed_title') });
        } finally {
            pdfButton.disabled = false;
        }
    });
});

initLocalisation();
