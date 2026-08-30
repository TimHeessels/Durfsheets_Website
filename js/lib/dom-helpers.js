// DOM helpers that are invoked from inline handler attributes in index.html.
//
// IMPORTANT: `inc` and `dec` rely on the implicit global `event` (window.event),
// which only exists inside a classic inline handler. They are bridged onto
// `window` in js/main.js and must NOT be called from module code, where
// strict mode would make the bare `event` reference throw.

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

export function inc(element) {
    event.preventDefault();
    let el = document.querySelector(`[id="${element}"]`);
    el.value = SafeParseInt(el.value, -999999, 999999) + 1;
    el.dispatchEvent(new Event('input', { bubbles: true }))
}

export function dec(element) {
    event.preventDefault();
    let el = document.querySelector(`[id="${element}"]`);
    el.value = SafeParseInt(el.value, -999999, 999999) - 1;
    el.dispatchEvent(new Event('input', { bubbles: true }))
}
