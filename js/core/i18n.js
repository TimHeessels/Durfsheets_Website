import { cacheVersion } from './config.js?v=39';

let appStarter = null;

export function onLocalisationReady(callback) {
    appStarter = callback;
}

export function initLocalisation() {
    i18next
        .use(i18nextHttpBackend)
        .init({
            lng: 'en',
            interpolation: {
                escapeValue: false // ← Allow raw HTML interpolation
            },
            fallbackLng: 'en',
            backend: {
                loadPath: './localisation/{{lng}}.json?v=' + cacheVersion
            },
            returnNull: false,
            parseMissingKeyHandler: function (key) {
                return `[missing] ${key}`;
            }
        }, function (err, t) {
            if (err) return console.error(err);
            updateStaticText();
        });

    i18next.on('loaded', (loaded) => {
        console.log("Loaded languages:", loaded);
        if (appStarter) appStarter();
    });
}

//TESTING
/*
i18next.t = function (key) {
    return "#" + key + "#";
};
*/
//TESTING

//Changing language
export function changeLang(lang) {
    i18next.changeLanguage(lang, (err, t) => {
        if (err) return console.error(err);
        console.log("lang set to " + lang);
        updateStaticText();
    });
}

export function updateStaticText() {
    document.querySelectorAll('[static-i18n]').forEach(el => {
        const key = el.getAttribute('static-i18n');

        // Collect all data attributes starting with "data-" except "data-i18n"
        const vars = {};
        for (const attr of el.attributes) {
            if (attr.name.startsWith('data-') && attr.name !== 'data-i18n') {
                const varName = attr.name.slice(5); // remove 'data-'
                vars[varName] = attr.value;
            }
        }

        el.innerHTML = i18next.t(key, vars);
    });
}
