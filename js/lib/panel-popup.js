import { CreateStepper, CreateToggle } from './value-controls.js?v=69';

//Panel styled popup
export function PanelPopup({ title = '', message = null, isHtml = false, confirmText = null, cancelText = null, showCancel = true, allowOutsideClick = true, build = null, preConfirm = null } = {}) {
    var body = null;
    var isBlocked = false;
    var popup = {
        setTitle: (text) => {
            const titleElement = Swal.getTitle();
            if (titleElement)
                titleElement.textContent = text;
        },
        setConfirm: ({ text, disabled } = {}) => {
            const button = Swal.getConfirmButton();
            if (!button)
                return;
            if (text != null)
                button.textContent = text;
            if (disabled != null) {
                isBlocked = disabled;
                button.disabled = disabled;
            }
        },
        confirm: () => {
            if (!isBlocked)
                Swal.clickConfirm();
        }
    };

    return Swal.fire({
        title: title || '',
        html: '<div class="PanelPopupRows"></div>',
        showCancelButton: showCancel,
        confirmButtonText: confirmText ?? i18next.t('short_words.ok'),
        cancelButtonText: cancelText ?? i18next.t('short_words.cancel'),
        reverseButtons: true,
        buttonsStyling: false,
        focusConfirm: false,
        allowOutsideClick: allowOutsideClick,
        customClass: {
            popup: 'PanelPopup',
            title: 'PanelPopupTitle',
            htmlContainer: 'PanelPopupContent',
            actions: 'PanelPopupActions',
            confirmButton: 'PanelPopupConfirm',
            cancelButton: 'PanelPopupCancel'
        },
        didOpen: () => {
            body = Swal.getHtmlContainer().querySelector('.PanelPopupRows');
            if (message != null && message !== '') {
                const messageElement = AddPopupText(body, 'isMessage');
                if (isHtml)
                    messageElement.innerHTML = message;
                else
                    messageElement.textContent = message;
            }
            if (build)
                build(body, popup);
        },
        preConfirm: () => {
            if (isBlocked)
                return false;
            return preConfirm ? preConfirm() : true;
        }
    });
}

//Yes / cancel question, resolves true when confirmed
export async function PanelConfirm(message, { title = null, confirmText = null, cancelText = null, isHtml = false, confirmDisabled = false } = {}) {
    const { isConfirmed } = await PanelPopup({
        title: title ?? i18next.t('popups.confirm_title'),
        message: message,
        isHtml: isHtml,
        confirmText: confirmText ?? i18next.t('short_words.yes'),
        cancelText: cancelText,
        build: (body, popup) => popup.setConfirm({ disabled: confirmDisabled })
    });
    return isConfirmed;
}

//Message with a single button
export async function PanelAlert(message, { title = null, confirmText = null, isHtml = false, allowOutsideClick = true } = {}) {
    await PanelPopup({
        title: title,
        message: message,
        isHtml: isHtml,
        confirmText: confirmText ?? i18next.t('popups.accept_info'),
        showCancel: false,
        allowOutsideClick: allowOutsideClick
    });
}

//Rows of fields, resolves to { key: value } or null when cancelled
//field: { key, label, hint, type: 'text' | 'number' | 'toggle', value, placeholder, required, min, max, bigSteps, wide }
export async function PanelForm({ title = '', message = null, isHtml = false, confirmText = null, cancelText = null, fields = [], validate = null } = {}) {
    var values = {};
    fields.forEach(field => values[field.key] = field.value ?? (field.type === 'number' ? (field.min ?? 0) : field.type === 'toggle' ? false : ''));

    const { isConfirmed } = await PanelPopup({
        title: title,
        message: message,
        isHtml: isHtml,
        confirmText: confirmText,
        cancelText: cancelText,
        build: (body, popup) => {
            var firstInput = null;
            fields.forEach(field => {
                const control = AddPopupRow(body, field.label, field.hint);
                if (field.type === 'number') {
                    CreateStepper(control, {
                        min: field.min ?? 0, max: field.max ?? 9999999, value: values[field.key],
                        bigSteps: field.bigSteps ?? [], wide: field.wide ?? false, live: true,
                        onChange: (newValue) => { values[field.key] = newValue; Update(); }
                    });
                    const stepperInput = control.querySelector('input');
                    stepperInput.addEventListener('keydown', (event) => {
                        if (event.key === 'Enter')
                            popup.confirm();
                    });
                    firstInput = firstInput ?? stepperInput;
                }
                else if (field.type === 'toggle') {
                    CreateToggle(control, {
                        value: values[field.key],
                        yesLabel: i18next.t('short_words.yes'),
                        noLabel: i18next.t('short_words.no'),
                        onChange: (newValue) => { values[field.key] = newValue; Update(); }
                    });
                }
                else {
                    const input = document.createElement('input');
                    input.type = 'text';
                    input.className = 'PanelPopupInput';
                    input.value = values[field.key];
                    input.placeholder = field.placeholder ?? '';
                    input.addEventListener('input', () => { values[field.key] = input.value; Update(); });
                    input.addEventListener('keydown', (event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            popup.confirm();
                        }
                    });
                    control.append(input);
                    firstInput = firstInput ?? input;
                }
            });
            const errorText = AddPopupText(body, 'isError');

            function Update() {
                var error = '';
                if (fields.some(field => field.required && field.type !== 'number' && field.type !== 'toggle' && String(values[field.key]).trim() === ''))
                    error = ' ';
                else if (validate)
                    error = validate(values) || '';
                errorText.textContent = error.trim();
                popup.setConfirm({ disabled: error !== '' });
            }
            Update();
            if (firstInput)
                setTimeout(() => firstInput.focus());
        }
    });

    if (!isConfirmed)
        return null;
    fields.forEach(field => {
        if (typeof values[field.key] === 'string')
            values[field.key] = values[field.key].trim();
    });
    return values;
}

//Label + control row, returns the control container
export function AddPopupRow(body, label, hint = null) {
    const row = document.createElement('div');
    row.className = 'PanelPopupRow';

    const labelElement = document.createElement('span');
    labelElement.className = 'PanelPopupLabel';
    labelElement.textContent = label;
    if (hint != null) {
        const hintElement = document.createElement('small');
        hintElement.textContent = hint;
        labelElement.append(hintElement);
    }

    const control = document.createElement('div');
    control.className = 'PanelPopupControl';
    row.append(labelElement, control);
    body.append(row);
    return control;
}

//Free text line, e.g. a description or an error
export function AddPopupText(body, className = '') {
    const text = document.createElement('p');
    text.className = 'PanelPopupText ' + className;
    body.append(text);
    return text;
}
