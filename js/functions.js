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
function updateSearchList(input, list) {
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
        if (txtValue.toUpperCase().indexOf(filter) > -1) {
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

function GetNextLevelXP(currentLevel) {
    return currentLevel * 1000;
}

function LimitStringLength(stringText, stringLength = 45) {
    if (stringText.length > stringLength) {
        console.log("Too long: " + stringText);
        NegativeAlert("The text you entered was too long and has been shortened.");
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

function ConfirmWindowPopup(textToDisplay, confirmedFunction) {
    Swal.fire({
        title: "Are you sure?",
        text: textToDisplay,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes"
    }).then((result) => {

        if (result.isConfirmed)
            confirmedFunction();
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

/*
function getColor(value) {
    value = Math.max(0, Math.min(100, value)) / 100; // Normalize to 0–1

    const startColor = { r: 43, g: 174, b: 43 };
    const endColor = { r: 238, g: 35, b: 35 };

    const r = Math.round(startColor.r + (endColor.r - startColor.r) * value);
    const g = Math.round(startColor.g + (endColor.g - startColor.g) * value);
    const b = Math.round(startColor.b + (endColor.b - startColor.b) * value);

    return `rgb(${r}, ${g}, ${b})`;
}
    */

function CheckIfNumber(input) {
    input = input.trim();
    return (/^\d+$/.test(input));
}

function CheckIfDiceInput(input) {
    input = input.trim();

    // 2. Check if it's a valid dice expression: NdM, NdM+X, or NdM-X
    return (input.match(/^(\d+)d(\d+)([+-]\d+)?$/i));
}

function FormatDictionaryToReadable(listToFormat) {
    var returnVal = "";
    var current = 0;
    for (const [key, value] of Object.entries(listToFormat)) {
        returnVal += value == 1 ? ("a " + key) : (value + " " + key + "s");
        if (current < Object.entries(listToFormat).length - 2)
            returnVal += ", ";
        else if (current < Object.entries(listToFormat).length - 1)
            returnVal += " and ";
        current++;
    }
    return returnVal == "" ? "none" : returnVal;
}

function FormatListToReadable(listToFormat) {
    var returnText = "";
    for (let index = 0; index < listToFormat.length; index++) {
        returnText += listToFormat[index];
        if (index < listToFormat.length - 2)
            returnText += ", ";
        else if (index < listToFormat.length - 1)
            returnText += " and ";
    }
    return returnText;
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

function reorderItemList(itemList, oldIndex, newIndex) {

    const entries = Object.entries(itemList).sort((a, b) => a[1].Index - b[1].Index);
    const [movedItem] = entries.splice(oldIndex, 1);
    entries.splice(newIndex, 0, movedItem);
    entries.forEach(([key, value], idx) => {
        value.Index = idx;
    });
    const reorderedItemList = Object.fromEntries(entries);
    return reorderedItemList;
}