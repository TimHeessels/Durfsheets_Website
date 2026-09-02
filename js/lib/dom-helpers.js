// DOM helpers that are invoked from inline handler attributes in index.html.
//
// `inc` and `dec` take the event as an explicit second argument. They used to read
// the implicit global `event` (window.event), which only exists inside a classic
// inline handler and is not reliably resolvable from this module's strict-mode
// scope. Passing it in means they are safe to call from module code too.
// They are bridged onto `window` in js/main.js so the inline attributes can see them.

import { SafeParseInt } from './helpers.js';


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

// Every field these drive is a non-negative quantity (damage, XP, gold, armour, levels),
// so the value is clamped to 0..MAX_AMOUNT. Parsing must NOT use the clamp as the fallback:
// SafeParseInt returns its minClamp for an empty or unparsable field, so the old
// SafeParseInt(el.value, -999999, 999999) + 1 turned an empty box into -999998 on the
// first press. Parse from 0 instead, then clamp the result of the step.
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
