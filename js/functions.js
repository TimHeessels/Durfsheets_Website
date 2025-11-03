function distributeAmount(totalAmount, shares) {
    const totalShares = shares.reduce((sum, share) => sum + share, 0);

    if (totalShares === 0) {
        return new Array(shares.length).fill(0);
    }

    // Calculate the raw amount for each share
    let rawDistribution = shares.map(share => (totalAmount * share) / totalShares);

    // Round down to integers and keep track of the decimal remainders
    let intDistribution = rawDistribution.map(amount => Math.floor(amount));
    let remainders = rawDistribution.map((amount, i) => amount - intDistribution[i]);

    // Calculate how much we have left due to rounding down
    let distributed = intDistribution.reduce((sum, amt) => sum + amt, 0);
    let remainder = totalAmount - distributed;

    // Distribute the remaining amount to the players with the highest remainders
    let indices = remainders.map((r, i) => ({ index: i, remainder: r }))
        .sort((a, b) => b.remainder - a.remainder);

    for (let i = 0; i < remainder; i++) {
        intDistribution[indices[i].index] += 1;
    }

    return intDistribution;
}

//Search update
function updateSearchList(input, list, categoryListToCheck) {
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

function inc(element) {
    event.preventDefault();
    let el = document.querySelector(`[id="${element}"]`);
    el.value = SafeParseInt(el.value, -999999, 999999) + 1;
    el.dispatchEvent(new Event('input', { bubbles: true }))
}
function dec(element) {
    event.preventDefault();
    let el = document.querySelector(`[id="${element}"]`);
    el.value = SafeParseInt(el.value, -999999, 999999) - 1;
    el.dispatchEvent(new Event('input', { bubbles: true }))
}

function GetUniqueID() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 12).padStart(12, 0);
}

function SafeParseInt(value, minClamp = 0, maxClamp = 99999999) {
    if (value === null || value === '') {
        return minClamp;
    }

    const parsed = parseInt(value, 10);
    var returnValue = isNaN(parsed) ? minClamp : parsed;
    returnValue = Math.min(Math.max(returnValue, minClamp), maxClamp);
    return returnValue;
}

function SafeParseBool(value, defaultValue = false) {
    if (value === null || value === '') {
        return defaultValue;
    }

    if (typeof value === 'boolean') {
        return value;
    }

    if (typeof value === 'string') {
        const lower = value.trim().toLowerCase();
        if (lower === 'true') return true;
        if (lower === 'false') return false;
    }

    return defaultValue;
}

function LimitStringLength(stringText, stringLength = 45) {
    if (stringText.length > stringLength) {
        NegativeAlert(i18next.t('popups.text_too_long_corrected_error'));
        return stringText.substring(0, stringLength);
    }
    return stringText;
}

function downloadJSON(data, filename) {
    const blob = new Blob([data], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link); // Clean up
    URL.revokeObjectURL(link.href); // Free memory
}

function ConfirmWindowPopup(textToDisplay, confirmedFunction, deniedAction = null) {
    Swal.fire({
        text: textToDisplay,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: i18next.t('short_words.yes')
    }).then((result) => {

        if (result.isConfirmed)
            confirmedFunction();
        else
            if (deniedAction != null)
                deniedAction();
    });
}

function NegativeAlert(alertText, title) {
    Swal.fire({
        title: title,
        text: alertText,
        icon: 'error',
        confirmButtonText: 'Got it'
    })
}

function LogUpdateToast(toastText) {
    Toastify({
        text: toastText,
        duration: 10000,
        //destination: "https://github.com/apvarun/toastify-js",
        //newWindow: true,
        //close: true,
        gravity: "top", // `top` or `bottom`
        position: "right", // `left`, `center` or `right`
        stopOnFocus: true, // Prevents dismissing of toast on hover
        style: {
            background: "linear-gradient(to right, #00b09b, #96c93d)",
        }//,
        //onClick: function(){} // Callback after click
    }).showToast();
}

function CheckIfNumber(input) {
    input = String(input).trim();
    return (/^\d+$/.test(input));
}

function CheckIfDiceInput(input) {
    if (CheckIfNumber(input))
        return false;

    input = input.trim();

    console.log("check " + input);

    // Match expressions like '1d6', '2d8', '+3', '-5'
    const tokenPattern = /([+-]?)(\d+d\d+|\d+)/gi;

    // Ensure the full input is made of valid tokens with no extra characters
    const matches = input.match(tokenPattern);
    const totalLength = matches ? matches.map(m => m.trim()).join('') : '';

    return matches && totalLength === input.replace(/\s+/g, '');
}

