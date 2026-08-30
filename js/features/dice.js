// 3D dice rolling for DurfSheets (dice-box-threejs).
//
// Owns the two DiceBox instances and every roll that puts dice on the table.
// Rolls are mirrored to Firebase under Parties/<id>/ActiveDiceRoll so other
// players see them, then removed again once the throw has started.
//
// RerollSkillCheck lives in app.js, not here: it belongs to the skill-check
// feature (it calls SkillCheckStart and CountHardStress) and only happens to be
// triggered from AddDice's reroll button. It is injected via
// setSkillCheckRerollHandler() so this module does not depend on skill-check.
import DiceBox from '../vendor/dice-box-threejs.es.js?v=20';
import { NegativeAlert, convertToPredetermined, sleep } from '../lib/helpers.js?v=20';
import { ref, set, remove } from '../core/firebase.js?v=20';
import { fb, session } from '../core/state.js?v=20';
import { getDiceTheme, DEFAULT_DICE_THEME } from '../core/dice-themes.js?v=20';

let skillCheckRerollHandler = null;

/** Register what the reroll button should do once a skill check is in progress. */
export function setSkillCheckRerollHandler(handler) {
    skillCheckRerollHandler = handler;
}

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


/**
 * Apply an optional colour theme to a box before rolling.
 *
 * Themes restyle dice (colour, texture, material) but never change their faces -
 * custom faces come from a custom die TYPE in the notation, e.g. "3lightdice".
 * See core/dice-themes.js for both mechanisms.
 */
async function ApplyDiceTheme(box, theme) {
    //No theme means leave the box exactly as configured. Applying the default
    //colorset here instead would restyle every untinted roll, so don't.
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
    //Reject anything that will not put dice on the table. The count must be a
    //positive number followed by a die type: that covers plain "3d6" and the
    //custom types registered in the dice-box bundle, such as "3lightdice", while
    //still catching "0lightdice" and "NaNd6" - those parse but produce no dice and
    //would leave callers dereferencing an empty rollResult.sets.
    if (!predetermined.includes("d") || !/[1-9]\d*[a-z]+\d*/i.test(predetermined)) {
        NegativeAlert(i18next.t('popups.unsuportedDice'));
        onRollCompleteCallback(null);
        return;
    }

    //Reset all buttons
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").style.display = "none";
    document.getElementById("rerollDiceButton").style.display = "none";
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
    //Mirrored so other players' mini dice use the same theme.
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
            document.getElementById("rerollDiceButton").style.display = "flex";
            document.getElementById("rerollDiceButton").onclick = function () { RollDice(diceToRoll, logReason, onRollCompleteCallback, theme); };
            onRollCompleteCallback(rollResult);
        }, "500");
    };
}

//Adds extra dice to the roll that is already on the table, leaving the dice that are
//already there untouched. Resolves with ONLY the newly added dice, each carrying the
//'id' the dice box gave it so it can be removed again later.
export async function AddDice(diceToRoll, logReason, theme = null) {

    var predetermined = convertToPredetermined(diceToRoll);

    if (!predetermined.includes("d")) {
        NegativeAlert(i18next.t('popups.unsuportedDice'));
        return null;
    }

    //Reset all buttons
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("acceptAndCloseDiceRollButton").style.display = "none";
    document.getElementById("rerollDiceButton").style.display = "none";
    document.getElementById("deathSaveXPTriggerButton").style.display = "none";
    document.getElementById("relaxDiceRerollButton").style.display = "none";
    document.getElementById("pushForStressButton").style.display = "none";
    document.getElementById("addBuffButton").style.display = "none";
    document.getElementById("addBreakButton").style.display = "none";

    var currentDiceRollData = [];
    currentDiceRollData['UID'] = session.user.uid;
    currentDiceRollData['Reason'] = logReason;
    currentDiceRollData['DiceToRoll'] = predetermined;
    //Mirrored so other players' mini dice use the same theme.
    currentDiceRollData['Theme'] = theme != null ? theme : DEFAULT_DICE_THEME;

    set(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'), currentDiceRollData);
    await sleep(400);
    remove(ref(fb.db, 'Parties/' + session.currentPartyID + '/ActiveDiceRoll'));

    //add() keeps the dice already in the box and only throws the new ones.
    await ApplyDiceTheme(diceBox, theme);
    var addedDice = await diceBox.add(predetermined);
    await sleep(500);

    document.getElementById("acceptAndCloseDiceRollButton").style.display = "flex";

    //Rerolling has to restart the whole check: the frozen dice and the added ones are one
    //pool now, so there is no single notation left for RollDice to throw again.
    document.getElementById("rerollDiceButton").style.display = "flex";
    document.getElementById("rerollDiceButton").onclick = function () { if (skillCheckRerollHandler) skillCheckRerollHandler(); };

    return addedDice;
}

//Takes dice back off the table without touching the ones that stay. diceIndexes are indexes
//into the dice box's own list, which is the order the dice were added in.
export async function RemoveDiceFromBox(diceIndexes) {
    if (diceIndexes.length == 0)
        return;

    await diceBox.remove(diceIndexes);
    await sleep(200);
}
