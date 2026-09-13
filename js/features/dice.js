import DiceBox from '../vendor/dice-box-threejs.es.js?v=29';
import { NegativeAlert, convertToPredetermined, sleep } from '../lib/helpers.js?v=29';
import { ref, set, remove } from '../core/firebase.js?v=29';
import { fb, session } from '../core/state.js?v=29';
import { getDiceTheme, DEFAULT_DICE_THEME } from '../core/dice-themes.js?v=29';

//Link: https://deepwiki.com/3d-dice/dice-box-threejs/7-advanced-usage
var diceBox = null;
var miniDiceBox = null;
window.onload = async function () {
    diceBox = new DiceBox("#dice-box", {
        offscreen: true,
        sounds: true,
        strength: 2,
        baseScale: 70,
        assetPath: './assets/dice-box/' // include the trailing backslash
    });
    miniDiceBox = new DiceBox("#mini-dice-box", {
        sounds: true,
        strength: 2,
        baseScale: 70,
        assetPath: './assets/dice-box/' // include the trailing backslash
    });
    await diceBox.initialize();
    await miniDiceBox.initialize();
}


async function ApplyDiceTheme(box, theme) {
    if (theme == null || theme === DEFAULT_DICE_THEME)
        return;
    await box.updateConfig({ theme_customColorset: getDiceTheme(theme) });
}

export async function RollMiniDice(predeterminedRoll, explain, theme = null) {

    document.getElementById('MiniDiceRollPanel').style.opacity = "1";
    document.getElementById('MiniDiceRollPanel').style.pointerEvents = "unset";
    document.getElementById('MiniRollReason').innerHTML = explain;
    await sleep(200);

    await ApplyDiceTheme(miniDiceBox, theme);
    miniDiceBox.roll(predeterminedRoll);
    miniDiceBox.onRollComplete = (rollResult) => {
        setTimeout(() => {
            document.getElementById('MiniDiceRollPanel').style.opacity = "0";
            document.getElementById('MiniDiceRollPanel').style.pointerEvents = "none";
        }, "500");
    };
}

export async function RollDice(diceToRoll, logReason, onRollCompleteCallback, theme = null) {

    console.log("diceToRoll: " + diceToRoll);
    var predetermined = convertToPredetermined(diceToRoll);

    console.log("predetermined: " + predetermined);
    if (!predetermined.includes("d") || !/[1-9]\d*[a-z]+\d*/i.test(predetermined)) {
        NegativeAlert(i18next.t('popups.unsuportedDice'));
        onRollCompleteCallback(null);
        return;
    }

    //Reset all buttons
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").onclick = null;
    document.getElementById("deathSaveXPTriggerButton").style.display = "none";
    document.getElementById("relaxDiceRerollButton").style.display = "none";
    document.getElementById("pushForStressButton").style.display = "none";
    document.getElementById("addBuffButton").style.display = "none";
    document.getElementById("addBreakButton").style.display = "none";

    //Reset all result text
    document.getElementById('skillCheckSucceedDiv').style.display = "none";

    //Reset panel
    document.getElementById('DiceBoxBackground').style.opacity = "1";
    document.getElementById('DiceBoxBackground').style.pointerEvents = "unset";

    var currentDiceRollData = [];
    currentDiceRollData['UID'] = session.user.uid;
    currentDiceRollData['Reason'] = logReason;
    currentDiceRollData['DiceToRoll'] = predetermined;
    currentDiceRollData['Theme'] = theme != null ? theme : DEFAULT_DICE_THEME;


    set(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'), currentDiceRollData);
    await sleep(400);
    remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'));

    await ApplyDiceTheme(diceBox, theme);
    diceBox.roll(predetermined);
    diceBox.onRollComplete = (rollResult) => {
        console.log(rollResult);
        setTimeout(() => {
            document.getElementById("acceptAndCloseDiceRollButton").style.display = "flex";
            onRollCompleteCallback(rollResult);
        }, "500");
    };
}

export async function AddDice(diceToRoll, logReason, theme = null) {

    var predetermined = convertToPredetermined(diceToRoll);

    if (!predetermined.includes("d")) {
        NegativeAlert(i18next.t('popups.unsuportedDice'));
        return null;
    }

    //Reset all buttons
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").onclick = null;
    document.getElementById("deathSaveXPTriggerButton").style.display = "none";
    document.getElementById("relaxDiceRerollButton").style.display = "none";
    document.getElementById("pushForStressButton").style.display = "none";
    document.getElementById("addBuffButton").style.display = "none";
    document.getElementById("addBreakButton").style.display = "none";

    var currentDiceRollData = [];
    currentDiceRollData['UID'] = session.user.uid;
    currentDiceRollData['Reason'] = logReason;
    currentDiceRollData['DiceToRoll'] = predetermined;
    currentDiceRollData['Theme'] = theme != null ? theme : DEFAULT_DICE_THEME;

    set(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'), currentDiceRollData);
    await sleep(400);
    remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'));

    await ApplyDiceTheme(diceBox, theme);
    var addedDice = await diceBox.add(predetermined);
    await sleep(500);

    return addedDice;
}

export async function RemoveDiceFromBox(diceIndexes) {
    if (diceIndexes.length == 0)
        return;

    await diceBox.remove(diceIndexes);
    await sleep(200);
}