function FormatDictionaryToReadable(listToFormat) {
    const items = [];
    for (const [key, value] of Object.entries(listToFormat)) {
        items.push(i18next.t('item_plural_description', { count: value, key }));
    }
    if (items.length === 0) return i18next.t('short_words.none'); // fallback for empty list
    const formatter = new Intl.ListFormat(i18next.language, {
        style: 'long',
        type: 'conjunction'
    });
    return formatter.format(items);
}

function FormatListToReadable(listToFormat) {
    const formatter = new Intl.ListFormat(i18next.language, {
        style: 'long',
        type: 'conjunction'
    });
    return formatter.format(listToFormat);
}

function formatTimestamp(unixTimestamp) {
    // Convert to milliseconds
    const date = new Date(unixTimestamp);

    // Example: "Mon, Sep 23, 2025, 14:35"
    return date.toLocaleString("en-GB", { // en-GB defaults to 24h
        weekday: "short",   // "Wed"
        day: "numeric",     // "24"
        month: "short",     // "Sep"
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}

function generateDistinctColors(count) {
    const colors = [];
    const saturation = 70; // percent
    const lightness = 50; // percent

    for (let i = 0; i < count; i++) {
        const hue = Math.floor((360 / count) * i + Math.random() * (360 / count));
        const color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        colors.push(hslToHex(hue, saturation, lightness));
    }

    return colors;
}

function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;

    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else[r, g, b] = [c, 0, x];

    const toHex = n => Math.round((n + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

//TODO: Reorder with respect to inventory type
function reorderItemList(itemList, oldIndex, newIndex, inventoryType) {
    const targetType = inventoryType ?? 'backpack';

    // Filter only items matching the given (or default) InventoryType
    const group = Object.entries(itemList)
        .filter(([_, v]) => (v.InventoryType ?? 'backpack') === targetType)
        .sort((a, b) => (a[1].Index ?? Infinity) - (b[1].Index ?? Infinity));

    const len = group.length;
    if (len === 0 || oldIndex === newIndex) return itemList;
    if (oldIndex < 0 || oldIndex >= len || newIndex < 0 || newIndex >= len) {
        console.warn(`reorderItemList: index out of range (len=${len}, old=${oldIndex}, new=${newIndex})`);
        return itemList;
    }

    // Reorder within the filtered group
    const [moved] = group.splice(oldIndex, 1);
    group.splice(newIndex, 0, moved);

    // Update only the relevant items in itemList
    group.forEach(([key, value], idx) => {
        value.Index = idx;
        itemList[key] = value;
    });

    return { ...itemList };
}


function isValidInt(input) {
    input = input.trim();
    // Check: plain number (integer or decimal, positive or negative)
    if (/^-?\d+(\.\d+)?$/.test(input)) {
        return true;
    }
}

function isValidDice(input) {
    input = input.trim();
    // Check: dice expression in form number-d-number (e.g. 1d6, 2d8)
    return /^\d+d\d+$/.test(input);
}

function convertToPredetermined(rollStr) {
    // Match things like:
    // 1d6, 2w10, 3test8, 4roll, 5dice (no sides)
    const diceRegex = /(\d+)\s*([a-zA-Z]+)\s*(\d+)?/g;
    const predetermined = [];
    let match;

    rollStr = sanitizeDiceString(rollStr);
    console.log("rollStr: " + rollStr);
    if (rollStr == "") return "";

    while ((match = diceRegex.exec(rollStr)) !== null) {
        const [, countStr, sep, sidesStr] = match;
        const count = parseInt(countStr);
        const sides = sidesStr ? parseInt(sidesStr) : null;

        // If no sides given, we can decide what to do
        // Here we default to 6-sided dice
        const effectiveSides = sides || 6;

        for (let i = 0; i < count; i++) {
            predetermined.push(Math.floor(Math.random() * effectiveSides) + 1);
        }
    }

    const baseRoll = rollStr.replace(/\s/g, '').split(/@/)[0];
    return `${baseRoll}@${predetermined.join(',')}`;
}

function sanitizeDiceString(input) {
    const allowed = [4, 6, 8, 10, 12, 20, 100];
    return input.replace(/(\d+)d(\d+)/gi, (match, count, sides) => {
        sides = parseInt(sides, 10);
        count = parseInt(count, 10);

        if (!allowed.includes(sides)) {
            console.warn(`Unsupported die: d${sides}, skipping`);
            return ""; // or "0d6" to do nothing
        }
        return `${count}d${sides}`;
    });
}