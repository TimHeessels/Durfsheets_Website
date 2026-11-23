import { SafeParseInt } from './helpers.js?v=54';

//Standard value entry controls

//Number stepper: [-] [value] [+]
//With 'options' it steps through the list and the value box is read-only.
//'isActive' decides when the value box is highlighted (defaults to value > min).
//'bigSteps' (e.g. [10, 100]) adds extra -/+ buttons for larger jumps, 'wide' widens the value box.
//'live' reports typed values on every keystroke instead of on blur.
export function CreateStepper(container, { min = 0, max = 99, value = min, onChange = null, options = null, format = null, isActive = null, bigSteps = [], wide = false, live = false } = {}) {
    container.classList.add('ValueStepper');
    container.classList.toggle('isWide', wide);
    container.innerHTML = '';

    function CreateStepButton(step) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = Math.abs(step) == 1 ? (step < 0 ? '−' : '+') : (step < 0 ? '−' : '+') + Math.abs(step);
        button.classList.toggle('isBigStep', Math.abs(step) != 1);
        button.addEventListener('click', () => SetIndex(currentIndex + step, true));
        return { step: step, button: button };
    }

    const sortedBigSteps = [...bigSteps].sort((a, b) => b - a);
    const stepButtons = [
        ...sortedBigSteps.map(step => CreateStepButton(-step)),
        CreateStepButton(-1)
    ];
    const input = document.createElement('input');
    input.type = (options || format) ? 'text' : 'number'; //Formatted values like '+2' are not valid number input
    input.inputMode = 'numeric';
    input.readOnly = options != null;
    stepButtons.forEach(stepButton => container.append(stepButton.button));
    container.append(input);
    const plusButtons = [CreateStepButton(1), ...sortedBigSteps.reverse().map(step => CreateStepButton(step))];
    plusButtons.forEach(stepButton => container.append(stepButton.button));
    stepButtons.push(...plusButtons);

    if (options) {
        min = 0;
        max = options.length - 1;
    }

    var currentIndex = 0;

    function Clamp(newValue) {
        return SafeParseInt(newValue, min, max);
    }
    function GetValue() {
        return options ? options[currentIndex] : currentIndex;
    }
    function Render() {
        var shownValue = GetValue();
        input.value = format ? format(shownValue) : shownValue;
        RenderState();
    }
    function RenderState() {
        stepButtons.forEach(stepButton => {
            stepButton.button.disabled = stepButton.step < 0 ? currentIndex <= min : currentIndex >= max;
        });
        input.classList.toggle('isActive', isActive ? isActive(GetValue()) : currentIndex > min);
    }
    function SetIndex(newIndex, notify) {
        var clamped = Clamp(newIndex);
        var changed = clamped != currentIndex;
        currentIndex = clamped;
        Render();
        if (notify && changed && onChange)
            onChange(GetValue());
    }

    if (!options) {
        input.min = min;
        input.max = max;
        input.addEventListener('focus', () => input.select());
        //Invalid or empty input keeps the current value
        input.addEventListener('change', () => isNaN(parseInt(input.value, 10)) ? Render() : SetIndex(input.value, true));
        input.addEventListener('blur', () => Render());
        if (live)
            input.addEventListener('input', () => {
                if (isNaN(parseInt(input.value, 10)))
                    return;
                var clamped = Clamp(input.value);
                if (clamped == currentIndex)
                    return;
                currentIndex = clamped;
                RenderState();
                if (onChange)
                    onChange(GetValue());
            });
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                input.blur();
            }
        });
    }

    function SetValue(newValue) {
        if (options) {
            var index = options.indexOf(newValue);
            SetIndex(index < 0 ? 0 : index, false);
        }
        else
            SetIndex(newValue, false);
    }
    SetValue(value);

    //Change the range at runtime, the current value is clamped into it
    function SetLimits(newMin, newMax) {
        min = newMin;
        max = Math.max(newMin, newMax);
        input.min = min;
        input.max = max;
        SetIndex(currentIndex, false);
    }

    return { setValue: SetValue, getValue: GetValue, setLimits: SetLimits };
}

//Bool toggle: [NO] [YES]
export function CreateToggle(container, { value = false, onChange = null, yesLabel = 'Yes', noLabel = 'No' } = {}) {
    var segmented = CreateSegmented(container, {
        options: [{ value: false, label: noLabel }, { value: true, label: yesLabel }],
        value: value,
        onChange: onChange
    });
    container.classList.add('ValueToggle');
    return segmented;
}

//Single choice segmented control: [A] [B] [C]
//options: [{ value, label, detail }], 'detail' is an optional second line under the label
//'deselectable' lets a click on the selected option clear it, reporting null
export function CreateSegmented(container, { options = [], value = options[0]?.value, onChange = null, deselectable = false } = {}) {
    container.classList.add('ValueSegmented');
    container.innerHTML = '';

    const buttons = options.map(option => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option.label;
        if (option.detail != null) {
            const detail = document.createElement('span');
            detail.textContent = option.detail;
            button.append(detail);
        }
        button.disabled = !!option.disabled;
        button.addEventListener('click', () => SetValue(deselectable && option.value === currentValue ? null : option.value, true));
        container.append(button);
        return { value: option.value, button: button };
    });

    var currentValue = null;
    function SetValue(newValue, notify = false) {
        var changed = newValue !== currentValue;
        currentValue = newValue;
        buttons.forEach(entry => entry.button.setAttribute('aria-pressed', entry.value === currentValue));
        if (notify && changed && onChange)
            onChange(currentValue);
    }
    SetValue(value);

    return { setValue: (newValue) => SetValue(newValue), getValue: () => currentValue };
}
