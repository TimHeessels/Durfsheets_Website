import { SafeParseInt } from './helpers.js?v=77';


//Search update
export function updateSearchList(input, list, categoryListToCheck) {
    // Declare variables
    var input, filter, ul, li, a, i, txtValue;
    input = document.getElementById(input);
    filter = input.value.toUpperCase();
    ul = document.getElementById(list);
    li = ul.getElementsByTagName('li');

    // Loop through all list items, and hide those who don't match the search query
    for (i = 0; i < li.length; i++) {
        a = li[i].getElementsByTagName("a")[0];
        txtValue = a.textContent || a.innerText;

        var canDisplay = true;
        if (categoryListToCheck != null)
            canDisplay = categoryListToCheck.includes(li[i].dataset.presetcategory) || categoryListToCheck.includes("all");

        console.log("canDisplay: "+canDisplay);
        if (txtValue.toUpperCase().indexOf(filter) > -1 && canDisplay) {
            li[i].style.display = "";
        } else {
            li[i].style.display = "none";
        }
    }
}

const MAX_AMOUNT = 999999;

function stepAmount(element, step, event) {
    event?.preventDefault();
    let el = document.querySelector(`[id="${element}"]`);
    if (el == null)
        return;
    const stepped = SafeParseInt(el.value, 0, MAX_AMOUNT) + step;
    el.value = Math.min(Math.max(stepped, 0), MAX_AMOUNT);
    el.dispatchEvent(new Event('input', { bubbles: true }))
}

export function inc(element, event) {
    stepAmount(element, 1, event);
}

export function dec(element, event) {
    stepAmount(element, -1, event);
}

//Element builders
export function CreateElement(tag, className = '', text = null) {
    const element = document.createElement(tag);
    if (className)
        element.className = className;
    if (text != null)
        element.textContent = text;
    return element;
}

export function CreateIcon(iconClass) {
    const icon = CreateElement('i', iconClass);
    icon.setAttribute('aria-hidden', 'true');
    return icon;
}

export function CreateIconText(iconClass, text, className = '') {
    const element = CreateElement('span', className);
    element.append(CreateIcon(iconClass), ' ' + text);
    return element;
}
