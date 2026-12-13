import { presets } from './state.js';

const PRESET_FILES = [
    { file: 'PresetItems.json', target: 'databasePresetItems' },
    { file: 'PresetEnemyList.json', target: 'databasePresetEnemies' },
    { file: 'PresetSpells.json', target: 'databasePresetSpells' },
    { file: 'CharacterGenerator.json', target: 'databaseCharacterGenerator' },
];

let loadPromise = null;

export function LoadPresetData() {
    if (loadPromise)
        return loadPromise;

    loadPromise = Promise.all(PRESET_FILES.map(({ file, target }) =>
        fetch('JsonFiles/' + file)
            .then(response => response.json())
            .then(data => { presets[target] = data; })
            .catch(error => { console.error('Error loading ' + file + ':', error); })
    ));

    return loadPromise;
}
