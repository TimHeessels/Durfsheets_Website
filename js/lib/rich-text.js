const VALUE_TOKEN = /(\d+)/g;
const MARKUP = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const RAW_OPTIONS = ['count', 'context', 'ordinal', 'interpolation', 'lng', 'ns', 'defaultValue', 'returnObjects'];

//Plain text, newlines as line breaks
export function SetMultilineText(element, text) {
    element.replaceChildren();
    AppendMultilineText(element, text);
}

export function AppendMultilineText(parent, text) {
    String(text ?? '').split(/\r?\n/).forEach((line, index) => {
        if (index > 0)
            parent.appendChild(document.createElement('br'));
        if (line !== '')
            parent.appendChild(document.createTextNode(line));
    });
}

//Translation with **bold**, [links](https://...) and newlines
export function SetTranslatedText(element, key, vars = {}) {
    element.replaceChildren();
    AppendTranslatedText(element, key, vars);
}

export function AppendTranslatedText(parent, key, vars = {}) {
    const values = [];
    const options = {};
    for (const [name, value] of Object.entries(vars)) {
        if (RAW_OPTIONS.includes(name) || typeof value === 'number' || typeof value === 'boolean' || value == null)
            options[name] = value;
        else {
            options[name] = '' + values.length + '';
            values.push(value);
        }
    }
    AppendRichText(parent, i18next.t(key, options), values);
}

//Markup is parsed before values are filled in, so values never become markup
export function AppendRichText(parent, text, values = []) {
    String(text ?? '').split(/\r?\n/).forEach((line, index) => {
        if (index > 0)
            parent.appendChild(document.createElement('br'));
        AppendInline(parent, line, values);
    });
}

function AppendInline(parent, line, values) {
    let last = 0;
    for (const match of line.matchAll(MARKUP)) {
        AppendWithValues(parent, line.slice(last, match.index), values);
        if (match[1] != null) {
            const bold = document.createElement('b');
            AppendWithValues(bold, match[1], values);
            parent.appendChild(bold);
        }
        else {
            const href = FillValues(match[3], values);
            if (/^https?:\/\//i.test(href)) {
                const link = document.createElement('a');
                link.href = href;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                AppendWithValues(link, match[2], values);
                parent.appendChild(link);
            }
            else
                AppendWithValues(parent, match[2], values);
        }
        last = match.index + match[0].length;
    }
    AppendWithValues(parent, line.slice(last), values);
}

function AppendWithValues(parent, text, values) {
    let last = 0;
    for (const match of text.matchAll(VALUE_TOKEN)) {
        if (match.index > last)
            parent.appendChild(document.createTextNode(text.slice(last, match.index)));
        const value = values[match[1]];
        parent.appendChild(value instanceof Node ? value : document.createTextNode(String(value ?? '')));
        last = match.index + match[0].length;
    }
    if (last < text.length)
        parent.appendChild(document.createTextNode(text.slice(last)));
}

function FillValues(text, values) {
    return text.replace(VALUE_TOKEN, (_, index) => {
        const value = values[index];
        return value instanceof Node ? value.textContent : String(value ?? '');
    });
}
