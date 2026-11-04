import { initLocalisation, onLocalisationReady } from './core/i18n.js?v=46';
import { LoadPresetData } from './core/presets-loader.js?v=46';
import {
    InitCharacterGeneratorUI, SetNewCharacterType, SetOnCharacterGenerated
} from './features/character-generator.js?v=46';
import { RenderCharacterSheet } from './features/character-sheet.js?v=46';
import { DownloadCharacterSheetPdf } from './features/character-sheet-pdf.js?v=46';

onLocalisationReady(async () => {
    await LoadPresetData();

    const sheetHost = document.getElementById('characterSheetHost');
    const greyOutToggle = document.getElementById('GreyOutUnusableSlots');
    const itemStatsToggle = document.getElementById('ShowItemStats');

    let lastInfo = null;
    let lastBasicInfo = null;

    function GetSheetOptions() {
        return {
            greyOutUnusableSlots: greyOutToggle.checked,
            showItemStats: itemStatsToggle.checked
        };
    }

    function DrawSheet() {
        RenderCharacterSheet(sheetHost, lastInfo, lastBasicInfo, GetSheetOptions());
    }

    SetOnCharacterGenerated((characterInfo, characterBasicInfo) => {
        lastInfo = characterInfo;
        lastBasicInfo = characterBasicInfo;
        DrawSheet();
    });

    greyOutToggle.addEventListener('change', DrawSheet);
    itemStatsToggle.addEventListener('change', DrawSheet);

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
            Swal.fire({
                icon: 'error',
                title: i18next.t('pdf_export_failed_title'),
                text: i18next.t('pdf_export_failed_text')
            });
        } finally {
            pdfButton.disabled = false;
        }
    });
});

initLocalisation();
