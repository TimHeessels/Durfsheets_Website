import { initLocalisation, onLocalisationReady } from './core/i18n.js?v=23';
import { LoadPresetData } from './core/presets-loader.js?v=23';
import {
    InitCharacterGeneratorUI, SetNewCharacterType, SetOnCharacterGenerated
} from './features/character-generator.js?v=23';
import { RenderCharacterSheet } from './features/character-sheet.js?v=23';
import { DownloadCharacterSheetPdf } from './features/character-sheet-pdf.js?v=23';

onLocalisationReady(async () => {
    await LoadPresetData();

    const sheetHost = document.getElementById('characterSheetHost');
    const greyOutToggle = document.getElementById('GreyOutUnusableSlots');

    let lastInfo = null;
    let lastBasicInfo = null;

    function DrawSheet() {
        RenderCharacterSheet(sheetHost, lastInfo, lastBasicInfo, {
            greyOutUnusableSlots: greyOutToggle.checked
        });
    }

    SetOnCharacterGenerated((characterInfo, characterBasicInfo) => {
        lastInfo = characterInfo;
        lastBasicInfo = characterBasicInfo;
        DrawSheet();
    });

    greyOutToggle.addEventListener('change', DrawSheet);

    InitCharacterGeneratorUI();

    SetNewCharacterType("Player");

    document.getElementById('PrintCharacterSheet').addEventListener('click', function () {
        window.print();
    });

    const pdfButton = document.getElementById('DownloadCharacterSheetPdf');
    pdfButton.addEventListener('click', async function () {
        if (!lastInfo) return;

        pdfButton.disabled = true;
        try {
            await DownloadCharacterSheetPdf(lastInfo, lastBasicInfo);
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
