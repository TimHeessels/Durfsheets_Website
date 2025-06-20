//Version numbering
var applicationVersion = 9;
var patchNotes = [];
patchNotes[1] = "Better share system: Hirelings can get half shares, players can turn in treasure they wish to sell, enemies and treasure XP and Gold get calculated automatically at the end of the session.<br><br>Notification in tabs: Get updated when something happens and you're not on the durfsheets tab<br><br>Better notes: You can now add bold/italic and smileys etc to your notes.<br><br>New character options: You can now select a starting weapon for players or hireling type for hirelings.<br><br>Spellbook generation: Magic-user hirelings start with a spellbook that's generated automatically<br><br>Uploading character image: You can now upload images directly from your computer instead of an URL.";
patchNotes[2] = "Upload image system updated: Better handling for uploaded images and deletion of files.<br><br>Option to change username and party name from overview.<br><br>Dice rolls get announced at start of roll.<br><br>Removed user active/inactive notificiations as they weren't really useful.<br><br>Rolling combat order is now visual with dice and anyone can roll.<br><br>Light dice calculation no longer takes hirelings into account and is now correctly reporting how much light is needed for dim light.";
patchNotes[3] = "Away or dead players don't count for the total light dice needed for bright light.<br><br>Notification when players are in bright light or no light at all instead of rolling for combat order when pressing the button.<br><br>Magical items now look more magical.<br><br>'Broken' items are now called 'Worn' items, reduce damage to 1 but can still be equipped.<br><br>Added a button on the party overview and in the light dice toolkit to roll for all active characters light dice in the party at once.";
patchNotes[4] = "Taxes now cost 30 instead of 50 x hd. Spell research is now 600 instead of 1000 per spell level. Carousing is now (1d6 + HD) * 100gp instead of 1d6 * HD + 100gp.<br><br>Dead people don't show up in rewards menu for GM.<br><br>Option to add permanent light to items that don't get rolled for light dice checks and never go out. Useful for glowing swords and the like.<br><br>Items can now be toggled if they are magical (gives the text a colorful effect).<br><br>You can now enter dice connotations when dealing damage to enemies (1d6, 2d20 etc)";
patchNotes[5] = "Fixed bug: Trading items to other characters could only be done if the other player had 10 or less items, regardless of their actual inventory size.<br><br>Character images get optimized and made to fit within square on upload.<br><br>Log list is now 5 items long by default with an option to expand.<br><br>GM can now enter a session recap text at the end of sessions to keep track of what happened last sessions. (They can be found just below the log-list)";
patchNotes[6] = "<br>Relaxing option added: Reroll when you would die.<br><br>Note: Firefox seems to have beef with firebase since the latest update and may take long to load (once in a party it seems to work normally).";
patchNotes[7] = "Added 100 random (hireling) names from the manual, new characters start with a random name which can be changed if needed. Hirelings also get generated with a background and quick.<br><br>Instead of a checkbox that was hard to spot, a popup now appears when adding items. This more clearly asks if you wish to purchase the item. As a bonus, you can now also buy/add multiple items at once and even use up a supply in your inventory (by way of changing a supply into a common item).<br><br>Fixed bug: Creating new characters that are not players start with 0 gold.<br><br>Added option to duplicate existing item.<br><br>Added option to duplicate existing item.<br><br>Firefox or firebase seem to have fixed the websocket bug for now.";
patchNotes[8] = "Traits button removed from toolbar. Can now pick from the list of traits when editing trait.<br><br> Added more styling to selection of characters on end session screen for GM.<br><br>Design change for character button indications.<br><br>Added icons to show which user is active on what character, also changed 'Users active' to have icons instead of text.<br><br>Added an alert when there are somehow more items added than character has space for.<br><br>Fixed: Stats could not be set to 0.<br><br>Lowered the threshold when the site takes on mobile style from 1200 to 900px to accommodate smaller (laptop)screens.<br><br>Updated skillcheck icons<br><br>Added damage reduction stat to items (Reduces damage by X when taking damage) Useful for shields.<br><br>Enemies in game master tool now use same styling as items for their stats and have a note panel for attacks and abilities. Added option to set the 'Dead' state manually. Added damage reduction stat (useful is enemy has a shield that reduces damage). Enemies now get added to the 'defeated enemies' list only when removed/purged instead of when they die.<br><br>Fixed: HD drain didn't restore on full rest.<br><br>Taxes is now called 'taxes and lifestyle expenses'<br><br>Cleaned up some CSS styling (especially for mobile)";
patchNotes[9] = "Revamped inventory system. All blocks are now the same size and you can drag items to rearange the order. Identical items get grouped together for clearity (example: 5x torch).<br><br> Added toggles to 'take damage' to ignore armor and or shields and removed the 'direct damage' button.<br><br>'Take Damage' toolkit tab is now 'Negative effects' and now houses the 'Take stress' button. <br><br>Added stress button after will roll (so you can easily add stress after casting spells). <br><br>Changed layout for giving items/gold to other characters (split per type and more clear). <br><br> Image uploading changed to host on Imgur.";
document.getElementById("CreditsDurfVersion").innerHTML = "Durf sheets version " + applicationVersion + '<a href="#" id="changeLogView">(See changelog)</a>';

for (const [key, value] of Object.entries(patchNotes).reverse()) {
    var isCurrent = (applicationVersion == key) ? "[Current version]" : "";
    document.getElementById("ScrollContent").innerHTML += "<h3>V" + key + isCurrent + "</h3><p>" + value + "</p><br><br>";
};

const overlay = document.getElementById('overlay');
const openBtn = document.getElementById('changeLogView');
const closeBtn = document.querySelector('.close-button');

openBtn.addEventListener('click', (e) => {
    e.preventDefault();
    overlay.style.display = 'block';
});

closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    overlay.style.display = 'none';
});

import DiceBox from '/dist/dice-box.es.min.js'
var diceBox = null;
window.onload = function () {

    diceBox = new DiceBox({
        offscreen: true,
        container: "#dice-box",
        assetPath: '/assets/dice-box/' // include the trailing backslash
    });
    diceBox.init();
}

function RollDice(diceToRoll, reason, logReason, callback, addToExistingRoll = false) {

    AddToLog(logReason);
    document.getElementById('DiceBoxBackground').style.opacity = "1";
    document.getElementById('DiceBoxBackground').style.pointerEvents = "unset";
    document.getElementById('RollReason').innerHTML = reason;

    if (addToExistingRoll) {
        diceBox.add(diceToRoll).then(rollResult => {
            setTimeout(() => {
                callback(rollResult);
                document.getElementById('DiceBoxBackground').style.opacity = "0";
                document.getElementById('DiceBoxBackground').style.pointerEvents = "none";
            }, "500");
        });
    }
    else {
        diceBox.roll(diceToRoll);
        diceBox.onRollComplete = (rollResult) => {
            setTimeout(() => {
                document.getElementById('DiceBoxBackground').style.opacity = "0";
                document.getElementById('DiceBoxBackground').style.pointerEvents = "none";
                callback(rollResult);
            }, "500");
        };
    }
}

//VARIABLES
let validParty = false;
let partyOverviewOpen = false;
let selectedCharacter = -1;
let databasePresetItems = null;
let databasePresetEnemies = null;
let databasePresetSpells = null;
let databasePresetCarousing = null;
let databasePresetResearchEvents = null;

let activeEnemies = [];
let activeUserList = [];

let blunderTableList = null;
let databaseCharacterGenerator = null;
let characterButtons = {};
var previousPartyIds = [];


//TOOLTIPS
const characterNameToolTipInstance = tippy('#CharacterNameButton', { content: 'Click to edit the character name', });
const skillTextInstance = tippy('#SkillTitleBox', { content: 'Skill: combined representation of Strength, Dexterity and Willpower.', });
const strTextInstance = tippy('#STRTitleBox', { content: 'Strength: Physical strength and endurance.', });
const dexTextInstance = tippy('#DEXTitleBox', { content: 'Dexterity: Finesse and agility.', });
const wilTextInstance = tippy('#WILTitleBox', { content: 'Willpower: Charisma and mental endurance.', });
const hdTextInstance = tippy('#HDTitleBox', { content: 'Your Hit Dies.', });
const armorTextInstance = tippy('#ArmorTitleBox', { content: 'Your current and max armor.', });
const woundsTextInstance = tippy('#WoundsTitleBox', { content: 'Your wounds.', });
const playerNameToolTipInstance = tippy('#UserNameButton', { content: 'Click to edit the controlling player name', });
const skillToolTipInstance = tippy('#SKILLString', { content: 'Click to directly edit skill', });
const strToolTipInstance = tippy('#STRString', { content: 'Click to directly edit strength', });
const dexToolTipInstance = tippy('#DEXString', { content: 'Click to directly edit dexterity', });
const wilToolTipInstance = tippy('#WILString', { content: 'Click to directly edit willpower', });
const woundsTipInstance = tippy('#WoundsString', { content: 'Click to directly edit wounds', });
const hdTipInstance = tippy('#CurrentHDString', { content: 'Click to directly edit hit dice', });
const armourTipInstance = tippy('#CurrentArmorString', { content: 'Max armor value is based on all equipped items with armor.', });
const lightDiceTipInstance = tippy('#LightDieBox', { content: 'Light dice are based on all equipped items with light dice', });
const xpTipInstance = tippy('#XPBox', { content: 'Click to change your experience', });
const traitsTitleTipInstance = tippy('#traitsTitle', { content: 'Characters can have traits that add small gameplay changes. Click to add a new trait.', });
const spellsTitleTipInstance = tippy('#spellsTitle', { content: 'You can add spells to items. All spells from all items can then be viewed here, grouped per item.', });
const copyPartyIDInstance = tippy('#CopyPartyID', { content: 'Click to copy this party ID.', });
const ChangePartyNameInstance = tippy('#ChangePartyName', { content: 'Click to change party name.', });
const ChangeUserNameInstance = tippy('#ChangeUsername', { content: 'Click to change your username.', });
const ArcaneBlockBoxInstance = tippy('#ArcaneBlockBox', { content: 'How many arcane blocks you have. Tick off when used.', });
const ArcaneStrikesBoxInstance = tippy('#ArcaneStrikesBox', { content: 'How many arcane strikes you have. Tick off when used.', });
const SessionTreasureCollectedTitleInstance = tippy('#SessionTreasureCollectedTitle', { content: 'Players can press the "add to treasure pile" button on items they wish to sell at the end of the session. You can add more by pressing the "Add custom item" button.', });
const SessionEnemiesDefeatedTitleInstance = tippy('#SessionEnemiesDefeatedTitle', { content: 'Defeated enemies during this session appear here. You can add more by pressing the "Add custom enemy" button.', });
const SessionTotalTitleInstance = tippy('#SessionTotalTitle', { content: 'The total gold and XP of both collected treasure and defeated monsters can be viewed here.', });
const RollAllLightDiceInstance = tippy('#RollAllLightDice', { content: 'Click to roll light dice for all active characters holding light sources.', });
const goldBarTipInstance = tippy('#StoredGoldBox', { content: 'This is your stored gold, click to spend/gain your wealth. You can also give to other players.', });

const itemTipInstances = [];


// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-app.js";
import { getDatabase, set, remove, get, ref, push, onValue, onChildAdded, onChildRemoved, off, increment, serverTimestamp, onDisconnect } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-database.js";
import { getAuth, updateProfile, signInWithPopup, GoogleAuthProvider, signOut, deleteUser } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyA1DkZmjDaC2ACPRGYfLoNhhqwHMGH6RMg",
    authDomain: "durfsheets.firebaseapp.com",
    databaseURL: "https://durfsheets-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "durfsheets",
    storageBucket: "durfsheets.firebasestorage.app",
    messagingSenderId: "598898464221",
    appId: "1:598898464221:web:2fdb3af2132fd47b969234",
    measurementId: "G-P8P1N1DSMP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
var user;
let gmNotesChangesRef = null;
let sessionChangesRef = null;
var partyName = "";

document.getElementById("LoginButton").addEventListener("click", function (event) {
    handleSignIn();
});
const handleSignIn = async () => {
    try {
        const result = await signInWithPopup(auth, provider);
        user = result.user;
        document.getElementById('UserNameString').innerHTML = user.displayName;

        console.log("User signed in:", user);
    } catch (error) {
        console.error("Sign-in error:", error);
    }
};

document.getElementById("LogoutButton").addEventListener("click", function (event) {
    handleSignOut();
});
const handleSignOut = async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Sign-out error:", error);
    }
};

document.getElementById("DeleteAccount").addEventListener("click", function (event) {
    ConfirmWindowPopup("Are you sure you wish to delete your account?", function () {
        remove(ref(db, "Users/" + user.uid));
        deleteUser(user).then(() => {
            alert("success, all your personal information has been removed from durfsheets.");
        }).catch((error) => {
            alert("error: " + error);
        });
    });
});

document.getElementById("ChangeUsername").addEventListener("click", async function (event) {

    const { value: url } = await Swal.fire({
        input: "text",
        inputLabel: "Username",
        inputPlaceholder: "Enter your username"
    });
    if (url) {
        if (url.length > 0 && url.length < 100) {
            updateProfile(auth.currentUser, {
                displayName: url
            }).then(() => {
                InformationAlert("Your username name is now " + url, "Name updated", false);
                UserUpdated();
            }).catch((error) => {
                NegativeAlert("Error: " + error, "Couldn't update username");
            });
        }
    }
});

document.querySelectorAll('.LightDiceCheckAll').forEach(button => {
    button.addEventListener('click', async function () {
        var charNames = [];
        for (const [key, value] of Object.entries(uniquePlayersWithLightItems)) {
            charNames.push(value['CharacterName']);
        }
        if (charNames.length < 1) {
            NegativeAlert("No one in the party is carrying light to roll.", "No light");
            return;
        }

        await get(ref(db, 'Parties/' + partyID + '/LDRollActive')).then((snapshot) => {
            var isBlocked = false;
            if (snapshot.exists())
                isBlocked = SafeParseBool(snapshot.val());
            if (isBlocked) {
                NegativeAlert("Someone is already rolling Light Dice for the party.", "Not needed.");
                return;
            }
        });

        ConfirmWindowPopup("Do you wish to roll light dice for " + FormatListToReadable(charNames) + "?", function () {

            set(ref(db, 'Parties/' + partyID + '/LDRollActive'), true);

            //Get all characters with light dice
            var diceList = [];
            var dyingDice = [];
            var anyLightDied = false;
            const themeColors = generateDistinctColors(Object.entries(uniquePlayersWithLightItems).length);
            var count = 0;
            for (const [key, value] of Object.entries(uniquePlayersWithLightItems)) {
                diceList.push({
                    qty: value['DepletableLightDiceActive'],
                    sides: 6,
                    themeColor: themeColors[count] // Optional function to cycle or choose colors
                });
                dyingDice[count] = 0;
                count++;
            }

            RollDice(diceList, "Light dice check for " + FormatListToReadable(charNames) + ".", "Rolling light dice for " + FormatListToReadable(charNames) + ".", async function (rollResult) {
                rollResult.forEach((result) => {
                    result['rolls'].forEach(val => {
                        if (val['value'] == 1) {
                            dyingDice[result.id]++;
                            anyLightDied = true;
                        }
                    })
                });

                var totalResultText = "A light check was made for " + FormatListToReadable(charNames) + ".";
                if (anyLightDied) {
                    count = 0;
                    for (const [characterKey, characterValue] of Object.entries(uniquePlayersWithLightItems)) {

                        //Loop through all this characters items and randomly remove light dice from the items that have light dice and are equipped.

                        await get(ref(db, 'Parties/' + partyID + '/Characters/' + characterKey + "/Items")).then(async (snapshot) => {
                            if (snapshot.exists()) {
                                var newLightDiceTotal = 0;
                                for (const [itemKey, itemValue] of Object.entries(snapshot.val())) {
                                    var itemLightDice = SafeParseInt(itemValue['DepletableLightDice']);
                                    if (itemLightDice <= 0)
                                        continue;
                                    var newLightDiceResult = itemLightDice - dyingDice[count];
                                    if (newLightDiceResult < 0)
                                        newLightDiceResult = 0;
                                    var difference = itemLightDice - newLightDiceResult;
                                    dyingDice[count] -= difference;
                                    newLightDiceTotal += newLightDiceResult;

                                    if (newLightDiceResult == 0)
                                        totalResultText += " " + characterValue['CharacterName'] + "'s " + itemValue['ItemName'] + " went out!";
                                    else if (difference <= 0) {
                                        //totalResultText += " No light dice went out on " + characterValue['CharacterName'] + "'s " + itemValue['ItemName'] + ".";
                                        continue;
                                    }
                                    else
                                        totalResultText += " " + characterValue['CharacterName'] + "'s " + itemValue['ItemName'] + " lost " + difference + " light die" + ((difference > 1) ? "s" : "") + ", leaving it with " + newLightDiceResult + ".";

                                    //Update the new light dice amount on this item
                                    set(ref(db, 'Parties/' + partyID + '/Characters/' + characterKey + "/Items/" + itemKey + "/DepletableLightDice"), newLightDiceResult);

                                    await sleep(50);
                                }
                                await sleep(50);
                                //Update new total light dice for this character
                                set(ref(db, 'Parties/' + partyID + '/CharactersBasic/' + characterKey + "/DepletableLightDiceActive"), newLightDiceTotal);
                            }
                        });
                        count++;
                        await sleep(50);
                    }
                }
                else
                    totalResultText += " No light went out!";

                sleep(100);
                console.log("Done rolling");
                InformationAlert(totalResultText, "Light dice check made", true);
                set(ref(db, 'Parties/' + partyID + '/LDRollActive'), false);
            });
        });
    });
});

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

auth.onAuthStateChanged((changedUser) => {
    user = changedUser;
    UserUpdated();
});

function UserUpdated() {
    console.log("user: " + user);
    if (user) {
        document.getElementById('UserNameString').innerHTML = user.displayName;
        document.getElementById('LogoutButton').innerText = "Log out (" + user.displayName + ")"
        document.getElementById('LoggedOut').style.display = "none";
        document.getElementById('LoggedIn').style.display = "flex";

        console.log("DB: " + db);

        onValue(ref(db, 'Users/' + user.uid + "/PreviousParties"), (snapshot) => {
            console.log(" snapshot.val(): " + snapshot.val());
            if (snapshot.exists()) {
                previousPartyIds = snapshot.val();
                document.getElementById('PartySelectMenuButtons').innerHTML = "";
                for (const [key, value] of Object.entries(previousPartyIds)) {
                    document.getElementById('PartySelectMenuButtons').innerHTML += '<button class = "ModuleButton" id = "OpenExistingParty' + key + '">' + value + '<br>' + key + '</button>';
                }
                for (const [key, value] of Object.entries(previousPartyIds)) {
                    document.getElementById('OpenExistingParty' + key).onclick = function () { SetRoomNameAndReload(key); }
                }
            } else {
                console.log("No data available");
            }
        });
        get(ref(db, 'Users/' + user.uid + "/LastSeenVersion")).then((snapshot) => {
            var updates = "";
            if (snapshot.exists()) {

                var userLastSeen = SafeParseInt(snapshot.val());
                for (let index = 0; index < patchNotes.length; index++) {
                    if (userLastSeen < index)
                        updates += "<h5>New in version " + index + "</h5><br>" + patchNotes[index] + "<br><br>";
                }
            }
            if (updates != "") {
                set(ref(db, 'Users/' + user.uid + "/LastSeenVersion"), applicationVersion);
                InformationAlert(updates + "You can view the entire changelog at the bottom of the main page (see changelog)", "Durfsheets has been updated to v" + applicationVersion + "!", false);
            }
        });
    } else {
        console.log("Disabled");
        document.getElementById('LoggedOut').style.display = "block";
        document.getElementById('LoggedIn').style.display = "none";
    }
}

var quilFormats = [
    'background',
    'bold',
    'color',
    'font',
    'code',
    'italic',
    'link',
    'size',
    'strike',
    'script',
    'underline',
    'blockquote',
    'header',
    'indent',
    'list',
    'align',
    'direction',
    // 'image'
    // 'video'
];
// Initialize character note Quill
const gmNoteQuill = new Quill('#GMnote-editor-container', {
    theme: 'snow',
    formats: quilFormats
});

let gmNameSaveTimeout;
gmNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(gmNameSaveTimeout);
        gmNameSaveTimeout = setTimeout(() => {
            if (gmNotesChangesRef != null)
                set(gmNotesChangesRef, gmNoteQuill.getContents());
        }, 1000); // Save 1 second after user stops typing
    }
});
function isGMNoteCursorActive() {
    const selection = gmNoteQuill.getSelection();
    return selection && selection.index !== -1;  // If index is not -1, there's a selection or cursor
}

var activeGMIDID = "";
var lastKnownCharacterList = [];
var captured = /partyID=([^&]+)/.exec(window.location.href);
if (captured != null)
    captured = captured[1];
const partyID = captured ? captured : '';

if (partyID != '') {
    //Check party name changes
    onValue(ref(db, 'Parties/' + partyID + '/PartyName'), (snapshot) => {
        if (snapshot != null)
            partyName = snapshot.val();
        document.getElementById('PartyNameString').innerHTML = partyName;
    });

    document.getElementById('PartyIDString').innerHTML = partyID;

    //Check entire party list
    onValue(ref(db, 'Parties/' + partyID + '/CharactersBasic'), (snapshot) => {
        lastKnownCharacterList = snapshot.val();
        if (snapshot != null) {
            validParty = true;
            if (user != null) {
                const REF = ref(db, "Users/" + user.uid + "/PreviousParties/" + partyID);
                set(REF, partyName);

                //Set user as active
                var userStatusRef = ref(db, 'Parties/' + partyID + '/activeUsers/' + user.uid);
                set(userStatusRef, { userName: user.displayName, ImageURL: user.photoURL, online: true, lastActive: serverTimestamp(), SelectedCharacter: selectedCharacter });
                onDisconnect(userStatusRef).remove();
            }
            UpdateCharacterList(snapshot);
            SetActiveClasses();
        }
        else
            NoPartyFound();
    });

    //Log
    let notificationCount = 0;
    let isPageFocused = true;
    window.addEventListener("focus", () => {
        isPageFocused = true;
        resetTitle();
    });
    window.addEventListener("blur", () => {
        isPageFocused = false;
    });
    const logRef = ref(db, 'Parties/' + partyID + '/Log');
    var logList = [];
    var originalTitle = "Durf Sheets";
    get(logRef).then((snapshot) => {

        //Build initial log
        const existingKeys = new Set();
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                existingKeys.add(childSnapshot.key);
                logList.push(childSnapshot.val());
            });
        }
        logList = logList.reverse();
        BuildLog();

        // Now listen for new children being added to the log and show toast
        onChildAdded(logRef, (snapshot) => {
            if (!existingKeys.has(snapshot.key)) {
                var element = snapshot.val();
                logList.unshift(element);
                LogUpdateToast(element['Change']); //Show log updates  
                BuildLog();
                if (!isPageFocused) {
                    originalTitle = element['Change'];
                    document.title = element['Change'];
                    notificationCount++;
                    updateTitle();
                }
            }
        });
    });

    //Session recap    
    const sessionRecapRef = ref(db, 'Parties/' + partyID + '/SessionRecaps');
    var sessionRecapList = [];
    get(sessionRecapRef).then((snapshot) => {

        //Build initial log
        const existingKeys = new Set();
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                existingKeys.add(childSnapshot.key);
                sessionRecapList.push(childSnapshot.val());
            });
        }
        sessionRecapList = sessionRecapList.reverse();
        BuildSessionRecap();

        // Now listen for new children being added to the log and show toast
        onChildAdded(sessionRecapRef, (snapshot) => {
            if (!existingKeys.has(snapshot.key)) {
                var element = snapshot.val();
                sessionRecapList.unshift(element);
                BuildSessionRecap();
            }
        });
    });

    function resetTitle() {
        notificationCount = 0;
        updateTitle();
    }

    function updateTitle() {
        if (notificationCount > 0) {
            document.title = `(${notificationCount}) ${originalTitle}`;
        } else {
            document.title = "Durf Sheets";
        }
    }


    onValue(ref(db, "Parties/" + partyID + "/GameMaster/GMID"), (snapshot) => {
        if (!snapshot.exists())
            return;
        activeGMIDID = snapshot.val();
        UpdateActiveUserList();
    });

    //Update active users
    onValue(ref(db, 'Parties/' + partyID + '/activeUsers'), (snapshot) => {
        if (!snapshot.exists())
            return;
        activeUserList = snapshot.val();
        UpdateActiveUserList();
    });

    onChildAdded(ref(db, 'Parties/' + partyID + '/activeUsers'), (snapshot) => {
        if (!snapshot.exists())
            return;

        //System to not show left/joined messages too soon
        if (logoutNotificationTimer[snapshot.val()['uid']] != null) {
            clearTimeout(logoutNotificationTimer[snapshot.val()['uid']]);
            logoutNotificationTimer[snapshot.val()['uid']] = null;
            return;
        }
    });

    var logoutNotificationTimer = [];
    onChildRemoved(ref(db, 'Parties/' + partyID + '/activeUsers'), (snapshot) => {
        if (!snapshot.exists())
            return;
        if (snapshot.val()['uid'] == user.uid) {
            //Tab closed add user again                        
            var userStatusRef = ref(db, 'Parties/' + partyID + '/activeUsers/' + user.uid);
            set(userStatusRef, { userName: user.displayName, ImageURL: user.photoURL, online: true, lastActive: serverTimestamp(), SelectedCharacter: selectedCharacter });

            onDisconnect(userStatusRef).remove();
        }

        //System to not show left/joined messages too soon
        if (logoutNotificationTimer[snapshot.val()['uid']] != null) {
            clearTimeout(logoutNotificationTimer[snapshot.val()['uid']]);
            logoutNotificationTimer[snapshot.val()['uid']] = null;
        }
        console.log("Disconnect");
        logoutNotificationTimer[snapshot.val()['uid']] = setTimeout(function () {
            logoutNotificationTimer[snapshot.val()['uid']] = null;
        }, 3000);
    });

    //Update active monsters
    onValue(ref(db, 'Parties/' + partyID + '/ActiveEnemies'), (snapshot) => {
        activeEnemies = snapshot.val();
        UpdateActiveEnemylist();
    });

    //Build the list of preset items
    onValue(ref(db, 'PresetItems/'), (snapshot) => {
        databasePresetItems = snapshot.val();

        if (databasePresetItems != null) {
            UpdatePresetItemList();
        }
    });

    //Build the list of preset enemies
    onValue(ref(db, 'PresetEnemyList/'), (snapshot) => {
        databasePresetEnemies = snapshot.val();

        if (databasePresetEnemies != null) {
            UpdatePresetEnemyList();
        }
    });


    //Build the list of preset spells
    onValue(ref(db, 'PresetSpells/'), (snapshot) => {
        databasePresetSpells = snapshot.val();
        if (databasePresetSpells != null) {
            UpdatePresetSpellList();
        }
    });

    //Build the list of research events
    onValue(ref(db, 'PresetResearchEvents/'), (snapshot) => {
        databasePresetResearchEvents = snapshot.val();
    });


    //Build the preset carousing table
    onValue(ref(db, 'PresetCarousing/'), (snapshot) => {
        databasePresetCarousing = snapshot.val();
    });

    //Build the blunder table
    onValue(ref(db, 'BlunderTable/'), (snapshot) => {
        blunderTableList = snapshot.val();
    });

    //Build the character generation table
    onValue(ref(db, 'CharacterGenerator/'), (snapshot) => {
        databaseCharacterGenerator = snapshot.val();
        if (databaseCharacterGenerator['GeneratedTraits'] != null) {
            UpdatePresetTraitList();
        }
    });

    //Update the game master notes
    gmNoteQuill.setSelection(null);
    gmNoteQuill.setText("Enter your notes here!");

    if (gmNotesChangesRef)
        off(gmNotesChangesRef);
    gmNotesChangesRef = ref(db, 'Parties/' + partyID + '/GameMaster/Notes');
    onValue(gmNotesChangesRef, (snapshot) => {
        if (snapshot.exists()) {
            if (!isGMNoteCursorActive())
                gmNoteQuill.setContents(snapshot.val());
        }
    });

    //Setup session info
    if (sessionChangesRef)
        off(sessionChangesRef);
    sessionChangesRef = ref(db, 'Parties/' + partyID + '/GameMaster/Session');
    var sessionTotalXP = 0;
    var sessionTotalGold = 0;
    var totalXP = 0;
    var totalGold = 0;
    onValue(sessionChangesRef, (snapshot) => {

        document.getElementById("TreasureCollectedList").innerHTML = "";
        document.getElementById("SessionEnemiesDefeatedList").innerHTML = "";
        document.getElementById("SessionTotalRewards").innerHTML = "Nothing...";

        console.log("snapshot.exists(): " + snapshot.exists());

        totalXP = 0;
        totalGold = 0;
        if (snapshot.exists()) {

            //Enemies
            var defeatedEnemies = snapshot.val()['DefeatedEnemies'];
            if (defeatedEnemies != null) {
                for (const [key, value] of Object.entries(defeatedEnemies)) {
                    var xp = SafeParseInt(value['HD']);
                    document.getElementById("SessionEnemiesDefeatedList").innerHTML += "<div style='display: flex;'><div  class='StatBorder'><h4 class='StatBorderText'>" + value['EnemyName'] + "</h4><p>" + (xp * 25) + "</p></div><button style='margin:5px; min-height:0;' id='RemoveSessionEnemy" + key + "' class='ModuleButton'>X</button></div>";
                    totalXP += (xp * 25);
                }
                document.getElementById("SessionEnemiesDefeatedList").innerHTML += "<div style='display: flex;'><div class='StatBorder'><h4 class='StatBorderText'>Total xp</h4><p>" + totalXP + "</p></div></div>";
                for (const [key, value] of Object.entries(defeatedEnemies)) {
                    document.getElementById("RemoveSessionEnemy" + key).onclick = function () {
                        RemoveDeadEnemyFromSession(value['EnemyName'], key);
                    };
                }
            }

            //Treasure
            var treasure = snapshot.val()['Treasure'];
            if (treasure != null) {
                for (const [key, value] of Object.entries(treasure)) {
                    document.getElementById("TreasureCollectedList").innerHTML += "<div style='display: flex; gap:10px;'><div id='ChangePrice" + key + "' class='StatBorder HoverEffect'><h4 class='StatBorderText'>" + value['ItemName'] + "</h4><p>" + value['ItemValue'] + "</p></div><button style='margin:5px; min-height:0;' id='RemoveTreasure" + key + "' class='ModuleButton'>X</button></div>";
                    totalGold += SafeParseInt(value['ItemValue']);
                }
                document.getElementById("TreasureCollectedList").innerHTML += "<div style='display: flex; gap:10px;'><div class='StatBorder'><h4 class='StatBorderText'>Total gold & xp</h4><p>" + totalGold + "</p></div></div>";
                for (const [key, value] of Object.entries(treasure)) {
                    document.getElementById("RemoveTreasure" + key).onclick = function () {
                        RemoveTreasureFromPile(value['ItemName'], key);
                    };
                    document.getElementById("ChangePrice" + key).onclick = function () {
                        ChangeTreasureValue(value['ItemName'], key);
                    };
                }
            }

            //Total
            totalXP += totalGold;
        }
        sessionTotalXP = totalXP;
        sessionTotalGold = totalGold;

        document.getElementById("SessionTotalRewards").innerHTML = totalXP + "xp and " + totalGold + " gold.";

        if (!document.getElementById('manualRewardEnter').checked) {
            if (sessionTotalGold < 1 && sessionTotalXP < 1)
                document.getElementById("gmGiveRewardButton").value = "End session.";
            else
                document.getElementById("gmGiveRewardButton").value = "End session and share " + sessionTotalGold + " gold and " + sessionTotalXP + " xp.";
        }
    });

    TogglePartyOverview(true);
}
else {
    NoPartyFound();
}

//Reset values for gold rewards
document.getElementById('manualRewardEnter').checked = false;
document.getElementById('gmToolGoldRewardAmount').value = 0;
document.getElementById('gmToolXPRewardAmount').value = 0;

document.getElementById('manualRewardEnter').addEventListener('change', (event) => {
    document.getElementById('ManualSessionRewards').style.display = document.getElementById('manualRewardEnter').checked ? "block" : "none";
    document.getElementById('manualRewardEnterLabel').innerHTML = document.getElementById('manualRewardEnter').checked ? "Disable toggle to use session rewards" : "Toggle to enter rewards manually";

    var resultGold = sessionTotalGold;
    var resultXp = sessionTotalXP;
    if (document.getElementById('manualRewardEnter').checked) {
        resultGold = SafeParseInt(document.getElementById('gmToolGoldRewardAmount').value);
        resultXp = SafeParseInt(document.getElementById('gmToolXPRewardAmount').value);
    }
    if (resultGold < 1 && resultXp < 1)
        document.getElementById("gmGiveRewardButton").value = "End session.";
    else
        document.getElementById("gmGiveRewardButton").value = "End session and share " + resultGold + " gold and " + resultXp + " xp.";
});

function RemoveTreasureFromPile(name, key) {
    ConfirmWindowPopup("Do you wish to remove " + name + " from the treasure pile?", function () {
        remove(ref(db, 'Parties/' + partyID + '/GameMaster/Session/Treasure/' + key));
    });
}

function RemoveDeadEnemyFromSession(name, key) {
    ConfirmWindowPopup("Do you wish to remove " + name + " from the defeated enemy list?", function () {
        remove(ref(db, 'Parties/' + partyID + '/GameMaster/Session/DefeatedEnemies/' + key));
    });
}

async function ChangeTreasureValue(name, key) {
    var treasureValue = 0;
    const { value: url } = await Swal.fire({
        input: "number",
        inputLabel: "How much is " + name + " worth?",
        inputPlaceholder: "How much?"
    });
    if (url) {
        treasureValue = SafeParseInt(url);
        set(ref(db, 'Parties/' + partyID + '/GameMaster/Session/Treasure/' + key + '/ItemValue'), treasureValue);
    }
}

function UpdateActiveUserList() {
    /*
    document.getElementById('ActiveUsers').innerHTML = "";
    for (const [key, value] of Object.entries(activeUserList)) {

        if (activeGMIDID == null)
            activeGMIDID = "";

        var userName = key == user.uid ? "You" : value['userName'];

        document.getElementById('ActiveUsers').innerHTML += userName + (activeGMIDID == key ? "(Game Master)" : "") + "<br>";
    }
        */


    const container = document.getElementById("ActiveUsers");

    const existingIcons = {};
    container.querySelectorAll(".active-user-wrapper").forEach(wrapper => {
        const uid = wrapper.getAttribute("data-uid");
        if (uid) existingIcons[uid] = wrapper;
    });

    for (const [uid, userData] of Object.entries(activeUserList)) {
        const existing = existingIcons[uid];
        if (existing) {
            delete existingIcons[uid]; // still active
            continue;
        }

        // Create wrapper
        const wrapper = document.createElement("div");
        wrapper.className = "active-user-wrapper";
        wrapper.setAttribute("data-uid", uid);

        // Create icon
        const icon = document.createElement("img");
        icon.src = userData.ImageURL || "https://example.com/default-avatar.png";
        icon.className = "user-icon-static active-user-icon";
        wrapper.appendChild(icon);

        // Add GM badge if this is the GM
        if (uid === activeGMIDID) {
            const badge = document.createElement("div");
            badge.className = "gm-badge";
            badge.textContent = "GM"; // or use a 👑 emoji
            icon.style = "border: 2px solid gold;";
            wrapper.appendChild(badge);
        }

        container.appendChild(wrapper);
    }

    // Animate out users who are no longer active
    for (const [uid, wrapper] of Object.entries(existingIcons)) {
        const icon = wrapper.querySelector(".active-user-icon-static");
        if (icon) icon.classList.add("removing");
        setTimeout(() => wrapper.remove(), 200);
    }

    UpdateCharacterButtons();
}

var fullSizeLog = false;
function BuildLog() {
    document.getElementById("FullLogWindow").innerHTML = null;
    var firstEntry = true;
    var limit = fullSizeLog ? logList.length : 5;
    var current = 0;

    if (logList.length < 1) {
        document.getElementById("FullLogWindow").innerHTML += "The log is empty.";
        return;
    }

    logList.forEach(element => {
        if (current > limit)
            return;
        document.getElementById("FullLogWindow").innerHTML += "<div class = 'logEntry" + (firstEntry ? " firstLogEntry" : "") + "'<p>" + element['Change'] + "</p><div class = 'logEntryDate'>" + element['Timestamp'] + " by " + element['user'] + "</div></div>";
        firstEntry = false;
        current++;
    });

    //Only show 'show more' button when there is actually more to show
    if (logList.length < 6)
        return;

    if (fullSizeLog)
        document.getElementById("FullLogWindow").innerHTML += "<button class='ModuleButton' id='ToggleLogSizeButton'>Show compact log</button>";
    else
        document.getElementById("FullLogWindow").innerHTML += "<button class='ModuleButton' id='ToggleLogSizeButton'>Show full log</button>";
    document.getElementById("ToggleLogSizeButton").addEventListener("click", ToggleLogSize);

}

function ToggleLogSize() {
    fullSizeLog = !fullSizeLog;
    BuildLog();
}

var fullSizeSessionRecap = false;
function BuildSessionRecap() {
    document.getElementById("FullSessionRecapWindow").innerHTML = null;
    var firstEntry = true;
    var limit = fullSizeSessionRecap ? sessionRecapList.length : 1;
    var current = 0;

    if (sessionRecapList.length < 1) {
        document.getElementById("FullSessionRecapWindow").innerHTML += "There have been no sessions yet.";
        return;
    }

    sessionRecapList.forEach(element => {
        if (current > limit)
            return;
        document.getElementById("FullSessionRecapWindow").innerHTML += "<div class = 'logEntry" + (firstEntry ? " firstLogEntry" : "") + "'<p>" + element['Change'] + "</p><div class = 'logEntryDate'>" + element['Timestamp'] + "</div></div>";
        firstEntry = false;
        current++;
    });

    //Only show 'show more' button when there is actually more to show
    if (sessionRecapList.length < 2)
        return;

    if (fullSizeSessionRecap)
        document.getElementById("FullSessionRecapWindow").innerHTML += "<button class='ModuleButton' id='ToggleSessionRecapSizeButton'>Show last session recap</button>";
    else
        document.getElementById("FullSessionRecapWindow").innerHTML += "<button class='ModuleButton' id='ToggleSessionRecapSizeButton'>Show all session recaps</button>";
    document.getElementById("ToggleSessionRecapSizeButton").addEventListener("click", ToggleSesionRecapSize);

}

function ToggleSesionRecapSize() {
    fullSizeSessionRecap = !fullSizeSessionRecap;
    BuildSessionRecap();
}


function NoPartyFound() {
    document.getElementById('BasicPartyInfo').style.display = "none";
    document.getElementById('PartyList').style.display = "none";
    document.getElementById('LogPanel').style.display = "none";
    document.getElementById('SessionRecapPanel').style.display = "none";
    document.getElementById('ActivePartyButtons').style.display = "none";

    validParty = false;
    TogglePartyOverview(true);
}

document.getElementById("PartyOverviewButtonMobile").addEventListener("click", function (event) {
    SelectCharacter(-1);
});
document.getElementById("PartyOverviewButton").addEventListener("click", function (event) {
    SelectCharacter(-1);
});

function TogglePartyOverview(open) {
    partyOverviewOpen = open;
    SetPanelScale();
    SetActiveClasses();
}

function SetPanelScale() {
    var width = (window.innerWidth > 0) ? window.innerWidth : screen.width;
    if (width < 1200 && !partyOverviewOpen) {
        document.getElementById('SideBar').style.width = "0px";
    }
    else {
        document.getElementById('SideBar').style.width = partyOverviewOpen ? "100%" : "240px";
    }
}

function SetActiveClasses() {
    document.getElementById('GMToolsButton').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('ClosePartyButton').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('DeletePartyButton').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('BackupButton').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('AddNewCharacterButton').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('PartyOverviewBox').style.display = partyOverviewOpen ? "none" : "block";
    document.getElementById('CenterPageContent').style.display = partyOverviewOpen ? "none" : "inline";
    document.getElementById('BasicPartyInfo').style.display = (partyOverviewOpen && validParty) ? "flex" : "none";
    document.getElementById('ActivePartyButtons').style.display = (partyOverviewOpen && validParty) ? "block" : "none";
    document.getElementById('LogPanel').style.display = (partyOverviewOpen && validParty) ? "inline" : "none";
    document.getElementById('SessionRecapPanel').style.display = (partyOverviewOpen && validParty) ? "block" : "none";
    document.getElementById('UserAccountButtons').style.display = (partyOverviewOpen && !validParty) ? "block" : "none";
    document.getElementById('PartyButtons').style.display = (UserAccountButtons && !validParty) ? "block" : "none";
    document.getElementById('PartySelectMenu').style.display = (partyOverviewOpen && !validParty) ? "block" : "none";
}

var lightDiceTotal = 0;
var uniquePlayersWithLightItems = [];
var uniquePlayersThatNeedLight = 0;
async function UpdateCharacterList(characterList) {

    removeElementsByClass("CharacterButton");
    characterButtons = {};

    if (characterList == null)
        return;

    lightDiceTotal = 0;
    uniquePlayersWithLightItems = [];
    uniquePlayersThatNeedLight = 0;

    characterList.forEach(element => {
        addCharacterButton(element.key, element.val());
    });
    UpdateCharacterButtons();


    var allTorchBearingPlayers = "";
    if (Object.entries(uniquePlayersWithLightItems).length > 0) {
        var charNames = [];
        for (const [key, value] of Object.entries(uniquePlayersWithLightItems)) {
            charNames.push(value['CharacterName']);
        }
        allTorchBearingPlayers = "<br>Held by " + FormatListToReadable(charNames) + ".";
    }

    var light = " (Total darkness)";
    if (lightDiceTotal > 0)
        light = ' (Dim light)<br>(<i class="fa-solid fa-sun" aria-hidden="true"></i>' + (uniquePlayersThatNeedLight - lightDiceTotal) + ' more for bright light)';
    if (lightDiceTotal >= uniquePlayersThatNeedLight)
        light = " (Bright light)";
    document.getElementById("TotalLightDice").innerHTML = 'Total: <i class="fa-solid fa-sun" aria-hidden="true"></i>' + lightDiceTotal + light + allTorchBearingPlayers + "<br>";
}

function UpdateCharacterButtons() {
    for (var key in characterButtons) {
        characterButtons[key].className = "CharacterButton ModuleButton DisableBackgroundImage";
        characterButtons[key].getElementsByClassName("NamePanel")[0].className = "NamePanel";
        if (characterButtons[key].id == selectedCharacter) {
            characterButtons[key].className = characterButtons[key].className = "CharacterButton ModuleButton ExpandedCharacterButton";
            characterButtons[key].getElementsByClassName("NamePanel")[0].className = "NamePanel selectedButton";
        }
    }


    //Clear all user icons
    document.querySelectorAll(".user-icon").forEach(icon => {
        icon.classList.add("removing");
        setTimeout(() => icon.remove(), 200); // matches pop-out duration
    });
    const iconOffsets = {}; // To offset multiple users on the same button

    for (const [uid, userData] of Object.entries(activeUserList)) {
        if (uid == user.uid)
            continue;
        const character = userData.SelectedCharacter;
        const imgUrl = userData.ImageURL;

        const button = characterButtons[character];
        if (!button) continue;

        // Create user icon
        const icon = document.createElement("img");
        icon.src = imgUrl;
        icon.className = "user-icon";
        icon.title = userData['userName'];
        if (uid == activeGMIDID)
            icon.style = "border: 2px solid gold;";

        // Offset if multiple users on the same character
        if (!iconOffsets[character]) iconOffsets[character] = 0;
        const offset = iconOffsets[character];
        icon.style.right = `${-15 + offset * 10}px`;
        iconOffsets[character]++;

        // Position properly
        button.style.position = "relative";
        button.appendChild(icon);
    }
}


//Create new party
document.getElementById("CreateNewParty").addEventListener("click", function (event) {
    let partyName = prompt("What's the name of your new party?");

    if (partyName == "" | partyName == null) {
        NegativeAlert("Name cannot be empty", "No name");
        return;
    }
    if (partyName.length > 30) {
        NegativeAlert("The name is too long, choose a shorter name.", "Name too long");
        return;
    }

    ConfirmWindowPopup("Are you sure you wish to create a party named " + partyName + "?", function () {
        let partyID = GetUniqueID();

        //Add new entry to firebase
        const REF = ref(db, "Parties/" + partyID);
        var newParty = {};
        newParty['Characters'] = {};
        newParty['PartyName'] = partyName;
        set(REF, newParty);
        SetRoomNameAndReload(partyID);
    });
});

//Join existing party
document.getElementById("JoinExistingParty").addEventListener("click", function (event) {
    let partyID = prompt("What's the party-ID of the party you wish to join?");

    if (partyID == "" | partyID == null) {
        NegativeAlert("The party-ID you've entered doesn't exist", "Invalid party-ID");
        return;
    }

    SetRoomNameAndReload(partyID);
});

//Join existing party
document.getElementById("ClosePartyButton").addEventListener("click", function (event) {
    SetRoomNameAndReload("");
});

//Delete party
document.getElementById("DeletePartyButton").addEventListener("click", function (event) {

    ConfirmWindowPopup("Are you sure you wish to permanently delete the party " + partyName + "? This is irreversible!", function () {
        ConfirmWindowPopup("So you are very sure?", function () {
            ConfirmWindowPopup("Alright than, here we go! The party " + partyName + " is going in the bin.", function () {

                get(ref(db, "Users")).then((snapshot) => {
                    var userList = snapshot.val();
                    var allUsers = Object.keys(userList);
                    for (let i = 0; i < allUsers.length; i++) {
                        var rememberedParties = Object.keys(userList[allUsers[i]]);
                        for (let index = 0; index < rememberedParties.length; index++) {
                            if (rememberedParties[index] == partyID) {
                                remove(ref(db, "Users/" + allUsers[i] + "/PreviousParties/" + rememberedParties[index]))
                            }
                        }
                    }
                    DeletePartyFolder();
                    remove(ref(db, "Parties/" + partyID));
                    SetRoomNameAndReload("");
                });
            });
        });
    });
});

//Download backup of party
document.getElementById("BackupButton").addEventListener("click", function (event) {
    get(ref(db, "Parties/" + partyID)).then((snapshot) => {
        if (snapshot.exists()) {
            ConfirmWindowPopup("Do you want to download a backup file of this party?", function () {
                var jsonString = JSON.stringify(snapshot.val(), null, 2);
                downloadJSON(jsonString, "backup_" + partyID + ".json");
            });
        }
    });
});

//Import backup of party
document.getElementById("ImportButton").addEventListener("click", function (event) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.style.display = "none";

    input.addEventListener("change", handleFileUpload);
    document.body.appendChild(input);
    input.click();
    document.body.removeChild(input);
});

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const jsonData = JSON.parse(e.target.result); // Parse JSON file
            uploadToFirebase(jsonData); // Upload to Firebase
        } catch (error) {
            console.error("Invalid JSON file:", error);
        }
    };
    reader.readAsText(file);
}

function uploadToFirebase(data) {

    if (data == null) {
        NegativeAlert("There is no usable data :(");
        return;
    }
    if (data['Characters'] == null || data['CharactersBasic'] == null || data['PartyName'] == null) {
        NegativeAlert("Looks like this isn't valid data");
        return;
    }

    ConfirmWindowPopup("Are you sure you wish to replace this parties data with the imported file? Incorrect files may result in errors.", function () {

        set(ref(db, "Parties/" + partyID), data)
            .then(() => console.log("Data replaced successfully!"))
            .catch((error) => console.error("Error updating Firebase:", error));
    });
}

document.getElementById("RemoveCharacterButton").addEventListener("click", function (event) {
    if (selectedCharacter == -1)
        return;

    var charName = lastKnownVariables['CharacterName'];
    ConfirmWindowPopup("Are you sure you wish to permanently remove " + charName + " from the party? This is irreversible.", function () {
        DeleteAllCharacterImages();
        InformationAlert(charName + " left the party, bye bye!");
        remove(ref(db, "Parties/" + partyID + "/Characters/" + selectedCharacter));
        remove(ref(db, "Parties/" + partyID + "/CharactersBasic/" + selectedCharacter));
        SelectCharacter(-1);
    });
});

var createCharacterModal = document.getElementById("createCharacterModal");
//Add new character
document.getElementById("AddNewCharacterButton").addEventListener("click", function (event) {
    if (!validParty) {
        NegativeAlert("You are trying to add a character to a non existing party", "No active party...");
        return;
    }
    createCharacterModal.style.display = "block";
    document.getElementById('modalCharacterName').textContent = databaseCharacterGenerator['FirstName'][Math.floor(Math.random() * Object.keys(databaseCharacterGenerator['FirstName']).length)];
});

document.getElementById("ActuallyCreateCharacterButton").addEventListener("click", function (event) {
    let characterType = document.getElementById('DropdownTypeNewCharacterString').textContent;
    if (characterType == null || characterType == "" || characterType == "player")
        characterType = "Player";

    let userName = LimitStringLength(document.getElementById('modalPlayerName').textContent);
    if (userName == null || userName == "" || userName == "party")
        userName = "Party";

    let playerName = LimitStringLength(document.getElementById('modalCharacterName').textContent);
    if (playerName == null || playerName == "") {
        NegativeAlert("Enter a name for this character.");
        return;
    }

    createCharacterModal.style.display = "none";

    var newCharacterBasicInfo = {};
    newCharacterBasicInfo['CharacterName'] = playerName;
    newCharacterBasicInfo['CurrentArmor'] = 0;
    newCharacterBasicInfo['HD'] = 1;
    newCharacterBasicInfo['Wounds'] = 0;
    newCharacterBasicInfo['characterType'] = characterType;
    newCharacterBasicInfo['HirelingProffesion'] = document.getElementById('DropdownNewHirelingTypeString').textContent;
    newCharacterBasicInfo['characterState'] = "Active";
    newCharacterBasicInfo['DepletableLightDiceActive'] = 0;
    newCharacterBasicInfo['PermanentLightDiceActive'] = 0;

    var newCharacterInfo = {};
    newCharacterInfo['User'] = userName;
    newCharacterInfo['Gold'] = 0;


    //newCharacter['Spells'] = {};
    newCharacterInfo['Stats'] = {};
    var randomSkill = 1 + Math.floor(Math.random() * 6);
    var randomSTR = 1 + Math.floor(Math.random() * 3);
    var randomDEX = 1 + Math.floor(Math.random() * 3);
    var randomWIL = 1 + Math.floor(Math.random() * 3);
    newCharacterInfo['Stats']['DEX'] = (characterType != "Player") ? randomSkill : randomDEX;
    newCharacterInfo['Stats']['STR'] = (characterType != "Player") ? randomSkill : randomSTR;
    newCharacterInfo['Stats']['WIL'] = (characterType != "Player") ? randomSkill : randomWIL;
    newCharacterInfo['XP'] = 0;


    newCharacterInfo['Items'] = {};
    if (characterType == "Player") {
        newCharacterInfo['Gold'] = 0; (d20.roll("2d6") * 2) * 5;
        var randomTraitID = d20.roll(20) - randomDEX - randomSTR - randomWIL;
        for (let index = 0; index < Object.keys(databaseCharacterGenerator['GeneratedTraits']).length; index++) {
            if (databaseCharacterGenerator['GeneratedTraits'][index]['TraitValue'] == randomTraitID) {
                newCharacterInfo['Traits'] = {}; //No items?
                newCharacterInfo['Traits'][GetUniqueID()] = databaseCharacterGenerator['GeneratedTraits'][index];
            }
        }

        //Add a starting weapon
        newCharacterInfo['Items'][GetUniqueID()] = FindPresetItem(document.getElementById('DropdownNewCharacterStartingWeapon').textContent);

        //Generate a random item from the general belongings table
        newCharacterInfo['Items'][GetUniqueID()] = databaseCharacterGenerator['GeneralBelongings'][Math.floor(Math.random() * Object.keys(databaseCharacterGenerator['GeneralBelongings']).length)]

        //Genetate an item from the highest stat table
        const values = [randomSTR, randomDEX, randomWIL];
        const max = Math.max(randomSTR, randomDEX, randomWIL);
        const tiedIndices = values.map((v, i) => v === max ? i : -1).filter(i => i !== -1);
        const randomIndex = tiedIndices[Math.floor(Math.random() * tiedIndices.length)];
        var highestStat = "STR";
        if (randomIndex == 1) highestStat = "DEX";
        if (randomIndex == 2) highestStat = "WIL";
        newCharacterInfo['Items'][GetUniqueID()] = databaseCharacterGenerator[highestStat + 'Belongings'][Math.floor(Math.random() * Object.keys(databaseCharacterGenerator[highestStat + 'Belongings']).length)]
    }
    if (characterType == "Hireling") {
        if (newCharacterBasicInfo['HirelingProffesion'] == "Warrior") {
            newCharacterInfo['Items'][GetUniqueID()] = FindPresetItem("Dagger");
        }

        if (newCharacterBasicInfo['HirelingProffesion'] == "Magic-user") {
            newCharacterInfo['Items'][GetUniqueID()] = GenerateRandomSpellbook();
        }

        //Add background as trait
        newCharacterInfo['Traits'] = {};
        let newTrait = [];
        newTrait["TraitName"] = "Background";
        newTrait["TraitEffect"] = databaseCharacterGenerator['HirelingBackgrounds'][Math.floor(Math.random() * Object.keys(databaseCharacterGenerator['HirelingBackgrounds']).length)];
        newCharacterInfo['Traits'][GetUniqueID()] = newTrait;

        newTrait = [];
        newTrait["TraitName"] = "Quirk";
        newTrait["TraitEffect"] = databaseCharacterGenerator['HirelingQuirks'][Math.floor(Math.random() * Object.keys(databaseCharacterGenerator['HirelingQuirks']).length)];
        newCharacterInfo['Traits'][GetUniqueID()] = newTrait;

    }

    var randomID = GetUniqueID();
    set(ref(db, "Parties/" + partyID + "/Characters/" + randomID), newCharacterInfo);
    set(ref(db, "Parties/" + partyID + "/CharactersBasic/" + randomID), newCharacterBasicInfo);
    SelectCharacter(randomID);
    AddToLog("Welcome " + newCharacterBasicInfo['CharacterName'] + " to the party!");
});

function GenerateRandomSpellbook() {
    var spellBook = FindPresetItem("Spellbook");
    var spellAmount = d20.roll("d3");
    spellBook['Spells'] = {};
    for (let index = 0; index < spellAmount; index++) {
        const thresholds = [2, 7, 12, 16, 19];
        const randomSpell = d20.roll("d20");
        let tier = 0;
        while (tier < thresholds.length && randomSpell > thresholds[tier]) {
            tier++;
        }
        spellBook['Spells'][GetUniqueID()] = GetRandomSpell(tier);
    }
    return spellBook;
}

function ArcaneBlockTicksChanged() {
    var checkedCount = Array.from(document.querySelectorAll("#ArcaneBlockTicks input[type='checkbox']")).filter(checkbox => checkbox.checked).length;
    UpdateCharacterElement("ArcaneBlocksRemaining", checkedCount);
}

function ArcaneStrikesTicksChanged() {
    var checkedCount = Array.from(document.querySelectorAll("#ArcaneStrikesTicks input[type='checkbox']")).filter(checkbox => checkbox.checked).length;
    UpdateCharacterElement("ArcaneStrikesRemaining", checkedCount);
}

var CarryingCapacity = 0;
var OpenInventorySlots = 0;
var EquippedLightItems = [];
var TotalAmountOfSlotsFilled = 0;
var itemList = [];
var traitList = [];

//Inventory variables
var totalSlots = 20;
var slots = [];
const inventory = document.getElementById("Inventory");
var slotsInUse = 0;
var slotsInUseByDuplicated = 0;

document.getElementById("ConfirmPlayerButton").addEventListener("click", async function (event) {
    if (currentSelectedRadioPlayer != null) {
        var oldOwnerCharacterName = lastKnownVariables['CharacterName'];
        var newOwnerCharacterName = lastKnownCharacterList[currentSelectedRadioPlayer]['CharacterName'];
        var newOwnerCharacterType = lastKnownCharacterList[currentSelectedRadioPlayer]['characterType'];
        //Item transfer
        if (itemIDInspecting != -1) {

        var itemName = itemList[itemIDInspecting]['ItemName'];
            var amountToMove = 1;
            var amountInInventory = SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99);

            if (amountInInventory > 1) {
                const { value: url } = await Swal.fire({
                    input: "number",
                    inputLabel: "How many " + itemName + " do you wish to move? You have " + amountInInventory,
                    inputPlaceholder: "How much?"
                });
                if (url) {
                    amountToMove = SafeParseInt(url);
                    if (amountToMove < 1)
                        return;
                    if (amountToMove > SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99))
                        amountToMove = SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99);
                }
            }

            ConfirmWindowPopup('Do you want to move ' + (amountToMove > 1 ? (amountToMove + " ") : "") + itemName + ' to ' + newOwnerCharacterName + '?', function () {
                inspectItemModal.style.display = "none";
                var tempItem = itemList[itemIDInspecting];
                var tradingCharStr = 1;

                get(ref(db, 'Parties/' + partyID + '/Characters/' + currentSelectedRadioPlayer + "/Stats")).then((snapshot) => {
                    if (!snapshot.exists()) {
                        NegativeAlert("Can't trade with this character");
                        return;
                    }
                    tradingCharStr = SafeParseInt(snapshot.val()['STR']);

                    get(ref(db, 'Parties/' + partyID + '/Characters/' + currentSelectedRadioPlayer + "/Items")).then((snapshot) => {

                        var tradingItemList = [];
                        if (snapshot.exists())
                            tradingItemList = snapshot.val();

                        var tradingPlayerSlotsFilled = 0;
                        var tradingPlayerCarryCapacity = GetCarryingCapacity(tradingCharStr, newOwnerCharacterType);

                        for (const [key, value] of Object.entries(tradingItemList)) {
                            tradingPlayerSlotsFilled += (SafeParseInt(value['BoxSize']) * SafeParseInt(value['ItemAmount']));
                        }

                        if ((tradingPlayerSlotsFilled + (SafeParseInt(tempItem['BoxSize'] * amountToMove) <= tradingPlayerCarryCapacity))) {
                            AddToLog(oldOwnerCharacterName + " gave " + (amountToMove > 1 ? (amountToMove + " ") : "") + tempItem['ItemName'] + " to " + newOwnerCharacterName + ".");

                            //Add item to trading player, they may have this item already but we're just letting the fallback combiner handle this
                            set(ref(db, "Parties/" + partyID + "/Characters/" + currentSelectedRadioPlayer + "/Items/" + GetUniqueID()), tempItem);

                            //Remove item from giving player
                            RemoveItem(itemIDInspecting, amountToMove);
                        }
                        else
                            NegativeAlert(newOwnerCharacterName + " doesn't have enough space for this item.");
                    });
                });
                playerSelectModal.style.display = "none";
            });
        }

        //Gold transfer
        var goldSpendText = document.getElementById('toolkitGoldSpend').value;
        var goldSpendAmount = SafeParseInt(goldSpendText, 0, 999999);
        if (goldSpendAmount > 0) {
            ConfirmWindowPopup('Do you want to give ' + goldSpendAmount + ' gold to ' + newOwnerCharacterName + '?', function () {
                var newGoldAmount = lastKnownVariables['Gold'] - goldSpendAmount;
                UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));
                set(ref(db, "Parties/" + partyID + "/Characters/" + currentSelectedRadioPlayer + "/Gold"), increment(goldSpendAmount));
                AddToLog(oldOwnerCharacterName + " gave " + goldSpendAmount + " gold to " + newOwnerCharacterName + ".");
                playerSelectModal.style.display = "none";
            });
        }
    }
    else
        NegativeAlert("Select a character...", "No character selected");
});


document.getElementById("transferGoldButton").addEventListener("click", function (event) {
    var goldSpendText = document.getElementById('toolkitGoldSpend').value;
    var goldSpendAmount = SafeParseInt(goldSpendText, 0, 999999);
    OpenCharacterSelectScreen("Who do you want to give " + goldSpendAmount + " gold to?");
});

document.getElementById("MoveItemButton").addEventListener("click", function (event) {
    OpenCharacterSelectScreen("Who do you want to give " + itemList[itemIDInspecting]['ItemName'] + " to?");
});

var playerSelectModal = document.getElementById("playerSelectModal");
function OpenCharacterSelectScreen(titleText) {
    playerSelectModal.style.display = "block";
    document.getElementById("PlayerSelectTitle").textContent = titleText;


    const characterContainer = document.getElementById("PlayerSelectModal");
    characterContainer.innerHTML = "";

    const groupedCharacters = {
        Player: [],
        Hireling: [],
        Pet: [],
        Storage: [],
        Vehicle: []
    };

    for (const [key, value] of Object.entries(lastKnownCharacterList)) {
        if (key == selectedCharacter)
            continue;
        let characterID = key;
        let characterType = value['characterType'] ?? "Player";
        let characterState = value['characterState'];

        if (characterState === "Dead") continue;
        if (characterType === "Hireling") {
            if (value['HirelingProffesion'] == null || value['HirelingProffesion'] === dropdownsHirlingProffesions[0]) continue;
        }

        let stateSuffix = characterState === "Away" ? " (" + characterState + ")" : "";
        let characterName = value['CharacterName'] + stateSuffix;

        if (characterType === "Hireling") {
            characterName += ` (${value['HirelingProffesion']})`;
        }

        const checkboxHTML = `
            <div class="character-item">
                <input type="radio" id="${characterID}" name="playerSelect" value="${characterName}">
                <label for="${characterID}">${characterName}</label>
            </div>
        `;

        groupedCharacters[characterType].push(checkboxHTML);
    }

    for (const [type, items] of Object.entries(groupedCharacters)) {
        if (items.length === 0) continue;

        const section = `
            <div class="character-section ${type === 'Hireling' ? 'hirelings' : ''}">
                <h3>${type}s</h3>
                ${items.join("")}
            </div>
        `;
        characterContainer.innerHTML += section;
    }

    document.querySelectorAll('.character-item input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', function (event) {
            UpdateCurrentSelectedRadioPlayer();
        });
    });

    currentSelectedRadioPlayer = null;
    UpdateCurrentSelectedRadioPlayer();
}

document.getElementById("AddSpellButton").addEventListener("click", function (event) {

    if (itemIDInspecting == -1)
        return;

    if (itemList[itemIDInspecting]['Spells'] == null)
        itemList[itemIDInspecting]['Spells'] = [];

    var newSpell = [];
    newSpell["SpellName"] = "Spell name";
    newSpell["SpellEffect"] = "Spell effect";
    newSpell["SpellLevel"] = 0;
    var spellID = GetUniqueID();
    itemList[itemIDInspecting]['Spells'][spellID] = newSpell;
    AddSpellToInspectItem("Spell name", "Spell effect", 0, spellID);
    EditSpellButton(spellID);
});

function AddSpellToInspectItem(spellName, spellEffect, spellLevel, spellID) {
    spellsOnItemAmount++;
    var spellListid = document.getElementById('SpellsOnItemList');
    var newDiv = document.createElement("div");
    newDiv.className = "BoxFullWidth";
    newDiv.style = "border:none";

    var spellTitleDiv = document.createElement("div");
    spellTitleDiv.className = "ItemInspectLeftTitle";
    newDiv.appendChild(spellTitleDiv);

    var spellTitleText = document.createElement("h1");
    spellTitleText.textContent = "Spell " + spellsOnItemAmount;
    spellTitleDiv.appendChild(spellTitleText);

    var spelName = document.createElement("div");
    spelName.id = "editSpell" + spellID;
    spelName.className = "HoverEffect ItemInspectRightText BlueFont single-line";

    spelName.addEventListener("click", function (event) {
        EditSpellButton(spellID);
    });

    var spellLevelText = spellLevel > 0 ? " (lvl " + spellLevel + ")" : "";
    spelName.innerHTML = "<b class='BoldTitle'>" + spellName + spellLevelText + "</b>: " + spellEffect + "</p>";
    newDiv.appendChild(spelName);
    spellListid.appendChild(newDiv);

}


let currentSelectedRadioPlayer;
function UpdateCurrentSelectedRadioPlayer() {
    const rbs = document.querySelectorAll('input[name="playerSelect"]');
    for (var i = 0; i < rbs.length; i++) {
        if (rbs[i].checked) {
            currentSelectedRadioPlayer = rbs[i].id;
        }
    }
    if (currentSelectedRadioPlayer != null) {
        document.getElementById('ConfirmPlayerButton').style = 'Display:unset; margin-top: 20px';
        document.getElementById('ConfirmPlayerButton').innerHTML = "Transfer to " + lastKnownCharacterList[currentSelectedRadioPlayer]['CharacterName']
    }
    else {
        document.getElementById('ConfirmPlayerButton').style = 'Display:none;';
    }
}


var spellInspecting = -1;
function EditSpellButton(spellKey) {
    if (itemList[itemIDInspecting]['Spells'][spellKey] == null)
        return;
    editSpellModal.style.display = "block";
    spellInspecting = spellKey;

    document.getElementById("inspectSpellName").textContent = itemList[itemIDInspecting]['Spells'][spellKey]['SpellName'];
    document.getElementById("inspectSpellEffect").textContent = itemList[itemIDInspecting]['Spells'][spellKey]['SpellEffect'];
    document.getElementById("inspectSpellLevel").textContent = SafeParseInt(itemList[itemIDInspecting]['Spells'][spellKey]['SpellLevel']);
}

var traitInspecting = -1;
function EditTraitButton(traitKey) {
    if (traitList[traitKey] == null)
        return;
    traitInspecting = traitKey;
    editTraitModal.style.display = "block";
    document.getElementById("inspectTraitName").textContent = traitList[traitKey]['TraitName'];
    document.getElementById("inspectTraitEffect").textContent = traitList[traitKey]['TraitEffect'];
}

document.getElementById("RemoveTraitButton").addEventListener("click", function (event) {
    if (traitInspecting == -1)
        return;
    if (traitList[traitInspecting] == null)
        return;
    ConfirmWindowPopup("Are you sure you wish to remove the trait " + traitList[traitInspecting]['TraitName'] + "?", function () {
        AddToLog(lastKnownVariables['CharacterName'] + " removed their " + traitList[traitInspecting]['TraitName'] + " trait.");
        RemoveCharacterElement("Traits/" + traitInspecting);
        editTraitModal.style.display = "none";
    });
});

//Adds a new spell to the spell list and updates in database
function AddTrait(traitToAdd, inspectAfter = false) {
    var newTraitID = GetUniqueID();
    traitList[newTraitID] = traitToAdd;
    UpdateCharacterElement("Traits/" + newTraitID, traitToAdd);

    if (inspectAfter)
        EditTraitButton(newTraitID);
    else {
        AddToLog(lastKnownVariables['CharacterName'] + " now has the " + traitToAdd['TraitName'] + " trait.");
    }
}

document.getElementById("RemoveSpellButton").addEventListener("click", function (event) {
    if (spellInspecting == -1)
        return;
    if (itemList[itemIDInspecting] == null)
        return;
    if (itemList[itemIDInspecting]['Spells'] == null)
        return;
    if (itemList[itemIDInspecting]['Spells'][spellInspecting] == null)
        return;
    ConfirmWindowPopup("Are you sure you wish to remove the spell " + itemList[itemIDInspecting]['Spells'][spellInspecting]['SpellName'] + "?", function () {
        delete itemList[itemIDInspecting]['Spells'][spellInspecting];
        editSpellModal.style.display = "none";
        RebuildItemSpellList();
    });
});

function SaveEdittedSpell() {
    if (spellInspecting == -1)
        return;
    if (itemList[itemIDInspecting] == null)
        return;
    if (itemList[itemIDInspecting]['Spells'] == null)
        return;
    if (itemList[itemIDInspecting]['Spells'][spellInspecting] == null)
        return;

    var spellName = LimitStringLength(document.getElementById("inspectSpellName").textContent, 250);
    if (spellName == null || spellName == "")
        return;
    var spellEffect = LimitStringLength(document.getElementById("inspectSpellEffect").textContent, 500);
    if (spellEffect == null || spellEffect == "")
        return;

    itemList[itemIDInspecting]['Spells'][spellInspecting]['SpellName'] = spellName;
    itemList[itemIDInspecting]['Spells'][spellInspecting]['SpellEffect'] = spellEffect;
    var spellLevel = SafeParseInt(document.getElementById("inspectSpellLevel").textContent);
    itemList[itemIDInspecting]['Spells'][spellInspecting]['SpellLevel'] = spellLevel

    if (spellLevel > 0) {
        if (lastKnownVariables['Gold'] - (spellLevel * 200) >= 0)
            ConfirmWindowPopup("Writing down a spell costs 200GP per spell level, do you wish to pay " + (spellLevel * 200) + "gp?", function () {
                UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] - (spellLevel * 200)));
                InformationAlert(lastKnownVariables['CharacterName'] + " paid " + (spellLevel * 200) + "gp to write down the spell " + spellName + " into " + itemList[itemIDInspecting]['ItemName']);
            });
        else
            NegativeAlert("Writing down a spell costs 200GP per spell level but you don't have enough (" + lastKnownVariables['Gold'] + "gp). The spell is still updated.");
    }

    spellInspecting = -1;
    RebuildItemSpellList();
}

function SavePresetTrait(newTrait) {
    document.getElementById("inspectTraitName").textContent = newTrait['TraitName'];
    document.getElementById("inspectTraitEffect").textContent = newTrait['TraitEffect'];
    SaveEdittedTrait();
    editTraitModal.style.display = "none";
}

function SaveEdittedTrait() {
    if (traitInspecting == -1)
        return;
    if (traitList[traitInspecting] == null)
        return;

    var traitName = LimitStringLength(document.getElementById("inspectTraitName").textContent, 250);
    if (traitName == null || traitName == "")
        return;
    var traitEffect = LimitStringLength(document.getElementById("inspectTraitEffect").textContent, 500);
    if (traitEffect == null || traitEffect == "")
        return;

    var hasChanges = false;

    if (traitName != traitList[traitInspecting]['TraitName']) {
        traitList[traitInspecting]['TraitName'] = traitName;
        hasChanges = true;
    }
    if (traitEffect != traitList[traitInspecting]['TraitEffect']) {
        traitList[traitInspecting]['TraitEffect'] = traitEffect;
        hasChanges = true;
    }
    if (hasChanges) {
        AddToLog(lastKnownVariables['CharacterName'] + " updated their " + traitList[traitInspecting]['TraitName'] + " trait.");
        UpdateCharacterElement("Traits/" + traitInspecting, traitList[traitInspecting]);
    }

    traitInspecting = -1;
}

function SetRoomNameAndReload(_newRoomName) {
    if ('URLSearchParams' in window) {
        var searchParams = new URLSearchParams(window.location.search);
        searchParams.set("partyID", _newRoomName);
        window.location.search = searchParams.toString();
    }
}

//This rebuilds the list of preset spells
function UpdatePresetTraitList() {
    //Add all preset items to the search list
    var searchTraitList = Object.keys(databaseCharacterGenerator['GeneratedTraits']);
    var ul = document.getElementById("searchTraitList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (let i = 0; i < searchTraitList.length; i++) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var completeTraitName = "";
        var traitEffect = databaseCharacterGenerator['GeneratedTraits'][i]['TraitEffect'];
        //Spell name
        completeTraitName = '<a nohref><div class = "SearchRowWide"> <b class="BoldTitle">' + databaseCharacterGenerator['GeneratedTraits'][i]['TraitName'] + '</b></div>';

        //Spell effect
        if (traitEffect == null)
            traitEffect = "-";
        completeTraitName += '<div class= "SearchRowWide">' + traitEffect + '</div>';

        li.innerHTML = completeTraitName;

        li.addEventListener("click", function (event) {
            SavePresetTrait(databaseCharacterGenerator['GeneratedTraits'][i]);
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    updateSearchList("searchTraitInput", "searchTraitList");
}

function GetSpellEffectWithX(stringToConvert, currentWil) {
    var WIL = SafeParseInt(currentWil);
    var convertedWil = Math.ceil(WIL * .5);
    return stringToConvert.replace('$', "<i>$(" + convertedWil + "</i>)");
}


document.getElementById("createNewItemButton").addEventListener("click", function (event) {
    var emptyItem = {};
    emptyItem['ItemName'] = "Custom item";
    emptyItem['ExtraInfo'] = "";
    emptyItem['BoxSize'] = 1;
    emptyItem['ItemAmount'] = 1;
    emptyItem['IsBroken'] = false;
    emptyItem['WeaponValue'] = 0;
    emptyItem['ArmorValue'] = 0;
    emptyItem['DamageReduction'] = 0;
    emptyItem['DepletableLightDice'] = 0;
    emptyItem['PermanentLightDice'] = 0;
    emptyItem['ArcaneBlocks'] = 0;
    emptyItem['ArcaneStrikes'] = 0;
    emptyItem['IsMagical'] = false;
    emptyItem['IsEquipped'] = false;
    AddItem(emptyItem, false, true, false);
});


//This rebuilds the list of preset items
function UpdatePresetItemList() {
    //Add all preset items to the search list
    var ul = document.getElementById("searchItemList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (let i = 0; i < Object.keys(databasePresetItems).length; i++) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var completeItemName = "";
        var extraInfo = databasePresetItems[i]['ExtraInfo'];
        //Item name
        completeItemName = '<a nohref><div class = "SearchRowWide"> <b class="BoldTitle">' + databasePresetItems[i]['ItemName'] + '</b></div>';

        //Extra info
        if (extraInfo == null)
            extraInfo = "";
        completeItemName += '<div class= "SearchRowWide">' + extraInfo + '</div>';

        //Item size
        var itemSize = SafeParseInt(databasePresetItems[i]['BoxSize'], 1, 10);
        if (itemSize <= 0) itemSize = 1;
        if (itemSize > 1)
            completeItemName += '<div class= "SearchRowNarrow">' + itemSize + ' slots</div>';
        else
            completeItemName += '<div class= "SearchRowNarrow">' + itemSize + ' slot</div>';

        //Item cost
        var itemPrice = SafeParseInt(databasePresetItems[i]['ItemValue']);
        completeItemName += '<div class= "SearchRowNarrow">' + itemPrice + ' gold</div></a>';


        li.innerHTML = completeItemName;

        li.addEventListener("click", async function (event) {

            const { isConfirmed, value } = await Swal.fire({
                title: 'Buy items',
                showCancelButton: true,
                confirmButtonText: 'OK',              // overwritten dynamically
                cancelButtonText: 'Cancel',

                html: `
    <label for="swal-number">Amount (1–10)</label>
    <select id="swal-number" class="swal2-input">
      ${[...Array(10)].map((_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}
    </select>

    <!-- === Action radio group === -->
<div id="action-group"
     style="
       display: flex;
       flex-direction: column;
       gap: 0.25rem;
       margin-top: 0.75rem;
       width: max-content;
       text-align: left;
       margin-left: auto;
       margin-right: auto;
     ">
      <label><input type="radio" name="swal-action" value="add"    checked> Add</label>
      <label><input type="radio" name="swal-action" value="buy">   Buy</label>
      <label><input type="radio" name="swal-action" value="supply"> Use supply from inventory</label>
    </div>

    <p id="cost-info" style="font-style: italic;margin-top:2.25rem;"></p>
  `,

                focusConfirm: false,

                didOpen: () => {
                    const numberSel = document.getElementById('swal-number');
                    const costInfo = document.getElementById('cost-info');
                    const confirmBtn = Swal.getConfirmButton();
                    const actionRadios = document.querySelectorAll('input[name="swal-action"]');
                    const purchaseText = document.getElementById('PurchaseItemText');  // still used for plural

                    const updateUI = () => {
                        const amount = +numberSel.value;
                        const amountText = amount > 1 ? amount : '';
                        const action = document.querySelector('input[name="swal-action"]:checked').value;
                        const totalCost = amount * SafeParseInt(databasePresetItems[i].ItemValue);
                        const totalBoxSz = amount * SafeParseInt(databasePresetItems[i].BoxSize);
                        const canFit = totalBoxSz <= (OpenInventorySlots + (action === 'supply' ? 1 : 0)); //Add one to carryingcapacity if changing supply as the supply takes up one slot
                        const titleEl = Swal.getTitle();

                        /* ---- Dynamic title ---- */
                        if (titleEl) {
                            if (action === 'buy') {
                                titleEl.textContent = `Buying ${amountText} ${databasePresetItems[i].ItemName}`;
                            } else if (action === 'supply') {
                                titleEl.textContent = `Converting supply ➜ ${amountText} ${databasePresetItems[i].ItemName}`;
                            } else {
                                titleEl.textContent = `Adding ${amountText} ${databasePresetItems[i].ItemName}`;
                            }
                        }

                        /* ---- Cost / info message ---- */
                        costInfo.style.color = '';   // reset
                        if (action === 'buy') {
                            const canAfford = totalCost <= lastKnownVariables.Gold;
                            costInfo.textContent = `This will cost ${totalCost} gold.${canAfford ? '' : " You can't afford this."}`;
                            costInfo.style.color = canAfford ? '' : 'red';
                            confirmBtn.textContent = 'BUY';
                            confirmBtn.style.display = canAfford && canFit ? '' : 'none';
                        } else if (action === 'supply') {

                            var supplyToRemove = null;
                            for (const [key, value] of Object.entries(itemList)) {
                                if (value['ItemName'] == "Supply" || value['ItemName'] == "supply")
                                    supplyToRemove = key;
                            }
                            if (supplyToRemove != null)
                                costInfo.innerHTML = `A supply will be consumed to create a ${databasePresetItems[i].ItemName}.<br>(Confirm with your DM if this item is allowed).${canFit ? '' : " This won't fit in your inventory."}`;
                            else
                                costInfo.innerHTML = `You don't have a supply in your inventory to turn into ${databasePresetItems[i].ItemName}.`;

                            costInfo.style.color = (supplyToRemove != null) ? '' : 'red';
                            confirmBtn.textContent = 'SUPPLY';
                            confirmBtn.style.display = canFit && (supplyToRemove != null) ? '' : 'none';
                        } else { // add
                            costInfo.textContent = `You aren't paying for this item.${canFit ? '' : " This won't fit in your inventory."}`;
                            confirmBtn.textContent = 'ADD';
                            confirmBtn.style.display = canFit ? '' : 'none';
                        }
                    };

                    /* Listeners */
                    numberSel.addEventListener('change', updateUI);
                    actionRadios.forEach(r => r.addEventListener('change', updateUI));

                    updateUI(); // first paint
                },

                preConfirm: () => ({
                    amount: +document.getElementById('swal-number').value,
                    action: document.querySelector('input[name="swal-action"]:checked').value
                })
            });

            if (isConfirmed && value) {
                // value.action is "add" | "supply" | "buy"
                var isBuying = false;
                if (value.action == 'buy')
                    isBuying = true;
                if (value.action == 'supply') {
                    var supplyToRemove = null;
                    for (const [key, value] of Object.entries(itemList)) {
                        if (value['ItemName'] == "Supply" || value['ItemName'] == "supply")
                            supplyToRemove = key;
                    }
                    if (supplyToRemove == null) {
                        NegativeAlert("You don't have any supplies to use!");
                        return;
                    }
                    RemoveItem(supplyToRemove);
                }
                var itemToAdd = databasePresetItems[i];
                itemToAdd['ItemAmount'] = value.amount;
                AddItem(itemToAdd, /*purchase?*/isBuying, false, true);
            }
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    updateSearchList("searchItemInput", "searchItemList");
}

//This rebuilds the list of preset spells
function UpdatePresetEnemyList() {
    //Add all preset items to the search list
    var searchEnemyList = Object.keys(databasePresetEnemies);

    var ul = document.getElementById("searchEnemyList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (let i = 0; i < searchEnemyList.length; i++) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var completeEnemyName = "";
        var enemyName = databasePresetEnemies[i]['EnemyName'];
        var hd = SafeParseInt(databasePresetEnemies[i]['HD']);
        var armor = SafeParseInt(databasePresetEnemies[i]['Armor']);
        var skillLevel = SafeParseInt(databasePresetEnemies[i]['Skill']);
        var morale = SafeParseInt(databasePresetEnemies[i]['Morale']);

        completeEnemyName = '<a nohref><div class = "SearchRowWide">' + enemyName + '</div>';
        completeEnemyName += '<div class= "SearchRowNarrow">' + hd + ' HD</div>';
        completeEnemyName += '<div class= "SearchRowNarrow">' + armor + ' Armor</div>';
        completeEnemyName += '<div class= "SearchRowNarrow">' + skillLevel + ' Skill</div>';
        completeEnemyName += '<div class= "SearchRowNarrow">' + morale + ' Morale</div>';

        li.innerHTML = completeEnemyName;

        li.addEventListener("click", function () {
            AddEnemyFromDatabase(i);
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    updateSearchList("searchEnemyInput", "searchEnemyList");
}

//This rebuilds the list of preset spells
function UpdatePresetSpellList(addAsScroll) {
    //Add all preset items to the search list
    var searchSpellList = Object.keys(databasePresetSpells);
    var ul = document.getElementById("searchSpellList");
    while (ul.firstChild) {
        ul.removeChild(ul.firstChild);
    }

    for (let i = 0; i < searchSpellList.length; i++) {
        var li = document.createElement("li");
        li.appendChild(document.createTextNode(''));
        var completeSpellName = "";
        var spellName = databasePresetSpells[i]['SpellName'];
        var spellEffect = databasePresetSpells[i]['SpellEffect'];
        var spellLevel = SafeParseInt(databasePresetSpells[i]['SpellLevel']);
        //Spell name
        completeSpellName = '<a nohref><div class = "SearchRowWide"> <b class="BoldTitle">' + spellName + ' (lvl ' + spellLevel + ')</b></div>';

        //Spell effect
        if (spellEffect == null)
            spellEffect = "-";
        completeSpellName += '<div class= "SearchRowWide">' + spellEffect + '</div>';

        li.innerHTML = completeSpellName;

        li.addEventListener("click", function () {
            EditAndSavePresetSpell(i);
        });

        ul.appendChild(li);
    }

    //Update the list for the first time
    updateSearchList("searchSpellInput", "searchSpellList");
}

function EditAndSavePresetSpell(i) {
    document.getElementById("inspectSpellName").textContent = databasePresetSpells[i]['SpellName'];
    document.getElementById("inspectSpellEffect").textContent = databasePresetSpells[i]['SpellEffect'];
    document.getElementById("inspectSpellLevel").textContent = databasePresetSpells[i]['SpellLevel'];
    SaveEdittedSpell();
    editSpellModal.style.display = "none";
}

// When the user clicks anywhere outside of the modal, close it
window.addEventListener('mousedown', function (ev) {
    if (event.target == inspectItemModal) {
        SaveItem();
    }
    if (event.target == levelupModal) {
        levelupModal.style.display = "none";
    }
    if (event.target == editTraitModal) {
        SaveEdittedTrait();
        editTraitModal.style.display = "none";
    }
    if (event.target == editSpellModal) {
        SaveEdittedSpell();
        editSpellModal.style.display = "none";
    }
    if (event.target == playerSelectModal) {
        playerSelectModal.style.display = "none";
    }
    if (event.target == createCharacterModal) {
        createCharacterModal.style.display = "none";
    }
    if (event.target == GMToolsModal) {
        GMToolsModal.style.display = "none";
    }
});

//Ask users if they want to destroy/sell selected item
document.getElementById("DestroyInspectingItemButton").addEventListener("click", function (event) {
    ConfirmDestroyInspectingItem();
});

document.getElementById("SellInspectingItemButton").addEventListener("click", function (event) {
    SellCurrentItem();
});

async function SellCurrentItem() {
    var itemName = itemList[itemIDInspecting]['ItemName'];
    var itemAmount = SafeParseInt(itemList[itemIDInspecting]['ItemAmount']);

    var sellAmount = 1;
    if (itemAmount > 1) {
        const { value: sellAmountQuerry } = await Swal.fire({
            input: "number",
            inputLabel: "How many " + itemName + " do you wish to sell? You have " + itemAmount + ".",
            inputPlaceholder: "How many?"
        });
        if (sellAmountQuerry) {
            sellAmount = SafeParseInt(sellAmountQuerry);
            if (sellAmount > itemAmount)
                sellAmount = itemAmount;
            if (sellAmount < 1)
                return;
        }
    }

    var sellValue = 0;
    const { value: url } = await Swal.fire({
        input: "number",
        inputLabel: "Sell " + itemName + " for how much?",
        inputPlaceholder: "How much?"
    });
    if (url) {
        sellValue = SafeParseInt(url);
        if (sellValue > 0) {
            UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] + (sellValue  * sellAmount), 0, 9999999));
            inspectItemModal.style.display = "none";
            RemoveItem(itemIDInspecting, sellAmount);
            AddToLog(lastKnownVariables['CharacterName'] + " sold " + (sellAmount > 1 ? (sellAmount + " ") : "") + itemName + " for " + sellValue + "gp"+(sellAmount>1 ? " each" : "")+".");
        }
    }
}

document.getElementById("AddToTreasurePileButton").addEventListener("click", function (event) {
    var itemName = itemList[itemIDInspecting]['ItemName'];
    ConfirmWindowPopup("Are you sure you wish to add " + itemName + " to the treasure pile?", function () {
        push(ref(db, 'Parties/' + partyID + '/GameMaster/Session/Treasure'), itemList[itemIDInspecting]);
        inspectItemModal.style.display = "none";
        RemoveItem(itemIDInspecting);
        AddToLog(lastKnownVariables['CharacterName'] + " added " + itemName + " to the treasure pile.");
    });
});

async function ConfirmDestroyInspectingItem() {
    var itemName = itemList[itemIDInspecting]['ItemName'];
    if (SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99) > 1) {
        const { value: url } = await Swal.fire({
            input: "number",
            inputLabel: "How many of " + itemName + " do you wish to remove? You have " + SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99) + ".",
            inputPlaceholder: "How many to remove?"
        });
        if (url) {
            var amountToRemove = SafeParseInt(url);
            if (amountToRemove < 1 || amountToRemove > SafeParseInt(itemList[itemIDInspecting]['ItemAmount'], 1, 99)) {
                NegativeAlert("You don't have that many");
                return;
            }

            inspectItemModal.style.display = "none";
            RemoveItem(itemIDInspecting, amountToRemove);
            AddToLog(lastKnownVariables['CharacterName'] + " removed " + amountToRemove + " " + itemName + " from their inventory.");
        }
        return;
    }

    ConfirmWindowPopup("Do you want to drop " + itemName + " and lose it forever?", function () {
        inspectItemModal.style.display = "none";
        RemoveItem(itemIDInspecting);
        AddToLog(lastKnownVariables['CharacterName'] + " removed " + itemName + " from their inventory.");
    });
}

function AddItem(itemToAdd, deduceFromGold, inspectItemAfter, addToLog) {

    //Check if need to pay and if player has enough
    var amountToAdd = SafeParseInt(itemToAdd['ItemAmount'], 1, 99);
    var combinedItemValue = amountToAdd * SafeParseInt(itemToAdd['ItemValue']);
    var combinedItemSizes = amountToAdd * SafeParseInt(itemToAdd['BoxSize']);

    if (deduceFromGold && lastKnownVariables['Gold'] < combinedItemValue) {
        NegativeAlert("You need " + (combinedItemValue - lastKnownVariables['Gold']) + " more gold to purchase " + (amountToAdd > 1 ? "these items." : "this item"), "Not enough gold");
        return false;
    }

    //Check if there is a spot to add a new item else display alert      
    if (OpenInventorySlots < combinedItemSizes) {
        NegativeAlert("Drop or sell items to make room for more.", "Inventory too full"); //TODO: You only have room for x amount
        return false;
    }
    else {
        if (deduceFromGold) {
            var newGoldAmount = lastKnownVariables['Gold'] - combinedItemValue;
            UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));
        }
        var existingItemID = GetExistingItemID(itemToAdd);
        if (existingItemID != "") {
            console.log("Item already exists adding " + amountToAdd + " to " + SafeParseInt(itemList[existingItemID]['ItemAmount'], 1, 99));
            itemList[existingItemID]['ItemAmount'] = SafeParseInt(itemList[existingItemID]['ItemAmount'], 1, 99) + amountToAdd;
            UpdateCharacterElement("Items/" + existingItemID, itemList[existingItemID]);
        }
        else {
            UpdateCharacterElement("Items/" + GetUniqueID(), itemToAdd);
        }

        if (addToLog) {
            if (deduceFromGold)
                AddToLog(lastKnownVariables['CharacterName'] + " bought " + (amountToAdd > 1 ? (amountToAdd + " ") : "") + itemToAdd['ItemName']);
            else
                AddToLog(lastKnownVariables['CharacterName'] + " added " + (amountToAdd > 1 ? (amountToAdd + " ") : "") + itemToAdd['ItemName'] + " to their inventory.");
        }
        //Inspect the item is inspect item is ticked    
        if (inspectItemAfter)
            InspectItem(randomItemID);
        return true;
    }
}

function GetExistingItemID(itemToCheck, keyToSkip = "") {

    var itemIDToReturn = "";
    for (const [key, value] of Object.entries(itemList)) {
        if (keyToSkip == key)
            continue;
        var thisItemExists = true;
        if (SafeParseBool(value['IsBroken']) != SafeParseBool(itemToCheck['IsBroken'])) thisItemExists = false;
        if (SafeParseBool(value['IsEquipped']) != SafeParseBool(itemToCheck['IsEquipped'])) thisItemExists = false;
        if (SafeParseBool(value['IsMagical']) != SafeParseBool(itemToCheck['IsMagical'])) thisItemExists = false;
        if (SafeParseInt(value['BoxSize']) != SafeParseInt(itemToCheck['BoxSize'])) thisItemExists = false;
        if (value['ItemName'] != itemToCheck['ItemName']) thisItemExists = false;
        if (SafeParseInt(value['ArcaneBlocks']) != SafeParseInt(itemToCheck['ArcaneBlocks'])) thisItemExists = false;
        if (SafeParseInt(value['ArcaneStrikes']) != SafeParseInt(itemToCheck['ArcaneStrikes'])) thisItemExists = false;
        if (SafeParseInt(value['ArmorValue']) != SafeParseInt(itemToCheck['ArmorValue'])) thisItemExists = false;
        if (SafeParseInt(value['WeaponValue']) != SafeParseInt(itemToCheck['WeaponValue'])) thisItemExists = false;
        if (SafeParseInt(value['DepletableLightDice']) != SafeParseInt(itemToCheck['DepletableLightDice'])) thisItemExists = false;
        if (SafeParseInt(value['PermanentLightDice']) != SafeParseInt(itemToCheck['PermanentLightDice'])) thisItemExists = false;

        if (thisItemExists)
            itemIDToReturn = key;
    }
    return itemIDToReturn;
}

//Instantly remove an item (Use -1 amount to remove all)
function RemoveItem(itemToRemove, amount = 1) {
    var amountRemoved = amount;
    if (SafeParseInt(itemList[itemToRemove]['ItemAmount']) > amount || amount < 0) {
        itemList[itemToRemove]['ItemAmount'] = SafeParseInt(itemList[itemToRemove]['ItemAmount'], 1, 99) - amount;
    }
    else {
        amountRemoved = SafeParseInt(itemList[itemToRemove]['ItemAmount']);
        delete itemList[itemToRemove];
    }
    UpdateCharacterElement("Items", itemList);
    if (itemIDInspecting == itemToRemove)
        itemIDInspecting = -1;
    return amountRemoved;
}

var statsDict = {
    BoxSize: {
        Title: "Item size",
        Description: "Size of the box in the inventory."
    },
    ItemAmount: {
        Title: "Item amount",
        Description: "How many of this item you have."
    },
    WeaponValue: {
        Title: "Damage",
        Description: "The base power or effectiveness of the character's weapon."
    },
    ArmorValue: {
        Title: "Armor",
        Description: "The character's ability to reduce incoming damage."
    },
    DamageReduction: {
        Title: "Damage reduction",
        Description: "Lowers incoming damage."
    },
    DepletableLightDice: {
        Title: "Light Dice",
        Description: "Number of light dice available that can be depleted during use."
    },
    PermanentLightDice: {
        Title: "Permanent light",
        Description: "Light dice that persist and don’t get consumed after use."
    },
    ArcaneBlocks: {
        Title: "Arcane blocks",
        Description: "Block an attack completely."
    },
    ArcaneStrikes: {
        Title: "Arcane strikes",
        Description: "Guaranteed hit."
    }
};

Object.keys(statsDict).forEach(key => {
    const button = document.getElementById("inspectItem" + key);
    if (button && button.parentElement) {
        button.parentElement.addEventListener("click", function () {
            EditStat(key);
        });
    }
});

async function EditStat(statName) {
    const stat = statsDict[statName];
    if (!stat)
        return;

    const { value: url } = await Swal.fire({
        input: "number",
        inputLabel: stat.Title,
        inputPlaceholder: "Enter new value"
    });
    if (url) {
        itemList[itemIDInspecting][statName] = parseInt(url);
        SetItemStatBlock(statName);
    }
}

//Save the information on the modal to the item and push to database
function SaveItem() {
    var itemName = LimitStringLength(document.getElementById("inspectItemName").textContent);
    var itemExtraInfo = LimitStringLength(document.getElementById("inspectItemExtraInfo").textContent, 300);
    var itemIsBroken = SafeParseBool(document.getElementById("itemIsBroken").checked);
    var itemIsMagical = SafeParseBool(document.getElementById("itemIsMagical").checked);
    var itemIsEquipped = SafeParseBool(document.getElementById("itemIsEquipped").checked);

    if (SafeParseInt(itemList[itemIDInspecting]['BoxSize']) < 1) {
        NegativeAlert("Item must have at least a size of 1.", "Item too small");
        return;
    }
    if (SafeParseInt(itemList[itemIDInspecting]['ItemAmount']) < 1) {
        NegativeAlert("You've entered 0 as item amount. If you wish to remove the item use 'Destroy item'.", "Can't be 0");
        return;
    }
    if (itemName.length < 1) {
        NegativeAlert("Item doesn't have a name.", "No name");
        return;
    }

    var newTotalBoxSize = 0;
    for (const [key, value] of Object.entries(itemList)) {
        newTotalBoxSize += (SafeParseInt(value['BoxSize']) * SafeParseInt(value['ItemAmount'], 1, 99));
    }
    console.log("newTotalBoxSize: " + newTotalBoxSize + " and CarryingCapacity: " + CarryingCapacity);
    if (newTotalBoxSize > CarryingCapacity) {
        NegativeAlert("With the new item size you've entered, this item will not fit in your inventory.", "New item too large");
        return;
    }
    inspectItemModal.style.display = "none";
    var armorChange = 0;
    if (itemIDInspecting != null) {
        var oldItemName = itemList[itemIDInspecting]['ItemName'];
        itemList[itemIDInspecting]['ItemName'] = itemName;
        itemList[itemIDInspecting]['ExtraInfo'] = itemExtraInfo;
        itemList[itemIDInspecting]['IsBroken'] = itemIsBroken;

        //If a new piece of armor is equipped
        if (!itemList[itemIDInspecting]['IsEquipped'] && itemIsEquipped) {
            armorChange = SafeParseInt(itemList[itemIDInspecting]['ArmorValue']);
        }

        //If an equipped piece of armor has its armor value changed
        if (itemList[itemIDInspecting]['IsEquipped'] && itemIsEquipped) {
            armorChange = SafeParseInt(itemList[itemIDInspecting]['ArmorValue']) - oldInspectItemArmorValue;
        }

        itemList[itemIDInspecting]['IsEquipped'] = itemIsEquipped;
        itemList[itemIDInspecting]['IsMagical'] = itemIsMagical;

        if (oldItemName != itemList[itemIDInspecting]['ItemName']) {
            if (oldItemName == "Custom item")
                AddToLog(lastKnownVariables['CharacterName'] + " added " + itemList[itemIDInspecting]['ItemName'] + " to their inventory.");
            else
                AddToLog(lastKnownVariables['CharacterName'] + " changed " + oldItemName + " into " + itemList[itemIDInspecting]['ItemName'] + ".");
        }
        UpdateCharacterElement("Items/" + itemIDInspecting, itemList[itemIDInspecting]);
    }
    itemIDInspecting = -1;

    if (armorChange != 0) {
        if (lastKnownVariables['Armor']['Current'] >= lastKnownVariables['Armor']['Max'] && armorChange < 0) {
            //Dont ask to lower, it has to lower
            return;
        }
        ConfirmWindowPopup("You've equipped or changed some armor, do you wish to" + (armorChange > 0 ? (" add " + armorChange + " to your current armor?") : (" remove " + (Math.abs(armorChange)) + " from your current armor?")), function () {

            InformationAlert("Your new current armor is " + (lastKnownVariables['Armor']['Current'] + armorChange) + ".", "Current armor updated", false);
            UpdateCharacterElement("CurrentArmor", SafeParseInt(lastKnownVariables['Armor']['Current']) + armorChange, true);
        });
    }
}

const editableElements = document.querySelectorAll('.editable');
// Loop through each element and add event listeners
editableElements.forEach(editableDiv => {
    // Prevent Enter key and unwanted characters
    editableDiv.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
            event.preventDefault(); // Prevent Enter key behavior (new lines)
        }

        const invalidKeys = [
            'Control', 'Alt', 'Shift', 'Meta',
            'ArrowUp', 'ArrowDown', 'Tab', 'Escape', 'Insert'
        ];

        if (invalidKeys.includes(event.key)) {
            event.preventDefault();
        }
    });

    // Prevent pasted text from retaining formatting
    editableDiv.addEventListener('paste', function (event) {
        event.preventDefault(); // Prevent the default paste behavior

        // Get the plain text version of the clipboard data
        const text = event.clipboardData.getData('text/plain');

        // Insert the plain text into the editable area
        document.execCommand('insertText', false, text);
    });
});


//Item inspect modal
var itemIDInspecting = -1;
var oldInspectItemArmorValue = 0;
var inspectItemModal = document.getElementById("inspectItemModal");
function InspectItem(itemToInspect) {
    itemIDInspecting = itemToInspect;

    if (itemList[itemIDInspecting] != null) {
        document.getElementById("inspectItemName").textContent = itemList[itemIDInspecting]['ItemName'] != null ? itemList[itemIDInspecting]['ItemName'] : "Item name";
        document.getElementById("inspectItemExtraInfo").textContent = itemList[itemIDInspecting]['ExtraInfo'] != null ? itemList[itemIDInspecting]['ExtraInfo'] : "";

        oldInspectItemArmorValue = SafeParseInt(itemList[itemIDInspecting]['ArmorValue']);
        SetItemStatBlock('ArmorValue');
        SetItemStatBlock('DamageReduction');
        SetItemStatBlock('WeaponValue');
        SetItemStatBlock('BoxSize',1);
        SetItemStatBlock('ItemAmount',1);
        SetItemStatBlock('DepletableLightDice');
        SetItemStatBlock('PermanentLightDice');
        SetItemStatBlock('ArcaneBlocks');
        SetItemStatBlock('ArcaneStrikes');

        document.getElementById("itemIsBroken").checked = itemList[itemIDInspecting]['IsBroken'] != null ? itemList[itemIDInspecting]['IsBroken'] : false;
        document.getElementById("itemIsMagical").checked = itemList[itemIDInspecting]['IsMagical'] != null ? itemList[itemIDInspecting]['IsMagical'] : false;
        document.getElementById("itemIsEquipped").checked = itemList[itemIDInspecting]['IsEquipped'] != null ? itemList[itemIDInspecting]['IsEquipped'] : false;
        RebuildItemSpellList();
        inspectItemModal.style.display = "block";
    }
}

function SetItemStatBlock(elementID,minAmount = 0) {

    var intValue = SafeParseInt(itemList[itemIDInspecting][elementID]);
    if (intValue < minAmount)
        intValue = minAmount;
    itemList[itemIDInspecting][elementID] = intValue;
    document.getElementById("inspectItem" + elementID).textContent = intValue;
    document.getElementById("inspectItem" + elementID).parentElement.style = "opacity: " + (intValue > 0 ? "1" : ".4");
}

var enemyStatblocks = {
    Wounds: {
        Title: "Wounds",
        Description: "How many wounds this enemy has currently."
    },
    HD: {
        Title: "HD",
        Description: "How many Hit Dice this enemy has."
    },
    Armor: {
        Title: "Armor",
        Description: "How much armor this enemy has currently."
    },
    DamageReduction: {
        Title: "Armor",
        Description: "The character's ability to reduce incoming damage."
    },
    Skill: {
        Title: "Skill",
        Description: "The skill of this enemy."
    },
    Morale: {
        Title: "Morale",
        Description: "How likely this enemy is to skedaddle."
    }
};

Object.keys(enemyStatblocks).forEach(key => {
    const button = document.getElementById("inspectEnemyStat" + key);
    if (button && button.parentElement) {
        button.parentElement.addEventListener("click", function () {
            EditEnemyStat(key);
        });
    }
});

async function EditEnemyStat(statName) {
    const stat = enemyStatblocks[statName];
    if (!stat)
        return;

    const { value: url } = await Swal.fire({
        input: "number",
        inputLabel: stat.Title,
        inputPlaceholder: "Enter new value"
    });
    if (url) {
        activeEnemies[selectedEnemy][statName] = parseInt(url);
        SetEnemyStatBlock(statName, parseInt(url));
        UpdateEnemy(selectedEnemy, activeEnemies[selectedEnemy]);
    }
}

document.getElementById("inspectEnemyStatIsKilled").onchange = ToggledEnemyDead;
function ToggledEnemyDead() {
    activeEnemies[selectedEnemy]['IsDead'] = SafeParseBool(document.getElementById("inspectEnemyStatIsKilled").checked);
    UpdateEnemy(selectedEnemy, activeEnemies[selectedEnemy]);
}

function SetEnemyStatBlock(elementID, currentStat) {
    document.getElementById("inspectEnemyStat" + elementID).textContent = currentStat;
    document.getElementById("inspectEnemyStat" + elementID).parentElement.style = "opacity: " + (currentStat > 0 ? "1" : ".4");
}

var spellsOnItemAmount = 0;
function RebuildItemSpellList() {
    document.getElementById('SpellsOnItemList').innerHTML = "";
    spellsOnItemAmount = 0;
    if (itemList[itemIDInspecting]['Spells'] != null)
        for (const [key, value] of Object.entries(itemList[itemIDInspecting]['Spells'])) {
            AddSpellToInspectItem(value['SpellName'], value['SpellEffect'], SafeParseInt(value['SpellLevel']), key);
        }
}

//Level up modal
var levelupModal = document.getElementById("levelUpModal");
document.getElementById("LevelupButton").addEventListener("click", function (event) {

    if (lastKnownVariables['HD'] >= 10) {
        ConfirmWindowPopup("You're about to level up to your 11th hit die, this will make your character retire! You can still find your character under the 'retired' characters.", function () {

            var newXP = lastKnownVariables['XP'] - GetNextLevelXP(lastKnownVariables['HD']);
            UpdateCharacterElement("XP", newXP);
            UpdateCharacterElement("HD", 11, true);
            UpdateCharacterElement("characterState", "Retired", true);
            AddToLog(lastKnownVariables['CharacterName'] + " leveled up to 11 HD and retired!");
        });
        return;
    }

    if (lastKnownVariables['Stats']['STRDrain'] > 0 || lastKnownVariables['Stats']['DEXDrain'] > 0 || lastKnownVariables['Stats']['WILDrain'] > 0) {
        NegativeAlert("You've got stat drains, please take care of those before leveling up.", "You're drained...");
        return;
    }

    levelupModal.style.display = "block";

    document.getElementById("IncreaseSTRButtonLabel").textContent = (lastKnownVariables['Stats']['STR'] >= 8) ? "STR MAX" : "STR " + lastKnownVariables['Stats']['STR'] + " > " + (lastKnownVariables['Stats']['STR'] + 1);
    document.getElementById("IncreaseDEXButtonLabel").textContent = (lastKnownVariables['Stats']['DEX'] >= 8) ? "DEX MAX" : "DEX " + lastKnownVariables['Stats']['DEX'] + " > " + (lastKnownVariables['Stats']['DEX'] + 1);
    document.getElementById("IncreaseWILButtonLabel").textContent = (lastKnownVariables['Stats']['WIL'] >= 8) ? "WIL MAX" : "WIL " + lastKnownVariables['Stats']['WIL'] + " > " + (lastKnownVariables['Stats']['WIL'] + 1);

    var xpToSpend = GetNextLevelXP(lastKnownVariables['HD']);
    document.getElementById("XPToSpendText").textContent = "Spend " + xpToSpend + " xp to go from " + lastKnownVariables['HD'] + " HD to " + (lastKnownVariables['HD'] + 1) + "!";
});

//Confirm levelup    
document.getElementById("ConfirmLevelupButton").addEventListener("click", function (event) {
    var newXP = lastKnownVariables['XP'] - GetNextLevelXP(lastKnownVariables['HD']);
    var newHD = lastKnownVariables['HD'] + 1;

    if (document.getElementById('IncreaseSTRButton').checked) {
        if (lastKnownVariables['Stats']['STR'] >= 8) {
            NegativeAlert("You cannot go higher than 8 STR.", "Max level reached");
            return;
        }
        var newStr = lastKnownVariables['Stats']['STR'] + 1;
        UpdateCharacterElement("Stats/STR", newStr);
        AddToLog(lastKnownVariables['CharacterName'] + " leveled up and increase STR to " + newStr + "! They now have " + newHD + " HD.");
    }
    if (document.getElementById('IncreaseDEXButton').checked) {
        if (lastKnownVariables['Stats']['DEX'] >= 8) {
            NegativeAlert("You cannot go higher than 8 DEX.", "Max level reached");
            return;
        }
        var newDex = lastKnownVariables['Stats']['DEX'] + 1;
        UpdateCharacterElement("Stats/DEX", newDex);
        AddToLog(lastKnownVariables['CharacterName'] + " leveled up and increase DEX to " + newDex + "! They now have " + newHD + " HD.");
    }
    if (document.getElementById('IncreaseWILButton').checked) {
        if (lastKnownVariables['Stats']['WIL'] >= 8) {
            NegativeAlert("You cannot go higher than 8 WIL.", "Max level reached");
            return;
        }
        var newWil = lastKnownVariables['Stats']['WIL'] + 1;
        UpdateCharacterElement("Stats/WIL", newWil);
        AddToLog(lastKnownVariables['CharacterName'] + " leveled up and increase WIL to " + newWil + "! They now have " + newHD + " HD.");
    }

    levelupModal.style.display = "none";
    UpdateCharacterElement("XP", newXP);
    UpdateCharacterElement("HD", newHD, true);
});

//Create an character button dynamically.  
function addCharacterButton(id, characterInfo) {
    var buttonElement = document.createElement("Button");

    //Nameplate
    var namePlateElement = document.createElement("div");
    namePlateElement.className = "NamePanel";
    buttonElement.appendChild(namePlateElement);

    //Name
    var charNameElement = document.createElement("P");
    namePlateElement.appendChild(charNameElement);


    let charType = characterInfo['characterType'];
    if (charType == null || charType == undefined || charType == "" || charType == "Player")
        charType = "Player";

    let charState = characterInfo['characterState'];
    if (charState == null || charState == undefined || charState == "")
        charState = "Active";

    charNameElement.textContent = characterInfo['CharacterName'];

    //Shortstats
    var shortStatsHTML = "";
    if (charState == "Active") {
        if (charType != "Vehicle" && charType != "Storage") {
            var characterLightDice = SafeParseInt(characterInfo['DepletableLightDiceActive']) + SafeParseInt(characterInfo['PermanentLightDiceActive']);
            var lightDiceText = '<div style="opacity:' + (characterLightDice > 0 ? 1 : .2) + '"><i class="fa-solid fa-sun"></i> ' + characterLightDice + "</div>";
            lightDiceTotal += characterLightDice;
            if (characterLightDice > 0)
                uniquePlayersWithLightItems[id] = characterInfo;
            var hdAmount = SafeParseInt(characterInfo['HD'], 1, 11);
            var hdText = '<div><i class="fa-solid fa-heart"></i> ' + hdAmount + "</div>";
            var armorCurAmount = SafeParseInt(characterInfo['CurrentArmor']);
            var armorText = '<div style="opacity:' + (armorCurAmount > 0 ? 1 : .2) + '"><i class="fa-solid fa-shield"></i> ' + armorCurAmount + "</div>";

            var woundCurAmount = SafeParseInt(characterInfo['Wounds'], 0, 999);

            var woundsText = '<div style="opacity:' + (woundCurAmount > 0 ? 1 : .2) + '"><i class="fa-solid fa-droplet"></i> ' + woundCurAmount + "</div>";
            shortStatsHTML = hdText + woundsText + armorText + lightDiceText;

            buttonElement.style = "background-color: " + GetWellnessState(armorCurAmount, hdAmount, woundCurAmount, woundCurAmount, true);
        }
    }
    else
        shortStatsHTML = charState;

    var charShortStats = document.createElement("P");
    namePlateElement.appendChild(charShortStats);
    charShortStats.className = "ShortStats";
    charShortStats.innerHTML = shortStatsHTML;

    if (charType == "Player" && charState == "Active")
        uniquePlayersThatNeedLight++;

    characterButtons[id] = buttonElement;
    characterButtons[id].id = id;
    characterButtons[id].className = "CharacterButton ModuleButton DisableBackgroundImage";

    var imgURL = characterInfo['CharacterImageLink']?.url;
    if (imgURL != null && imgURL != undefined)
        characterButtons[id].style.backgroundImage = "url('" + imgURL + "')"; //Add timestamp to forceload the latest image
    else
        characterButtons[id].style.backgroundImage = "url('img/DefaultCharImg.png')";
    characterButtons[id].style.disabled = true;

    buttonElement.onclick = function () {
        SelectCharacter(id);
    };

    if (charState == "Retired")
        charType = "Retired";

    if (charState == "Dead")
        charType = "Dead";

    var partyList = document.getElementById("PartyList");
    var foo = document.getElementById("Type" + charType);

    if (foo == null) {
        var newTypeDiv = document.createElement("Div");
        newTypeDiv.id = "Type" + charType + "Parent";
        partyList.appendChild(newTypeDiv);
        var newTitle = document.createElement("H3");
        newTitle.textContent = charType + ((charType != "Dead" && charType != "Retired") ? "s" : "");
        newTypeDiv.appendChild(newTitle);
        var newTypeListDiv = document.createElement("Div");
        newTypeListDiv.id = "Type" + charType;
        newTypeDiv.appendChild(newTypeListDiv);
        foo = newTypeListDiv;
    }
    foo.appendChild(buttonElement);
}

//References for specific characters
let relaxStatusChangesRef = null;
let notesChangesRef = null;
let characterNameChangesRef = null;
let characterTypeChangesRef = null;
let hirelingProffesionsChangesRef = null;
let characterStateChangesRef = null;
let userNameChangesRef = null;
let statsChangesRef = null;
let HDChangesRef = null;
let HDDrainChangesRef = null;
let WoundsChangesRef = null;
let ArmorChangesRef = null;
let XPChangesRef = null;
let TraitChangesRef = null;
let ItemsChangesRef = null;
let GoldChangesRef = null;
let ArcaneBlocksChangesRef = null;
let ArcaneStrikesChangesRef = null;

//Current values
let lastKnownVariables = [];
let switchingCharacter = false;

//Select a specific character
function SelectCharacter(idToSelect) {

    if (user != null)
        set(ref(db, 'Parties/' + partyID + '/activeUsers/' + user.uid + "/SelectedCharacter"), idToSelect);

    if (idToSelect != -1 && switchingCharacter)
        return;

    selectedCharacter = idToSelect;

    //Disable all modals
    playerSelectModal.style.display = "none";
    inspectItemModal.style.display = "none";
    editSpellModal.style.display = "none";
    levelupModal.style.display = "none";
    editTraitModal.style.display = "none";

    CollapseAllToolTabs();
    activeTab = -1;
    TogglePartyOverview(selectedCharacter == -1);
    UpdateCharacterButtons();

    //The rest is only for valid characters
    if (selectedCharacter == -1)
        return;

    switchingCharacter = true;
    document.getElementById('Character').style.opacity = 0;

    setTimeout(setFirebaseData, 200);
}

async function setFirebaseData() {
    console.log("setFirebaseData");
    lastKnownVariables['HDDrain'] = 0;
    lastKnownVariables['Armor'] = [];

    await FirebaseUpdatePlayerNotes();
    await FirebaseUpdatePlayerNotes();
    await FirebaseUpdateCharacterName();
    await FirebaseUpdateCharacterType();
    await FirebaseUpdateCharacterState();
    await FirebaseUpdateHirelingProffesion();
    await FirebaseUpdateUsername();
    await FirebaseUpdateStats();
    await FirebaseUpdateHDDrain();
    await FirebaseUpdateHD();
    await FirebaseUpdateWounds();
    await FirebaseUpdateXP();

    await FirebaseUpdateTraits();
    await FirebaseUpdateItems();
    await FirebaseUpdateArmor();
    await FirebaseUpdateArcaneBlocks();
    await FirebaseUpdateArcaneStrikes();
    await FirebaseUpdateGold();
    await FirebaseRelaxStatus();

    document.getElementById('Character').style.opacity = 1;
    switchingCharacter = false;
}

//-------------------------------------------------------------------------------------
//Firebase listeners
//-------------------------------------------------------------------------------------

// Initialize character note Quill
const characterNoteQuill = new Quill('#characterNote-editor-container', {
    theme: 'snow',
    formats: quilFormats
});
function FirebaseUpdatePlayerNotes() {
    return new Promise((resolve, reject) => {

        characterNoteQuill.setSelection(null);
        characterNoteQuill.setText("Enter your notes here!");

        if (notesChangesRef)
            off(notesChangesRef);
        notesChangesRef = ref(db, 'Parties/' + partyID + '/TextEditor/' + selectedCharacter);
        onValue(notesChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                if (!isCharacterNoteCursorActive())
                    characterNoteQuill.setContents(snapshot.val());
            }
            resolve();
        });
    });
}
let characterNameSaveTimeout;
characterNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(characterNameSaveTimeout);
        characterNameSaveTimeout = setTimeout(() => {
            if (notesChangesRef != null)
                set(notesChangesRef, characterNoteQuill.getContents());
        }, 1000); // Save 1 second after user stops typing
    }
});
function isCharacterNoteCursorActive() {
    const selection = characterNoteQuill.getSelection();
    return selection && selection.index !== -1;  // If index is not -1, there's a selection or cursor
}

function FirebaseUpdateCharacterName() {
    return new Promise((resolve, reject) => {
        if (characterNameChangesRef)
            off(characterNameChangesRef);
        characterNameChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/CharacterName");
        onValue(characterNameChangesRef, (snapshot) => {
            lastKnownVariables['CharacterName'] = snapshot?.val() || "Name";
            document.getElementById('CharacterNameString').textContent = lastKnownVariables['CharacterName'];
            resolve();
        });
    });
}

function FirebaseUpdateCharacterType() {
    return new Promise((resolve, reject) => {
        if (characterTypeChangesRef)
            off(characterTypeChangesRef);
        characterTypeChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/characterType");
        onValue(characterTypeChangesRef, (snapshot) => {

            if (snapshot.val() != null) {
                lastKnownVariables['CharacterType'] = snapshot?.val() || "Player";
                document.getElementById('DropdownPlayerTypeString').textContent = lastKnownVariables['CharacterType'];

                //Hide or show specific elements on sheet
                var showSkill = lastKnownVariables['CharacterType'] != "Player" && lastKnownVariables['CharacterType'] != "Vehicle" && lastKnownVariables['CharacterType'] != "Storage";
                document.getElementById("skillStatBox").style.display = showSkill ? "block" : "none";

                var showSides = lastKnownVariables['CharacterType'] != "Vehicle" && lastKnownVariables['CharacterType'] != "Storage";
                document.getElementById("LeftSide").style.display = showSides ? "flex" : "none";
                document.getElementById("RightSide").style.display = showSides ? "flex" : "none";

                document.getElementById("strStatBox").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";
                document.getElementById("dexStatBox").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";
                document.getElementById("wilStatBox").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";
                document.getElementById("XPBox").style.display = lastKnownVariables['CharacterType'] == "Player" ? "flex" : "none";
                document.getElementById("XPToNextLevel").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";

                //Toolbar            
                document.getElementById("toolkitTabButtonHD").style.display = showSides ? "block" : "none";
                document.getElementById("toolkitTabButtonXP").style.display = lastKnownVariables['CharacterType'] == "Player" ? "block" : "none";
                document.getElementById("toolkitTabButtonRestore").style.display = showSides ? "block" : "none";
                document.getElementById("toolkitTabButtonDownTime").style.display = showSides ? "block" : "none";
                document.getElementById("toolkitTabButtonSkillCheck").style.display = showSides ? "block" : "none";
            }
            resolve();
        });
    });
}

function FirebaseUpdateHirelingProffesion() {
    return new Promise((resolve, reject) => {
        if (hirelingProffesionsChangesRef)
            off(hirelingProffesionsChangesRef);
        hirelingProffesionsChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/HirelingProffesion");
        onValue(hirelingProffesionsChangesRef, (snapshot) => {

            if (snapshot.val() != null) {
                lastKnownVariables['HirelingProffesion'] = snapshot.val();
                if (lastKnownVariables['CharacterType'] == "Hireling") {
                    document.getElementById('DropdownHirelingTypeString').textContent = lastKnownVariables['HirelingProffesion'];
                    document.getElementById('dropDownOnlyOnHireling').style.display = "inline";
                }
                else
                    document.getElementById('dropDownOnlyOnHireling').style.display = "none";
            }
            resolve();
        });
    });
}

function FirebaseUpdateCharacterState() {
    return new Promise((resolve, reject) => {
        if (characterStateChangesRef)
            off(characterStateChangesRef);
        characterStateChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/characterState");
        onValue(characterStateChangesRef, (snapshot) => {
            lastKnownVariables['CharacterState'] = snapshot?.val() || "Active";
            document.getElementById('DropdownPlayerStateString').textContent = lastKnownVariables['CharacterState'];
            resolve();
        });
    });
}

function FirebaseUpdateUsername() {
    return new Promise((resolve, reject) => {
        if (userNameChangesRef)
            off(userNameChangesRef);
        userNameChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/User");
        onValue(userNameChangesRef, (snapshot) => {
            lastKnownVariables['PlayerName'] = snapshot?.val() || "Party";
            document.getElementById('PlayerNameString').textContent = lastKnownVariables['PlayerName'];
            resolve();
        });
    });
}

function FirebaseUpdateStats() {
    return new Promise((resolve, reject) => {
        if (statsChangesRef)
            off(statsChangesRef);
        statsChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/Stats");
        onValue(statsChangesRef, (snapshot) => {
            if (snapshot.val() != null) {
                if (lastKnownVariables['Stats'] == null)
                    lastKnownVariables['Stats'] = [];

                var newSTR = SafeParseInt(snapshot?.val()['STR'] || 0, 0, 8);
                var newDEX = SafeParseInt(snapshot?.val()['DEX'] || 0, 0, 8);
                var newWIL = SafeParseInt(snapshot?.val()['WIL'] || 0, 0, 8);
                if (newSTR != lastKnownVariables['Stats']['STR'] || newWIL != lastKnownVariables['Stats']['WIL']) {
                    //Force item refresh for new slots
                    FirebaseUpdateItems();
                }
                lastKnownVariables['Stats']['STR'] = newSTR;
                lastKnownVariables['Stats']['STRDrain'] = SafeParseInt(snapshot?.val()['STRDrain'] || 0, 0, 8);
                var strDrained = lastKnownVariables['Stats']['STRDrain'] > 0;
                document.getElementById('STRString').innerHTML = "<div " + (strDrained ? 'class="cantCastSpell"' : '') + ">" + lastKnownVariables['Stats']['STR'] + (strDrained ? "/" + (lastKnownVariables['Stats']['STR'] + lastKnownVariables['Stats']['STRDrain']) : "") + "</div>";

                lastKnownVariables['Stats']['DEX'] = newDEX;
                lastKnownVariables['Stats']['DEXDrain'] = SafeParseInt(snapshot?.val()['DEXDrain'] || 0, 0, 8);
                var dexDrained = lastKnownVariables['Stats']['DEXDrain'] > 0;
                document.getElementById('DEXString').innerHTML = "<div " + (dexDrained ? 'class="cantCastSpell"' : '') + ">" + lastKnownVariables['Stats']['DEX'] + (dexDrained ? "/" + (lastKnownVariables['Stats']['DEX'] + lastKnownVariables['Stats']['DEXDrain']) : "") + "</div>";

                lastKnownVariables['Stats']['WIL'] = newWIL;
                lastKnownVariables['Stats']['WILDrain'] = SafeParseInt(snapshot?.val()['WILDrain'] || 0, 0, 8);
                var wilDrained = lastKnownVariables['Stats']['WILDrain'] > 0;
                document.getElementById('WILString').innerHTML = "<div " + (wilDrained ? 'class="cantCastSpell"' : '') + ">" + lastKnownVariables['Stats']['WIL'] + (wilDrained ? "/" + (lastKnownVariables['Stats']['WIL'] + lastKnownVariables['Stats']['WILDrain']) : "") + "</div>";

                //Since stats for characters other than players are synced, just take the STR val
                lastKnownVariables['Stats']['SKILL'] = lastKnownVariables['Stats']['STR'];
                document.getElementById('SKILLString').innerHTML = "<div " + (strDrained ? 'class="cantCastSpell"' : '') + ">" + lastKnownVariables['Stats']['STR'] + (strDrained ? "/" + (lastKnownVariables['Stats']['STR'] + lastKnownVariables['Stats']['STRDrain']) : "") + "</div>";
            }
            resolve();
        });
    });
}

function FirebaseUpdateHDDrain() {
    return new Promise((resolve, reject) => {
        if (HDDrainChangesRef)
            off(HDDrainChangesRef);
        HDDrainChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/HDDrain");
        onValue(HDDrainChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                lastKnownVariables['HDDrain'] = SafeParseInt(snapshot.val());
                UpdateHDText();
            }
            else
                lastKnownVariables['HDDrain'] = 0;
            resolve();
        });
    });
}

function FirebaseUpdateHD() {
    return new Promise((resolve, reject) => {
        if (HDChangesRef)
            off(HDChangesRef);
        HDChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/HD");
        onValue(HDChangesRef, (snapshot) => {
            if (snapshot.exists()) {
                lastKnownVariables['HD'] = SafeParseInt(snapshot.val());
                document.getElementById("TaxCostText").textContent = `The GM may ask you to pay for taxes and lifestyle expenses, which is 30 GP X your HD (${(lastKnownVariables['HD'] * 30)}).`
            }
            else
                lastKnownVariables['HD'] = 0;
            UpdateHDText();
            resolve();
        });
    });
}

function UpdateHDText() {
    return new Promise((resolve, reject) => {
        var hdDrained = false;
        if (lastKnownVariables['HDDrain'] != null)
            hdDrained = lastKnownVariables['HDDrain'] > 0;
        document.getElementById('CurrentHDString').innerHTML = "<div " + (hdDrained ? 'class="cantCastSpell"' : '') + ">" + lastKnownVariables['HD'] + (hdDrained ? "/" + (lastKnownVariables['HD'] + lastKnownVariables['HDDrain']) : "") + "</div>";
        FirebaseUpdateXP(); //Update xp counters to new value for HD
        resolve();
    });
}

function FirebaseUpdateWounds() {
    return new Promise((resolve, reject) => {
        if (WoundsChangesRef)
            off(WoundsChangesRef);
        WoundsChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/Wounds");
        onValue(WoundsChangesRef, (snapshot) => {
            lastKnownVariables['Wounds'] = snapshot.val();
            if (lastKnownVariables['Wounds'] != null) {
                var wounds = SafeParseInt(lastKnownVariables['Wounds'], 0, 999);;
                document.getElementById('WoundsString').textContent = wounds;
                /*
                if (wounds > 0) {
                    var deathChange = calculateProbability(wounds, lastKnownVariables['HD'], lastKnownVariables['HD'] * 6);
                    document.getElementById('WoundsString').style = "color: " + getColor(deathChange);
                }
                else
                    document.getElementById('WoundsString').style = "";
                */
            }
            resolve();
        });
    });
}

function FirebaseUpdateXP() {
    return new Promise((resolve, reject) => {
        if (XPChangesRef)
            off(XPChangesRef);
        XPChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/XP");
        onValue(XPChangesRef, (snapshot) => {
            lastKnownVariables['XP'] = SafeParseInt(snapshot?.val() || 0);
            document.getElementById('XPString').textContent = lastKnownVariables['XP'];
            var NextLevelXPReq = GetNextLevelXP(lastKnownVariables['HD']);
            var XPLeft = NextLevelXPReq - lastKnownVariables['XP'];
            var canLevelUp = XPLeft <= 0;
            var isRetired = lastKnownVariables['HD'] >= 11;
            var nextLevelPercent = Math.min(100, Math.max(0, (lastKnownVariables['XP'] / NextLevelXPReq) * 100));

            if (lastKnownVariables['HDDrain'] > 0)
                canLevelUp = false;

            document.getElementById('LevelupButton').style.display = canLevelUp && !isRetired ? "inline" : "none";
            document.getElementById('XPToNextLevelText').style.display = canLevelUp || isRetired ? "none" : "inline";
            document.getElementById('XPBar').style.display = canLevelUp || isRetired ? "none" : "inline";
            document.getElementById('XPBarBackground').style.display = canLevelUp || isRetired ? "none" : "inline";

            if (!canLevelUp) {
                document.getElementById('XPToNextLevelText').className = "XPToNextLevel";
                if (lastKnownVariables['HDDrain'] > 0) {
                    document.getElementById('XPBar').style.display = "none";
                    document.getElementById('XPBarBackground').style.display = "none";
                    document.getElementById('XPToNextLevelText').textContent = "Your HD are drained!";
                }
                else
                    document.getElementById('XPToNextLevelText').textContent = lastKnownVariables['CharacterName'] + " needs " + XPLeft + " more XP to gain a new hit die.";
            }

            document.getElementById('XPBar').style.width = nextLevelPercent + "%";
            resolve();
        });
    });
}

function FirebaseUpdateTraits() {
    return new Promise((resolve, reject) => {
        if (TraitChangesRef)
            off(TraitChangesRef);
        TraitChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/Traits");
        onValue(TraitChangesRef, (snapshot) => {
            traitList = [];
            if (snapshot.val() == null)
                document.getElementById('TraitListID').innerHTML = "<p class = 'BlueFont smallMargin'>No traits</p>";
            else {
                document.getElementById("TraitListID").innerHTML = "";

                for (const [key, value] of Object.entries(snapshot.val())) {
                    if (value == null) return;
                    if (value != null) {
                        var spellName = value['TraitName'];
                        var traitEffect = value['TraitEffect'];
                        traitList[key] = value;

                        const div = document.createElement('div');
                        div.className = "HoverEffect SpellSlot smallMargin";
                        div.id = "SpellSlot" + key;

                        div.innerHTML = "<p><b class='BoldTitle'>" + spellName + "</b>: " + traitEffect + "</p>";
                        document.getElementById('TraitListID').appendChild(div);
                        div.addEventListener("click", function (event) {
                            EditTraitButton(key);
                        });
                    }
                }
            }
            resolve();
        });
    });
}

function FirebaseUpdateItems() {
    return new Promise((resolve, reject) => {
        if (ItemsChangesRef)
            off(ItemsChangesRef);
        ItemsChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/Items");
        onValue(ItemsChangesRef, (snapshot) => {
            UpdateItemSlots(snapshot?.val() || []);
            UpdateArcaneBoxes();
            UpdateLightDiceInfo();
            UpdateArmorInfo();
            resolve();
        });
    });
}

function FirebaseUpdateArmor() {
    return new Promise((resolve, reject) => {
        if (ArmorChangesRef)
            off(ArmorChangesRef);
        ArmorChangesRef = ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/CurrentArmor");
        onValue(ArmorChangesRef, (snapshot) => {
            lastKnownVariables['Armor']['Current'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArmorInfo();
            resolve();
        });
    });
}

function FirebaseUpdateArcaneBlocks() {
    return new Promise((resolve, reject) => {
        if (ArcaneBlocksChangesRef)
            off(ArcaneBlocksChangesRef);
        ArcaneBlocksChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/ArcaneBlocksRemaining");
        onValue(ArcaneBlocksChangesRef, (snapshot) => {
            if (lastKnownVariables['Arcane'] == null) lastKnownVariables['Arcane'] = [];
            lastKnownVariables['Arcane']['BlocksRemaining'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArcaneBoxes();
            resolve();
        });
    });
}

function FirebaseUpdateArcaneStrikes() {
    return new Promise((resolve, reject) => {
        if (ArcaneStrikesChangesRef)
            off(ArcaneStrikesChangesRef);
        ArcaneStrikesChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/ArcaneStrikesRemaining");
        onValue(ArcaneStrikesChangesRef, (snapshot) => {
            if (lastKnownVariables['Arcane'] == null) lastKnownVariables['Arcane'] = [];
            lastKnownVariables['Arcane']['StrikesRemaining'] = SafeParseInt(snapshot?.val() || 0);
            UpdateArcaneBoxes();
            resolve();
        });
    });
}

function FirebaseUpdateGold() {
    return new Promise((resolve, reject) => {
        if (GoldChangesRef)
            off(GoldChangesRef);
        GoldChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/Gold");
        onValue(GoldChangesRef, (snapshot) => {
            lastKnownVariables['Gold'] = SafeParseInt(snapshot?.val() || 0);
            var goldDiv = document.getElementById("StoredGoldString");
            if (goldDiv != null)
                goldDiv.textContent = lastKnownVariables['Gold'];
            resolve();
        });
    });
}

function FirebaseRelaxStatus() {
    return new Promise((resolve, reject) => {
        if (relaxStatusChangesRef)
            off(relaxStatusChangesRef);
        relaxStatusChangesRef = ref(db, 'Parties/' + partyID + '/Characters/' + selectedCharacter + "/IsRelaxed");
        onValue(relaxStatusChangesRef, (snapshot) => {
            lastKnownVariables['IsRelaxed'] = SafeParseBool(snapshot?.val());
            CheckRelaxStatus();
            resolve();
        });
    });


}

//-------------------------------------------------------------------------------------


function UpdateArmorInfo() {
    if (lastKnownVariables['Armor'] == undefined || lastKnownVariables['Armor']['Current'] == undefined || lastKnownVariables['Armor']['Max'] == undefined) {
        document.getElementById('CurrentArmorString').textContent = "?";
        return;
    }
    if (lastKnownVariables['Armor']['Max'] != undefined)
        if (lastKnownVariables['Armor']['Current'] > lastKnownVariables['Armor']['Max']) {
            InformationAlert("The new total armor value (" + lastKnownVariables['Armor']['Max'] + ") is lower than your current armor (" + lastKnownVariables['Armor']['Current'] + "), it has been adjusted.");
            lastKnownVariables['Armor']['Current'] = lastKnownVariables['Armor']['Max'];
            UpdateCharacterElement("CurrentArmor", lastKnownVariables['Armor']['Current'], true);
        }

    document.getElementById('CurrentArmorString').style = "";
    if (lastKnownVariables['Armor']['Current'] == 0 && lastKnownVariables['Armor']['Max'] == 0) {
        document.getElementById('CurrentArmorString').textContent = "X";
        return;
    }

    if (lastKnownVariables['Armor']['Current'] == lastKnownVariables['Armor']['Max'])
        document.getElementById('CurrentArmorString').textContent = lastKnownVariables['Armor']['Max'];
    else {
        document.getElementById('CurrentArmorString').textContent = lastKnownVariables['Armor']['Current'] + "/" + lastKnownVariables['Armor']['Max'];
        //document.getElementById('CurrentArmorString').style = "color: " + getColor((1 - (lastKnownVariables['Armor']['Current'] / lastKnownVariables['Armor']['Max'])) * 100);
    }
}

function UpdateLightDiceInfo() {
    //Light die info
    var depletableLightDiceActive = 0;
    var permanentLightDiceActive = 0;
    var combinedLightItemString = "";
    console.log("LD CHECK " + EquippedLightItems.length);
    for (let index = 0; index < EquippedLightItems.length; index++) {
        if (itemList[EquippedLightItems[index]] != null) {
            depletableLightDiceActive += SafeParseInt(itemList[EquippedLightItems[index]]['DepletableLightDice']);
            permanentLightDiceActive += SafeParseInt(itemList[EquippedLightItems[index]]['PermanentLightDice']);
            combinedLightItemString += itemList[EquippedLightItems[index]]['ItemName'] + (index < (EquippedLightItems.length - 1) ? " and " : "");
        }
    }
    UpdateCharacterElement("DepletableLightDiceActive", depletableLightDiceActive, true);
    UpdateCharacterElement("PermanentLightDiceActive", permanentLightDiceActive, true);
    if (combinedLightItemString == "") {
        document.getElementById('LightDiesString').innerHTML = '<i class="fa-solid fa-eye-low-vision"></i> None';
    }
    else {
        document.getElementById('LightDiesString').innerHTML = ('<i class="fa-solid fa-sun"></i> ' + (depletableLightDiceActive + permanentLightDiceActive));
    }
}

function UpdateArcaneBoxes() {

    //Arcane stuff
    if (lastKnownVariables['Arcane'] == null) {
        lastKnownVariables['Arcane'] = [];
        lastKnownVariables['Arcane']['TotalBlocks'] = 0;
        lastKnownVariables['Arcane']['TotalStrikes'] = 0;
    }
    document.getElementById('ArcaneBlockBox').style.display = (lastKnownVariables['Arcane']['TotalBlocks'] > 0) ? "inherit" : "none";
    document.getElementById('ArcaneStrikesBox').style.display = (lastKnownVariables['Arcane']['TotalStrikes'] > 0) ? "inherit" : "none";

    var playerArcaneBlocks = SafeParseInt(lastKnownVariables['Arcane']['BlocksRemaining']);
    document.getElementById('ArcaneBlockTicks').innerHTML = "";
    for (let index = 0; index < lastKnownVariables['Arcane']['TotalBlocks']; index++) {

        var newTick = document.createElement('input');
        newTick.type = 'checkbox';
        newTick.className = "CheckBox";
        newTick.checked = (playerArcaneBlocks > index);
        newTick.addEventListener("change", ArcaneBlockTicksChanged);
        document.getElementById('ArcaneBlockTicks').appendChild(newTick);
    }

    var playerArcaneStrikes = SafeParseInt(lastKnownVariables['Arcane']['StrikesRemaining']);
    document.getElementById('ArcaneStrikesTicks').innerHTML = "";
    for (let index = 0; index < lastKnownVariables['Arcane']['TotalStrikes']; index++) {
        var newTick = document.createElement('input');
        newTick.type = 'checkbox';
        newTick.className = "CheckBox";
        newTick.checked = (playerArcaneStrikes > index);
        newTick.addEventListener("change", ArcaneStrikesTicksChanged);
        document.getElementById('ArcaneStrikesTicks').appendChild(newTick);
    }
}

function GetCarryingCapacity(str, playertype) {
    var returnval = 10 + str;
    if (CarryingCapacity > 18) returnval = 18; //Max 18 for players scaling with STR

    if (playertype == "Pet") returnval = 2;
    if (playertype == "Hireling") returnval = 10;
    if (playertype == "Vehicle") returnval = 40;
    if (playertype == "Storage") returnval = 40;
    return returnval;
}

function placeItemInFirstAvailableSlot(item) {
    const size = parseInt(item.dataset.size);
    for (const slot of slots) {
        if (!slot.classList.contains("unusable") && !slot.hasChildNodes() && (slotsInUse + size <= CarryingCapacity)) {
            slot.appendChild(item);
            slot.dataset.itemSize = size;
            slot.classList.add("draggableSlot");
            slotsInUse += size;
            updateSlotUsability();
            return;
        }
    }
    console.warn("No space for", item.dataset.id);
}

function updateSlotUsability() {

    console.log("Update visuals");
    let currentUsed = 0;
    for (const slot of slots) {
        if (slot.hasChildNodes()) {
            const size = parseInt(slot.dataset.itemSize || 0);
            currentUsed += size;
        }
    }
    slotsInUse = currentUsed + slotsInUseByDuplicated;

    const remaining = CarryingCapacity - slotsInUse;
    let count = 0;
    for (const slot of slots) {
        if (slot.hasChildNodes()) {
            slot.classList.remove("unusable");
            continue;
        }
        if (count < remaining) {
            slot.classList.remove("unusable");
            count++;
        } else {
            slot.classList.add("unusable");
        }
    }
}

function UpdateItemSlots(itemToFill) {

    console.log("Update items");
    CarryingCapacity = GetCarryingCapacity(lastKnownVariables['Stats']['STR'], lastKnownVariables['CharacterType']);
    OpenInventorySlots = CarryingCapacity;

    inventory.innerHTML = null;

    //Reset calculated variables
    slotsInUse = 0;
    slotsInUseByDuplicated = 0;
    totalSlots = 20;
    if (lastKnownVariables['CharacterType'] == "Vehicle") totalSlots = 40;
    if (lastKnownVariables['CharacterType'] == "Storage") totalSlots = 40;

    inventory.style = "grid-template-columns: repeat(" + (totalSlots / 10) + ", 1fr); grid-template-rows: repeat(10, 1fr);";

    slots = [];
    itemList = [];
    EquippedLightItems = [];
    if (lastKnownVariables['Arcane'] == null)
        lastKnownVariables['Arcane'] = [];
    var newTotalBlocks = 0;
    var newTotalStrikes = 0;
    var closeInspectingItem = true;
    if (lastKnownVariables['Armor'] == null)
        lastKnownVariables['Armor'] = [];
    lastKnownVariables['Armor']['Max'] = 0;
    lastKnownVariables['DamageReduction'] = 0;

    //Clear spelllist
    document.getElementById("SpellListID").innerHTML = "";

    for (let i = 0; i < totalSlots; i++) {
        const slot = document.createElement("div");
        slot.classList.add("slot");
        slot.dataset.index = i;
        inventory.appendChild(slot);
        slots.push(slot);
    }

    var itemsToCheck = [];
    for (const [key, value] of Object.entries(itemToFill)) {

        if (itemIDInspecting == key)
            closeInspectingItem = false;
        var item = value;
        item['Key'] = key;

        itemsToCheck.push(item);
    };

    //Order the list based on the indexes inside
    itemsToCheck.sort((a, b) => a['Index'] - b['Index']);
    var index = 0;
    var hasChangesInIndex = false;
    itemsToCheck.forEach(element => {
        if (element['Index'] == null)
            hasChangesInIndex = true;
        else if (element['Index'] != index)
            hasChangesInIndex = true;
        element['Index'] = index;
        index++;

        //Add this item to the current know item list
        itemList[element['Key']] = element;
    });

    var checkForDupes = true;
    while (checkForDupes) {
        var checkAgain = false;
        for (const [key, value] of Object.entries(itemList)) {
            var existingKey = GetExistingItemID(value, key);
            if (existingKey != "") {
                console.log(value['ItemName'] + " has a consumed " + SafeParseInt(itemList[key]['ItemAmount'], 1, 99));
                console.log("Combine " + SafeParseInt(itemList[existingKey]['ItemAmount'], 1, 99) + " and " + SafeParseInt(value['ItemAmount'], 1, 99));
                itemList[key]['ItemAmount'] = (SafeParseInt(itemList[existingKey]['ItemAmount'], 1, 99) + SafeParseInt(value['ItemAmount'], 1, 99));
                delete itemList[existingKey];
                checkAgain = true;
                hasChangesInIndex = true;
                break;
            }
        }
        checkForDupes = checkAgain;
    }


    //If there are any changes is the list not accounted for
    if (hasChangesInIndex) {
        //Update the new list and just trigger a reload
        UpdateCharacterElement("Items", itemList);
        return;
    }

    //An item you were inspecting is no longer availabe
    if (itemIDInspecting != -1 && closeInspectingItem)
        inspectItemModal.style.display = "none";

    //Loop through all items to create grid buttons
    index = 0;

    //Force to show the grid even if the inventory is empty
    if (itemsToCheck.length < 1)
        updateSlotUsability();

    var itemThatDoesntFit;
    var largestItemThatDoesntFit = 0;
    itemsToCheck.forEach(itemData => {

        var itemID = itemData['Key'];

        //Set variables for current iteration
        var thisItemBroken = SafeParseBool(itemData['IsBroken']);
        var thisItemEquipped = SafeParseBool(itemData['IsEquipped'])
        var thisItemMagical = SafeParseBool(itemData['IsMagical']);
        var thisItemName = itemData['ItemName'];
        var thisArcBlocks = SafeParseInt(itemData['ArcaneBlocks']);
        var thisArcStrikes = SafeParseInt(itemData['ArcaneStrikes']);
        var thisItemArmorValue = SafeParseInt(itemData['ArmorValue']);
        var thisItemWeaponValue = SafeParseInt(itemData['WeaponValue']);
        var thisItemDepletableLightDice = SafeParseInt(itemData['DepletableLightDice']);
        var thisItemPermanentLightDice = SafeParseInt(itemData['PermanentLightDice']);
        var thisItemAmount = SafeParseInt(itemData['ItemAmount'], 1, 99);
        var thisIndividualItemSize = SafeParseInt(itemData['BoxSize']);
        var thisCombinedItemSize = thisItemAmount * thisIndividualItemSize;
        OpenInventorySlots -= thisCombinedItemSize;
        if (OpenInventorySlots < 0 && thisCombinedItemSize > largestItemThatDoesntFit) {
            itemThatDoesntFit = itemID;
            largestItemThatDoesntFit = thisCombinedItemSize;
        }

        const item = document.createElement("div");
        item.classList.add("item");
        item.classList.add("BlueFont");
        item.classList.add("CenterBlueText");
        item.classList.add("HoverEffect");

        //Add special colorings        
        var boxColorEffect = "";
        var textColorEffect = "";
        if (thisItemName == "Stress") { textColorEffect = "StressText"; boxColorEffect = "ItemBoxStressed"; }
        if (thisItemEquipped) { boxColorEffect = "ItemBoxEquipped"; }
        if (thisItemBroken) { textColorEffect = "BrokenText"; boxColorEffect = "ItemBoxBroken"; }
        if (thisItemMagical) { textColorEffect = "SparklyText"; }
        if (boxColorEffect != "")
            item.classList.add(boxColorEffect);

        //Set the object size
        item.id = 'ItemBox' + itemID;
        item.dataset.id = itemID;
        item.dataset.size = thisCombinedItemSize;

        //Item name P
        const itemNameText = document.createElement("p");
        item.appendChild(itemNameText);
        var dynamicFontSize = 2.2 - (thisItemName.length * .013);
        dynamicFontSize = Math.min(Math.max(dynamicFontSize, .2), .7);
        itemNameText.style.fontSize = dynamicFontSize + 'em';
        itemNameText.textContent = thisItemName;
        if (textColorEffect != "")
            itemNameText.classList.add(textColorEffect);

        //Item effect p
        const itemEffectText = document.createElement("p");
        item.appendChild(itemEffectText);
        itemEffectText.style.fontSize = .4 + 'em';
        itemEffectText.style.bottom = "5px";
        itemEffectText.style.left = "5px";
        itemEffectText.style.position = "absolute";
        if (textColorEffect != "")
            itemEffectText.classList.add(textColorEffect);

        //Item amount p
        if (thisItemAmount > 1) {
            const itemAmountText = document.createElement("p");
            item.appendChild(itemAmountText);
            itemAmountText.style.fontSize = .5 + 'em';
            itemAmountText.textContent = thisItemAmount + "x";
            itemAmountText.style.top = "5px";
            itemAmountText.style.left = "5px";
            itemAmountText.style.position = "absolute";
            if (textColorEffect != "")
                itemAmountText.classList.add(textColorEffect);
        }

        //Status p
        const statusText = document.createElement("img");
        item.appendChild(statusText);
        statusText.style.width = "15px";
        statusText.style.top = "5px";
        statusText.style.right = "5px";
        statusText.style.position = "absolute";
        if (thisItemEquipped) {
            statusText.src = "/SVG/battle-gear.svg";
            statusText.classList.add("SVGEquiped");
        }
        if (thisItemBroken) {
            statusText.src = "/SVG/broken-axe.svg";
            statusText.classList.add("SVGBroken");
        }

        if (textColorEffect != "")
            statusText.classList.add(textColorEffect);

        //Arc blocks
        if (thisArcBlocks > 0) {
            if (thisItemEquipped)
                newTotalBlocks += thisArcBlocks;
            itemEffectText.innerHTML += '<i class="fa-solid fa-hand-sparkles" aria-hidden="true">&nbsp;' + thisArcBlocks + '</i>&nbsp;';
        }

        //Arc strikes
        if (thisArcStrikes > 0) {
            if (thisItemEquipped)
                newTotalStrikes += thisArcStrikes;
            itemEffectText.innerHTML += '<i class="fa-solid fa-hand-sparkles" aria-hidden="true">&nbsp;' + thisArcStrikes + '</i>&nbsp;';
        }

        //Armor
        if (thisItemArmorValue > 0) {
            if (thisItemEquipped)
                lastKnownVariables['Armor']['Max'] += thisItemArmorValue;
            itemEffectText.innerHTML += '<i class="fa-solid fa-shield" aria-hidden="true">&nbsp;' + itemData['ArmorValue'] + '</i>&nbsp;';
        }

        //Damage reflection
        var thisItemDamageReduction = SafeParseInt(itemData['DamageReduction']);
        if (thisItemDamageReduction > 0) {
            if (thisItemEquipped)
                lastKnownVariables['DamageReduction'] += thisItemDamageReduction;
            itemEffectText.innerHTML += '<i class="fa-solid fa-circle-minus" aria-hidden="true">&nbsp;' + itemData['DamageReduction'] + '</i>&nbsp;';
        }

        //Weapon value
        if (thisItemWeaponValue > 0) {
            var weaponDamage = thisItemBroken ? 1 : thisItemWeaponValue;
            itemEffectText.innerHTML += '<i class="fa-solid fa-burst" aria-hidden="true">&nbsp;' + weaponDamage + '</i>&nbsp;';
        }

        //Light dice
        if (thisItemDepletableLightDice > 0 || thisItemPermanentLightDice > 0) {
            if (thisItemEquipped) {
                EquippedLightItems.push(itemID);
            }
            console.log("Item light: " + EquippedLightItems.length);
            itemEffectText.innerHTML += '<i class="fa-solid fa-sun" aria-hidden="true">&nbsp;' + (thisItemDepletableLightDice + thisItemPermanentLightDice) + '</i>&nbsp;';
        }

        //Spells
        var spellsToCheck = itemData['Spells'];
        if (spellsToCheck != null) {
            var spellAmount = Object.keys(itemData['Spells']).length;
            itemEffectText.innerHTML += '<i class="fa-solid fa-wand-magic">&nbsp;' + spellAmount + '</i>';

            //Create div with reference to item
            var clickDiv = document.createElement('div');
            clickDiv.innerHTML = "<p style='text-align: center;'>in " + thisItemName + "</p>";
            clickDiv.className = "HoverEffect";
            document.getElementById('SpellListID').appendChild(clickDiv);
            clickDiv.addEventListener("click", function (event) {
                InspectItem(itemID);
            });
            for (const [key, value] of Object.entries(spellsToCheck)) {
                var spellName = value['SpellName'];
                var traitEffect = value['SpellEffect'];

                var spellLevel = SafeParseInt(value['SpellLevel']);
                var spellLevelText = spellLevel > 0 ? " (lvl " + spellLevel + ")" : "";
                var canCastSpell = false;
                if (spellLevel > 0)
                    if (Math.ceil(lastKnownVariables['Stats']['WIL'] / 2) < spellLevel)
                        canCastSpell = true;

                const div = document.createElement('div');
                div.className = "SpellSlot smallMargin" + (canCastSpell ? " cantCastSpell" : "");
                div.id = "SpellSlot" + key;


                div.innerHTML = "<b class='BoldTitle'>" + spellName + spellLevelText + "</b>: " + GetSpellEffectWithX(traitEffect, lastKnownVariables['Stats']['WIL']) + "</p>";
                clickDiv.appendChild(div);
            }
        }

        //Item size indication for items larger than 1
        if (thisIndividualItemSize > 1) {
            const itemSizeText = document.createElement("p");
            item.appendChild(itemSizeText);
            itemSizeText.style.fontSize = .4 + 'em';
            itemSizeText.style.bottom = "5px";
            itemSizeText.style.right = "5px";
            itemSizeText.style.position = "absolute";
            itemSizeText.innerHTML = thisIndividualItemSize + " slots" + (thisItemAmount > 1 ? " each" : "");
        }

        //Set tooltips
        //TODO: DOESNT WORK YET
        var itemExtraInfo = itemData['ExtraInfo'];
        if (itemExtraInfo == null)
            itemExtraInfo = "";
        if (itemTipInstances[index] != null)
            itemTipInstances[index].destroy();
        if (itemExtraInfo.length > 0)
            itemTipInstances[index] = tippy('#ItemBox' + itemID, { content: itemExtraInfo, })[0];
        index++

        //Actually place the grid tile
        placeItemInFirstAvailableSlot(item);

        item.onclick = () => {
            InspectItem(itemID);
        };
    });

    if (itemThatDoesntFit != null) {

        ConfirmWindowPopup("You are carrying more stuf than you are allowed somehow. Do you wish to remove: " + itemList[itemThatDoesntFit]['ItemName'] + "?", function () {
            delete itemList[itemThatDoesntFit];
            UpdateCharacterElement("Items", itemList);
        });
    }

    //Create the sortable for the inventory
    Sortable.create(inventory,
        {

            animation: 50,
            draggable: ".draggableSlot",
            onEnd: function (evt) {

                var oldIndex = evt.oldIndex;
                var newIndex = evt.newIndex;

                console.log("oldIndex: " + oldIndex + ", newIndex: " + newIndex);

                if (oldIndex == newIndex)
                    return;

                UpdateCharacterElement("Items", reorderItemList(itemList, oldIndex, newIndex));
            }
        });

    //Setup spells
    if (document.getElementById("SpellListID").innerHTML == "") {
        document.getElementById("SpellListID").innerHTML = '<p class="BlueFont smallMargin">No spells</p>';
    }

    //Enter new total arcane stuff
    lastKnownVariables['Arcane']['TotalBlocks'] = newTotalBlocks;
    lastKnownVariables['Arcane']['TotalStrikes'] = newTotalStrikes;
}

function removeElementsByClass(className) {
    const elements = document.getElementsByClassName(className);
    while (elements.length > 0) {
        elements[0].parentNode.removeChild(elements[0]);
    }
}

function UpdateCharacterElement(keyToChange, valueToChange, isBasicElement = false) {
    if (selectedCharacter == -1)
        return;

    const REF = ref(db, "Parties/" + partyID + "/Characters" + (isBasicElement ? "Basic" : "") + "/" + selectedCharacter + "/" + keyToChange);
    set(REF, valueToChange);
}

function RemoveCharacterElement(keyToChange, isBasicElement = false) {
    remove(ref(db, "Parties/" + partyID + "/Characters" + (isBasicElement ? "Basic" : "") + "/" + selectedCharacter + "/" + keyToChange));
}

//Click events
//TOOLKIT BUTTONS
var activeTab = -1;
var toolkitTabButtons = ["HD", "XP", "Gold", "DownTime", "Restore", "Items", "SkillCheck", "CharacterSettings", "Notes"];
toolkitTabButtons.forEach(element => {
    document.getElementById("toolkitTabButton" + element).addEventListener("click", function (event) {
        ToggleTab(element);
    });
});

document.getElementById("LightDieBox").addEventListener("click", function (event) {
    ToggleTab("LightDice", true);
});

document.getElementById("traitsTitle").addEventListener("click", function (event) {
    let newTrait = [];
    newTrait["TraitName"] = "Trait name";
    newTrait["TraitEffect"] = "Trait effect";
    AddTrait(newTrait, true);
});


function ToggleTab(tabToActivate, scrollTo = false) {
    CollapseAllToolTabs();
    if (activeTab != tabToActivate) {
        document.getElementById('toolkitTabButton' + tabToActivate).className = "ModuleButton selectedButton";
        activeTab = tabToActivate;
        document.getElementById('toolkitTab' + tabToActivate).style = "display:block";
    }
    else
        activeTab = -1;

    if (scrollTo)
        document.getElementById('toolkitTab' + tabToActivate).scrollIntoView({ block: 'end', behavior: 'smooth' });

    //Reset all content to stock
    //Wounds, xp and gold
    document.getElementById('toolkitDamageAmount').value = 0;
    document.getElementById('toolkitSpellResearchLevel').value = 1;
    toolkitSpellResearchLevelChanged();
    toolkitDamageAmountChanged();
    document.getElementById('toolkitXPGainAmount').value = 0;
    document.getElementById('toolkitXPLoseAmount').value = 0;
    toolkitXPAmountChanged();
    document.getElementById('toolkitGoldGain').value = 0;
    document.getElementById('toolkitGoldSpend').value = 0;
    toolkitGoldAmountChanged();

    //Reset roll info
    const rbs = document.querySelectorAll('input[name="skillcheck"]');
    for (var i = 0; i < rbs.length; i++) {
        rbs[i].checked = false;
    }
    currentSelectedRadioDiceCheck = null;
    document.getElementById('RollResults').style = 'display:none;';
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("stressButtonWillRoll").style.display = "none";
    document.getElementById("pushForStressButton").style.display = "none";
    document.getElementById('toolkitDiceBuff').value = 0;
    document.getElementById('toolkitDiceBreaks').value = 0;
    diceRollChanged();
}

function CollapseAllToolTabs() {
    toolkitTabButtons.forEach(element => {
        document.getElementById('toolkitTabButton' + element).className = "ModuleButton";
        document.getElementById('toolkitTab' + element).style.display = "none";
    });
}

//EDIT CONTENT BUTTONS
document.getElementById("CharacterNameButton").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Character name:", lastKnownVariables['CharacterName']);
    if (person == null || person == "" || person == lastKnownVariables['CharacterName']) {
        //text = "User cancelled the prompt.";
    } else {
        person = LimitStringLength(person);
        AddToLog(lastKnownVariables['CharacterName'] + " is now called " + person);
        UpdateCharacterElement("CharacterName", person, true);
    }
});

document.getElementById("UserNameButton").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("User name:", lastKnownVariables['PlayerName']);
    if (person == null || person == "" || person == lastKnownVariables['CharacterName']) {
        //text = "User cancelled the prompt.";
    } else {
        person = LimitStringLength(person);
        AddToLog(lastKnownVariables['CharacterName'] + " is now played by " + person);
        UpdateCharacterElement("User", person);
    }
});

//New character starting weapons
const dropdownsStartingWeapons = ["Dagger", "Staff"];
dropdownsStartingWeapons.forEach(function (startingWeapon) {
    document.getElementById(`NewCharacterStartingWeapon${startingWeapon}`).addEventListener("click", function () {
        document.getElementById('DropdownNewCharacterStartingWeapon').textContent = startingWeapon;
    });
});

//Character type for new characters
const dropdownsCharTypes = ["Player", "Pet", "Hireling", "Vehicle", "Storage"];
dropdownsCharTypes.forEach(function (characterType) {
    document.getElementById(`DropdownTypeNewCharacter${characterType}`).addEventListener("click", function () {
        SetNewCharacterType(characterType);
    });
});
SetNewCharacterType("Player");

function SetNewCharacterType(characterType) {
    document.getElementById('DropdownTypeNewCharacterString').textContent = characterType;
    document.getElementById('NewHirelingProfession').style.display = characterType == "Hireling" ? "block" : "none";
    document.getElementById('NewCharacterStartingWeapon').style.display = characterType == "Player" ? "block" : "none";
}

//Character type
dropdownsCharTypes.forEach(function (characterType) {
    document.getElementById(`DropdownType${characterType}`).addEventListener("click", function () {
        ChangeCharacterType(characterType);
    });
});

function ChangeCharacterType(newCharacterType) {
    UpdateCharacterElement('characterType', newCharacterType, true);
}

//Character state
const dropdownsStates = ["Active", "Away", "Retired", "Dead"];
dropdownsStates.forEach(function (characterState) {
    document.getElementById(`DropdownState${characterState}`).addEventListener("click", function () {
        ChangeCharacterState(characterState);
    });
});

function ChangeCharacterState(newCharacterState) {
    UpdateCharacterElement('characterState', newCharacterState, true);
}


//Hireling proffesions
const dropdownsHirlingProffesions = ["Torch-bearer", "Warrior", "Magic-user"];
dropdownsHirlingProffesions.forEach(function (characterType) {
    document.getElementById(`DropdownHirelingType${characterType}`).addEventListener("click", function () {
        UpdateCharacterElement('HirelingProffesion', characterType, true);
    });
    document.getElementById(`DropdownNewHirelingType${characterType}`).addEventListener("click", function () {
        document.getElementById('DropdownNewHirelingTypeString').textContent = characterType;
    });
});

document.getElementById("SKILLString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter skill level.", lastKnownVariables['Stats']['SKILL']);
    if (person == null || person == "") {
        //text = "User cancelled the prompt.";
    } else {
        var skillValue = SafeParseInt(person, 1, 8);
        var Stats = [];
        Stats['STR'] = skillValue;
        Stats['DEX'] = skillValue;
        Stats['WIL'] = skillValue;
        UpdateCharacterElement("Stats", Stats);
    }
});

document.getElementById("strDrainButton").addEventListener("click", inputEvt => {
    if (OpenInventorySlots < 1) {
        NegativeAlert("Draining your strength will limit your inventory, please drop an item to make some room.", "STR not drained!");
        return;
    }
    DrainStat('STR');
});

document.getElementById("dexDrainButton").addEventListener("click", inputEvt => {
    DrainStat('DEX');
});

document.getElementById("wilDrainButton").addEventListener("click", inputEvt => {
    DrainStat('WIL');
});

function DrainStat(statToDrain) {
    var possibleStats = ['STR', 'DEX', 'WIL'];
    var newStats = []; newStats['Stats'] = [];
    newStats['Stats'][statToDrain] = (lastKnownVariables['Stats'][statToDrain] - 1);
    newStats['Stats'][statToDrain + 'Drain'] = SafeParseInt(lastKnownVariables['Stats'][statToDrain + 'Drain']);
    if (newStats['Stats'][statToDrain] < 0) {
        newStats['Stats'][statToDrain] = 0;
        AddToLog(lastKnownVariables['CharacterName'] + " had their " + statToDrain + " drained so much they collapse... " + lastKnownVariables['CharacterName'] + " DIED!");
    }
    else {
        newStats['Stats'][statToDrain + 'Drain']++;
        AddToLog(lastKnownVariables['CharacterName'] + " had their " + statToDrain + " drained to " + newStats['Stats'][statToDrain]);
    }

    var isPlayer = lastKnownVariables['CharacterType'] == "Player";
    possibleStats.forEach(element => {
        if (element != statToDrain) {
            newStats['Stats'][element] = isPlayer ? lastKnownVariables['Stats'][element] : newStats['Stats'][statToDrain];
            newStats['Stats'][element + 'Drain'] = isPlayer ? lastKnownVariables['Stats'][element + 'Drain'] : newStats['Stats'][statToDrain + 'Drain'];
        }
    });


    UpdateCharacterElement("Stats", newStats['Stats']);
}

document.getElementById("hdDrainButton").addEventListener("click", inputEvt => {
    lastKnownVariables['HD']--;
    if (lastKnownVariables['HD'] < 0) {
        lastKnownVariables['HD'] = 0;
        AddToLog(lastKnownVariables['CharacterName'] + " had their HD drained so much they dropped dead... " + lastKnownVariables['CharacterName'] + " DIED!");
    }
    else {
        lastKnownVariables['HDDrain']++;
        AddToLog(lastKnownVariables['CharacterName'] + " had their HD drained to " + lastKnownVariables['HD']);
    }
    UpdateCharacterElement("HDDrain", lastKnownVariables['HDDrain']);
    UpdateCharacterElement("HD", lastKnownVariables['HD'], true);
});

document.getElementById("STRString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter STR level. Editing STR this way also resets stat drain.", lastKnownVariables['Stats']['STR']);

    var slotsChanged = lastKnownVariables['Stats']['STR'] - person;

    if (slotsChanged > OpenInventorySlots) {
        NegativeAlert("Lowering your strength by " + slotsChanged + " will limit your inventory, please drop item(s) to make " + (slotsChanged - OpenInventorySlots) + " more slot(s) of room.", "STR not changed!");
        return;
    }

    if (person == null || person == "") {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElement("Stats/STR", SafeParseInt(person, 0, 8));
        UpdateCharacterElement("Stats/STRDrain", 0);
    }
});

document.getElementById("DEXString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter DEX level.  Editing DEX this way also resets stat drain.", lastKnownVariables['Stats']['DEX']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElement("Stats/DEX", SafeParseInt(person, 0, 8));
        UpdateCharacterElement("Stats/DEXDrain", 0);
    }
});

document.getElementById("WILString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter WIL level.  Editing WIL this way also resets stat drain.", lastKnownVariables['Stats']['WIL']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElement("Stats/WIL", SafeParseInt(person, 0, 8));
        UpdateCharacterElement("Stats/WILDrain", 0);
    }
});

document.getElementById("CurrentHDString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter your current HD. Note, you can use the 'Level up' button when you have enough XP to automatically increase HD.", lastKnownVariables['HD']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElement("HD", SafeParseInt(person, 1, 10), true);
        UpdateCharacterElement("HDDrain", 0);
    }
});

document.getElementById("WoundsString").addEventListener("click", inputEvt => {
    let text;
    let person = prompt("Enter your current wounds. Note: You can use tools like 'take damage' and 'rest' below.", lastKnownVariables['Wounds']);
    if (person == null || person == "" || isNaN(person)) {
        //text = "User cancelled the prompt.";
    } else {
        UpdateCharacterElement("Wounds", SafeParseInt(person), true);
        toolkitDamageAmountChanged();
    }
});

document.getElementById("CurrentArmorString").addEventListener("click", inputEvt => {
    ToggleTab("Restore", true);
});

document.getElementById("XPBox").addEventListener("click", inputEvt => {
    ToggleTab("XP", true);
});

document.getElementById('ChangeImageButton').addEventListener('click', function () {
    if (selectedCharacter == -1)
        return;
    document.getElementById('imageInput').click();
});
document.getElementById('imageInput').addEventListener('change', function (event) {
    UploadImageToImgur(event.target.files[0], function (returnInfo) {
        if (returnInfo != null) {
            console.log("returnInfo.url: " + returnInfo.url);
            UpdateCharacterElement("CharacterImageLink", returnInfo, true);
            InformationAlert("Your image has been updated!", "New image", false);
        }
        else
            NegativeAlert(confirm, "Error uploading image");
    });
});
document.getElementById('DeleteImageButton').addEventListener('click', function () {
    if (selectedCharacter == -1)
        return;
    ConfirmWindowPopup("Are you sure you wish to revert to the default image? The one you uploaded is deleted.", function () {
        DeleteCurrentCharacterImage();
        RemoveCharacterElement("CharacterImageLink", true);
    });
});

const IMGUR_CLIENT_ID = 'bf5edc870b2235b';
async function UploadImageToImgur(file, callback) {
    if (!file) {
        alert("Please select a file.");
        return;
    }
    if (file.size > 3 * 1024 * 1024) {
        NegativeAlert("The file you've selected is too large");
        return;
    }

    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch("https://api.imgur.com/3/image", {
        method: "POST",
        headers: {
            Authorization: `Client-ID ${IMGUR_CLIENT_ID}`
        },
        body: formData
    });

    const data = await res.json();

    if (!data.success) {
        callback(null);
        return;
    }

    let returnInfo = [];
    const { link, deletehash } = data.data;
    returnInfo.url = link;
    returnInfo.deletehash = deletehash;
    returnInfo.timestamp = Date.now();
    callback(returnInfo);
}

async function DeleteCurrentCharacterImage() {
    if (selectedCharacter == -1)
        return;

    await get(ref(db, 'Parties/' + partyID + '/CharactersBasic/' + selectedCharacter + "/CharacterImageLink")).then(async (snapshot) => {
        if (snapshot.exists()) {
            var deletehash = snapshot.val()['deletehash'];
            if (deletehash != null) {
                const res = await fetch(`https://api.imgur.com/3/image/${deletehash}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Client-ID ${IMGUR_CLIENT_ID}`
                    }
                });

                if (res.ok) {
                    alert("Deleted from Imgur!");
                }
            }
        }
    });
}

async function DeleteAllCharacterImages() {
    //TODO:
    console.log("Delete all images of this character");
}

async function DeletePartyFolder() {
    //TODO:
    console.log("Delete all images of all characters on the server");
}

//TOOLKIT STUFF
//===================================================================================================
//===================================================================================================

//TAKE DAMAGE
//===================================================================================================
document.getElementById('toolkitDamageAmount').addEventListener('input', toolkitDamageAmountChanged);
document.getElementById('ignoreArmorCheckbox').addEventListener('change', toolkitDamageAmountChanged);
document.getElementById('ignoreShieldsCheckbox').addEventListener('change', toolkitDamageAmountChanged);

var currentWoundDamage = 0;
var currentArmorDamage = 0;

function toolkitDamageAmountChanged() {
    var damageString = document.getElementById('toolkitDamageAmount').value;

    if (isNaN(damageString) || damageString == "" || damageString < 1) {
        document.getElementById('toolkitDamageAmount').value = 1;
        document.getElementById('toolkitDamageAmount').textContent = 1;
        document.getElementById('toolkitDamageAmount').dispatchEvent(new Event('input', { bubbles: true }))
        return;
    }
    var useArmor = !document.getElementById('ignoreArmorCheckbox').checked;
    var useShields = !document.getElementById('ignoreShieldsCheckbox').checked;


    var damageAmount = SafeParseInt(document.getElementById('toolkitDamageAmount').value, 1, 999);
    var damageReduced = useShields ? SafeParseInt(lastKnownVariables['DamageReduction']) : 0;
    damageAmount -= damageReduced;
    var currentArmor = SafeParseInt(lastKnownVariables['Armor']['Current']);

    document.getElementById('ignoreArmorCheckboxDiv').style.display = currentArmor > 0 ? "block" : "none";
    document.getElementById('ignoreShieldsCheckboxDiv').style.display = SafeParseInt(lastKnownVariables['DamageReduction']) > 0 ? "block" : "none";

    //Calculate damage
    currentWoundDamage = damageAmount - (useArmor ? currentArmor : 0);
    if (currentWoundDamage < 0)
        currentWoundDamage = 0;
    if (damageAmount >= currentArmor)
        currentArmorDamage = currentArmor;
    else
        currentArmorDamage = damageAmount;

    if (currentArmorDamage < 0 || !useArmor)
        currentArmorDamage = 0;

    if (damageAmount > 0)
        document.getElementById('takeDamageButton').style = "display:block";
    else
        document.getElementById('takeDamageButton').style = "display:none";

    //Set the info string
    if (currentArmor == 0 && damageAmount > 0)
        document.getElementById('takeDamageButton').value = "Take " + currentWoundDamage + " wound" + (currentWoundDamage > 1 ? "s" : "");
    if (currentArmor > 0 && currentWoundDamage < 1)
        document.getElementById('takeDamageButton').value = "Damage " + currentArmorDamage + " armor";
    if (currentArmor > 0 && currentWoundDamage > 0)
        document.getElementById('takeDamageButton').value = "Take " + currentWoundDamage + " wound" + (currentWoundDamage > 1 ? "s" : "") + " and damage " + currentArmorDamage + " armor";

    //Calculate chance of death
    var deathString = damageReduced > 0 ? ("Damage reduced by " + damageReduced) + " from your item(s)." : "";
    var totalDamage = lastKnownVariables['Wounds'] + currentWoundDamage;
    var percentChanceOfDying = calculateProbability(totalDamage, lastKnownVariables['HD'], lastKnownVariables['HD'] * 6);
    if (currentWoundDamage < 1)
        percentChanceOfDying = 0;
    if (percentChanceOfDying <= 0)
        deathString += "<br>You will not die to this damage.";
    else if (percentChanceOfDying < 100)
        deathString += "<br>If you take this damage you wil have a " + percentChanceOfDying + "% chance of dying from your wounds.";
    else
        deathString += "<p style = 'color:red' >If you take this damage YOU WIL DIE!</p>";

    //Output info to html
    document.getElementById('ToolkitTakeDamageInfo').innerHTML = deathString;
}

function calculateProbability(A, B_min, B_max) {
    if (A <= B_min) {
        return 0;
    }
    const B_range = B_max - B_min;
    const A_range = A - B_min;
    const probability = (A_range / B_range) * 100;
    return Math.round(probability);
}

document.getElementById('takeDamageButton').addEventListener('click', (event) => {
    TakePlayerDamage();
});

function TakePlayerDamage() {

    var checkIfDead = lastKnownVariables['Wounds'] + currentWoundDamage > SafeParseInt(lastKnownVariables['HD']);

    if (!ignoreArmor && currentWoundDamage < 1)
        checkIfDead = false;

    if (checkIfDead) {
        RollDice([lastKnownVariables['HD'] + "d6"], "death check", lastKnownVariables['CharacterName'] + " took damage and is rolling to see if they die from their wounds...", function (rollResult) {
            var total = 0;
            rollResult.forEach(element => {
                element['rolls'].forEach(val => {
                    total += val['value'];
                })
            });
            if (!PlayerDamageResult(ignoreArmor, true, total)) {
                //Saved by relax status, roll again
                UpdateCharacterElement("IsRelaxed", false);
                lastKnownVariables['IsRelaxed'] = false;
                RollDice([lastKnownVariables['HD'] + "d6"], "death check", lastKnownVariables['CharacterName'] + " survived the first death by being relaxed and is rolling again...", function (rollResult) {
                    var total = 0;
                    rollResult.forEach(element => {
                        element['rolls'].forEach(val => {
                            total += val['value'];
                        })
                    });
                    PlayerDamageResult(true, total);
                });
            }
        });
    }
    else
        PlayerDamageResult(false, 999);
}

function PlayerDamageResult(checkIfDead, deathRoll) {

    var resultstring = lastKnownVariables['CharacterName'];
    var characterDied = checkIfDead && (deathRoll <= (lastKnownVariables['Wounds'] + currentWoundDamage));

    if (characterDied && SafeParseBool(lastKnownVariables['IsRelaxed']))
        return false;

    if (currentArmorDamage > 0) {
        resultstring += " lost " + currentArmorDamage + " armor"
        if (currentWoundDamage > 0)
            resultstring += " and"
    }

    if (currentWoundDamage > 0)
        resultstring += " gained " + currentWoundDamage + " wound" + (currentWoundDamage > 1 ? "s" : "") + "."

    if (checkIfDead)
        resultstring += " A death check was made and they... " + (characterDied ? "DIED!" : 'SURVIVED!') + " (Rolled " + deathRoll + ", needed: " + ((lastKnownVariables['Wounds'] + currentWoundDamage) + 1) + " or higher)";

    if (currentArmorDamage > 0)
        UpdateCharacterElement("CurrentArmor", SafeParseInt(lastKnownVariables['Armor']['Current'] - currentArmorDamage), true);
    if (currentWoundDamage > 0)
        UpdateCharacterElement("Wounds", SafeParseInt(lastKnownVariables['Wounds'] + currentWoundDamage), true);
    if (characterDied)
        UpdateCharacterElement("characterState", "Dead", true);

    InformationAlert(resultstring, "Ouch!");
    document.getElementById('toolkitDamageAmount').value = 0;
    toolkitDamageAmountChanged();
    return true;
}
//===================================================================================================

//DOWNTIME
//===================================================================================================

document.getElementById('toolkitSpellResearchLevel').addEventListener('input', toolkitSpellResearchLevelChanged);
function toolkitSpellResearchLevelChanged() {
    var spellLevelToResearch = SafeParseInt(document.getElementById('toolkitSpellResearchLevel').value);
    if (spellLevelToResearch < 1)
        spellLevelToResearch = 1;
    if (spellLevelToResearch > 5)
        spellLevelToResearch = 5;
    document.getElementById('toolkitSpellResearchLevel').value = spellLevelToResearch;
    document.getElementById('researchSpellButton').value = "Research a level " + spellLevelToResearch + " spell for " + (spellLevelToResearch * 1000) + " gold";
}

document.getElementById('researchSpellButton').addEventListener('click', (event) => {
    var spellLevelToResearch = SafeParseInt(document.getElementById('toolkitSpellResearchLevel').value);

    if (lastKnownVariables['Gold'] < spellLevelToResearch * 600) {
        NegativeAlert("You don't have enough gold to research this level " + spellLevelToResearch + " spell.");
        return;
    }

    ConfirmWindowPopup("Are you sure you wish to spend " + (spellLevelToResearch * 600) + " to research a level " + spellLevelToResearch + " spell? (A d6 will be rolled, on a 6 you will encounter a random event)", function () {
        var eventHappened = false;
        RollDice(["1d6"], "Spell research event", lastKnownVariables['CharacterName'] + " is rolling to see if they have a spell research event...", function (rollResult) {
            rollResult.forEach(element => {
                element['rolls'].forEach(val => {
                    eventHappened = val['value'] == 6;
                })
            });

            var randomResearchEvent = null;
            if (databasePresetResearchEvents == null)
                eventHappened = false;
            else if (databasePresetResearchEvents.length > 0)
                randomResearchEvent = databasePresetResearchEvents[Math.floor(Math.random() * Object.keys(databasePresetResearchEvents).length)];
            else
                eventHappened = false;

            var spellResult = GetRandomSpell(spellLevelToResearch);
            UpdateCharacterElement("Gold", lastKnownVariables['Gold'] - (spellLevelToResearch * 600));

            InformationAlert(lastKnownVariables['CharacterName'] + " researched and discovered the " + spellResult['SpellName'] + " spell; " + spellResult['SpellEffect'] + " " + (eventHappened ? "Also, the research event " + randomResearchEvent['ResearchName'] + " happened; " + randomResearchEvent['ResearchEffect'] : ""), "Researched!");

        })
    });
});

function GetRandomSpell(spellLevel) {

    var spellOptions = [];
    var searchSpellList = Object.keys(databasePresetSpells);
    for (let i = 0; i < searchSpellList.length; i++) {
        if (SafeParseInt(databasePresetSpells[i]['SpellLevel']) == spellLevel)
            spellOptions.push(databasePresetSpells[i])
    }
    return spellOptions[Math.floor(Math.random() * spellOptions.length)];
}


//===================================================================================================


//ADD XP
//===================================================================================================
document.getElementById('toolkitXPGainAmount').addEventListener('input', toolkitXPAmountChanged);
document.getElementById('toolkitXPLoseAmount').addEventListener('input', toolkitXPAmountChanged);
var XPToAdd = 0;

function toolkitXPAmountChanged() {
    var xpGainText = document.getElementById('toolkitXPGainAmount').value;
    var xpGainAmount = SafeParseInt(xpGainText);
    if (xpGainText < 0 || isNaN(xpGainText) || xpGainText == "") {
        document.getElementById('toolkitXPGainAmount').value = 0;
    }
    var xpLoseText = document.getElementById('toolkitXPLoseAmount').value;
    var xpLoseAmount = SafeParseInt(xpLoseText);
    if (xpLoseAmount < 0 || isNaN(xpLoseAmount) || xpLoseAmount == "") {
        document.getElementById('toolkitXPLoseAmount').value = 0;
    }

    if (xpGainAmount > 0)
        document.getElementById('gainXPButton').style = "display:block";
    else
        document.getElementById('gainXPButton').style = "display:none";

    if (lastKnownVariables['XP'] >= GetNextLevelXP(lastKnownVariables['HD']))
        document.getElementById('ToolkitXPGainInfo').innerHTML = "You can already level up!";
    else if (xpGainAmount + lastKnownVariables['XP'] >= (lastKnownVariables['HD'] + 1) * 1000)
        document.getElementById('ToolkitXPGainInfo').innerHTML = "This will give you enough xp to level up!";
    else
        document.getElementById('ToolkitXPGainInfo').innerHTML = "";

    if (xpLoseAmount > 0)
        document.getElementById('loseXPButton').style = "display:block";
    else
        document.getElementById('loseXPButton').style = "display:none";
}

document.getElementById('gainXPButton').addEventListener('click', (event) => {
    var xpAmount = SafeParseInt(document.getElementById('toolkitXPGainAmount').value);

    UpdateCharacterElement("XP", SafeParseInt(xpAmount + lastKnownVariables['XP']));

    if (xpAmount + lastKnownVariables['XP'] > GetNextLevelXP(lastKnownVariables['HD'])) {
        if ((lastKnownVariables['HD'] + 1) >= 11)
            InformationAlert(lastKnownVariables['CharacterName'] + " gained " + xpAmount + " XP and can retire!", "Gained XP");
        else
            InformationAlert(lastKnownVariables['CharacterName'] + " gained " + xpAmount + " XP and can level up!", "Gained XP");
    }
    else {
        InformationAlert(lastKnownVariables['CharacterName'] + " gained " + xpAmount + " XP.", "Gained XP");
    }

    document.getElementById('toolkitXPGainAmount').value = 0;
    toolkitXPAmountChanged();
});

document.getElementById('loseXPButton').addEventListener('click', (event) => {
    var xpAmount = SafeParseInt(document.getElementById('toolkitXPLoseAmount').value);

    UpdateCharacterElement("XP", SafeParseInt(lastKnownVariables['XP'] - xpAmount));

    InformationAlert(lastKnownVariables['CharacterName'] + " lost " + xpAmount + " XP.", "Lost XP");

    document.getElementById('toolkitXPLoseAmount').value = 0;
    toolkitXPAmountChanged();
});
//===================================================================================================


//ADD GOLD
//===================================================================================================
document.getElementById('toolkitGoldGain').addEventListener('input', toolkitGoldAmountChanged);
document.getElementById('toolkitGoldSpend').addEventListener('input', toolkitGoldAmountChanged);
document.getElementById('goldGainAlsoGainXP').addEventListener('input', toolkitGoldAmountChanged);

var XPToAdd = 0;

function toolkitGoldAmountChanged() {
    var goldGainedText = document.getElementById('toolkitGoldGain').value;
    var goldGainedAmount = SafeParseInt(goldGainedText, 0, 999999);
    if (goldGainedText < 0 || isNaN(goldGainedText) || goldGainedText == "") {
        document.getElementById('toolkitGoldGain').value = 0;
        document.getElementById('toolkitGoldGain').dispatchEvent(new Event('input', { bubbles: true }))
        return;
    }

    var goldSpendText = document.getElementById('toolkitGoldSpend').value;
    var goldSpendAmount = SafeParseInt(goldSpendText, 0, 999999);
    if (goldSpendText < 0 || isNaN(goldSpendText) || goldSpendText == "") {
        document.getElementById('toolkitGoldSpend').value = 0;
        document.getElementById('toolkitGoldSpend').dispatchEvent(new Event('input', { bubbles: true }))
        return;
    }

    document.getElementById('gainGoldButton').style = "display:none";
    document.getElementById('spendGoldButton').style = "display:none";
    document.getElementById('transferGoldButton').style = "display:none";
    document.getElementById('goldGainAlsoGainXPBox').style = "display:none";
    document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "";
    document.getElementById('ToolkitSpendInfo').innerHTML = "";

    if (goldGainedAmount > 0) {
        if (selectedCharacter != -1)
            document.getElementById('goldGainAlsoGainXPBox').style = "display:unset";
        else
            document.getElementById('goldGainAlsoGainXP').checked = false;
        document.getElementById('gainGoldButton').style = "display:block";

        if (document.getElementById('goldGainAlsoGainXP').checked) {
            if (lastKnownVariables['XP'] > GetNextLevelXP(lastKnownVariables['HD']))
                document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "This will also give you " + goldGainedAmount + " XP, but you can already level up!";
            else if (goldGainedAmount + lastKnownVariables['XP'] > GetNextLevelXP(lastKnownVariables['HD'])) {
                if ((lastKnownVariables['HD'] + 1) >= 11)
                    document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "This will also give you " + goldGainedAmount + " XP, which will make you have enough xp to retire!";
                else
                    document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "This will also give you " + goldGainedAmount + " XP, which will make you have enough xp to level up!";
            }
            else {
                document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "This will also give you " + goldGainedAmount + " XP.";
            }
        }
        else {
            document.getElementById('ToolkitTakeGoldGainInfo').innerHTML = "";
        }
    }
    if (goldSpendAmount > 0) {
        if (lastKnownVariables['Gold'] - goldSpendAmount >= 0) {
            document.getElementById('spendGoldButton').style = "display:block";
            document.getElementById('transferGoldButton').style = "display:block";
        }
        else {
            document.getElementById('ToolkitSpendInfo').innerHTML = "You don't have enough to spend so much.";
            document.getElementById('spendGoldButton').style = "display:none";
            document.getElementById('transferGoldButton').style = "display:none";
        }
    }
}

document.getElementById('gainGoldButton').addEventListener('click', (event) => {
    var goldIncreaseAmount = SafeParseInt(document.getElementById('toolkitGoldGain').value);

    UpdateCharacterElement("Gold", SafeParseInt(goldIncreaseAmount + lastKnownVariables['Gold']));

    if (document.getElementById('goldGainAlsoGainXP').checked) {
        UpdateCharacterElement("XP", SafeParseInt(goldIncreaseAmount + lastKnownVariables['XP']));
        if (goldIncreaseAmount + lastKnownVariables['XP'] > GetNextLevelXP(lastKnownVariables['HD'])) {
            if ((lastKnownVariables['HD'] + 1) >= 11)
                InformationAlert(lastKnownVariables['CharacterName'] + " gained " + goldIncreaseAmount + " gold and xp, and can retire!", "Gained gold");
            else
                InformationAlert(lastKnownVariables['CharacterName'] + " gained " + goldIncreaseAmount + " gold and xp, and can level up!", "Gained gold");
        }
        else
            InformationAlert(lastKnownVariables['CharacterName'] + " gained " + goldIncreaseAmount + " gold and xp.", "Gained gold");
    }
    else
        InformationAlert(lastKnownVariables['CharacterName'] + " gained " + goldIncreaseAmount + " gold", "Gained gold");
    document.getElementById('toolkitGoldGain').value = 0;
    toolkitGoldAmountChanged();
});

document.getElementById('spendGoldButton').addEventListener('click', (event) => {
    var goldAmount = SafeParseInt(document.getElementById('toolkitGoldSpend').value, -9999999, 9999999);
    goldAmount = Math.abs(goldAmount);
    var newGoldAmount = lastKnownVariables['Gold'] - goldAmount;
    UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));

    InformationAlert(lastKnownVariables['CharacterName'] + " spend " + goldAmount + " gold. They have " + (newGoldAmount > 0 ? newGoldAmount : "no gold") + " remaining.", "You spend gold");
    document.getElementById('toolkitGoldSpend').value = 0;
    document.getElementById('toolkitGoldGain').value = 0;
    toolkitGoldAmountChanged();
});

document.getElementById('payTaxesButton').addEventListener('click', (event) => {
    ConfirmWindowPopup("Are you sure you wish to spend " + (30 * lastKnownVariables['HD']) + " gold on taxes and lifestyle expenses?", function () {
        var newGoldAmount = lastKnownVariables['Gold'] - (30 * lastKnownVariables['HD']);
        var xpSpend = 0;
        if (newGoldAmount < 0) {
            xpSpend = Math.abs(newGoldAmount);
            UpdateCharacterElement("XP", SafeParseInt(lastKnownVariables['XP'] - xpSpend, 0, 9999999));
            newGoldAmount = 0;
        }
        UpdateCharacterElement("Gold", SafeParseInt(newGoldAmount, 0, 9999999));

        AddToLog(lastKnownVariables['CharacterName'] + " spend " + ((30 * lastKnownVariables['HD']) - xpSpend) + " gold on taxes lifestyle expenses and now has " + (newGoldAmount > 0 ? newGoldAmount : "no") + " gold remaining." + (xpSpend > 0 ? (" They also had to lose " + xpSpend + " xp, as they did not have enough gold.") : ""));
        document.getElementById('toolkitGoldSpend').value = 0;
        document.getElementById('toolkitGoldGain').value = 0;
        toolkitGoldAmountChanged();
    });
});

document.getElementById('carouseButton').addEventListener('click', (event) => {
    var carousingMinCost = lastKnownVariables['HD'] * 100;
    var carousingMaxCost = (6 + lastKnownVariables['HD']) * 100;
    ConfirmWindowPopup("Are you sure you wish to spend a week carousing? This will cost between " + carousingMinCost + " and " + carousingMaxCost + " GP." + (lastKnownVariables['Gold'] < carousingMaxCost ? " There is a chance this will put you in debt!" : " You have enough to pay for it regardless."), function () {
        var actualCarousingCost = (d20.roll("1d6") + lastKnownVariables['HD']) * 100;
        var debt = actualCarousingCost - lastKnownVariables['Gold'];
        if (debt < 0) debt = 0;
        var xpGained = Math.floor((actualCarousingCost - debt) * 0.5);
        if (debt > 0)
            UpdateCharacterElement("Gold", 0);
        else
            UpdateCharacterElement("Gold", SafeParseInt(lastKnownVariables['Gold'] - actualCarousingCost, 0, 9999999));

        UpdateCharacterElement("XP", SafeParseInt(lastKnownVariables['XP'] + xpGained, 0, 9999999));

        var carousingResult = "";
        if (debt > 0)
            carousingResult += lastKnownVariables['CharacterName'] + " spend everything they had carousing and are now " + debt + "gp in debt. They gained " + xpGained + "XP for this.";
        else
            carousingResult += lastKnownVariables['CharacterName'] + " spend " + actualCarousingCost + "gp carousing. They gained " + xpGained + "XP for this.";

        if (d20.roll("1d6") == 1 && databasePresetCarousing != null) {
            var randomCarousing = databasePresetCarousing[Math.floor(Math.random() * Object.keys(databasePresetCarousing).length)];
            carousingResult += " Something happened: " + randomCarousing['carousingEffect'] + " (" + randomCarousing['carousingTitle'] + ")";
        }
        else
            carousingResult += " No special carousing event happened.";

        InformationAlert(carousingResult, "Carousing");
    });
});

document.getElementById('relaxButton').addEventListener('click', (event) => {
    UpdateCharacterElement("IsRelaxed", !lastKnownVariables['IsRelaxed']);
});

function CheckRelaxStatus() {
    var isRelaxed = SafeParseBool(lastKnownVariables['IsRelaxed']);
    document.getElementById("relaxButton").value = isRelaxed ? "X Remove relax status" : "Relax";
    document.getElementById("RelaxStatus").textContent = isRelaxed ? "You're relaxed. This is removed when it saves you from death, otherwise remove at next downtime period." : "";
    document.getElementById("RelaxSavingInfo").innerHTML = isRelaxed ? "<br><br>You're relaxed. When you would die, you roll again instead. Remember to remove this at the next downtime if unused." : "";
}



//===================================================================================================

//REST
//===================================================================================================
document.getElementById('restButton').addEventListener('click', (event) => {
    var hadABrokenItem = 0;
    UpdateCharacterElement("Wounds", SafeParseInt(0), true);
    UpdateCharacterElement("CurrentArmor", SafeParseInt(lastKnownVariables['Armor']['Max']), true);
    if (lastKnownVariables['Stats']['STRDrain'] > 0) lastKnownVariables['Stats']['STR']++;
    lastKnownVariables['Stats']['STRDrain'] = SafeParseInt(lastKnownVariables['Stats']['STRDrain'] - 1);
    if (lastKnownVariables['Stats']['DEXDrain'] > 0) lastKnownVariables['Stats']['DEX']++;
    lastKnownVariables['Stats']['DEXDrain'] = SafeParseInt(lastKnownVariables['Stats']['DEXDrain'] - 1);
    if (lastKnownVariables['Stats']['WILDrain'] > 0) lastKnownVariables['Stats']['WIL']++;
    lastKnownVariables['Stats']['WILDrain'] = SafeParseInt(lastKnownVariables['Stats']['WILDrain'] - 1);

    console.log("lastKnownVariables['HDDrain']: " + lastKnownVariables['HDDrain']);
    if (lastKnownVariables['HDDrain'] > 0) lastKnownVariables['HD']++;
    lastKnownVariables['HDDrain'] = SafeParseInt(lastKnownVariables['HDDrain'] - 1);

    UpdateCharacterElement("HDDrain", lastKnownVariables['HDDrain']);
    UpdateCharacterElement("HD", lastKnownVariables['HD'], true);
    UpdateCharacterElement("Stats", lastKnownVariables['Stats']);

    var stressItemsToRemove;
    var stressAmountRemoved = 0;
    for (const [key, value] of Object.entries(itemList)) {
        if (value['IsBroken'])
            hadABrokenItem++;
        value['IsBroken'] = false;

        if (value['ItemName'] == "Stress" || value['ItemName'] == "stress")
            stressItemsToRemove = key;
    }
    if (stressItemsToRemove != null)
        stressAmountRemoved = RemoveItem(stressItemsToRemove, -1);

    UpdateCharacterElement("Items", itemList);

    var restedResult = "";
    if (lastKnownVariables['Wounds'] > 0)
        restedResult += " healed " + lastKnownVariables['Wounds'] + " wounds.";
    if ((lastKnownVariables['Armor']['Max'] - lastKnownVariables['Armor']['Current']) > 0)
        restedResult += " repaired " + (lastKnownVariables['Armor']['Max'] - lastKnownVariables['Armor']['Current']) + " armor.";
    if (hadABrokenItem > 0)
        restedResult += " fixed " + hadABrokenItem + " broken items.";
    if (stressAmountRemoved > 0)
        restedResult += " released " + stressAmountRemoved + " stress.";
    if (lastKnownVariables['Stats']['STRDrain'] > 0)
        restedResult += " regained a drained STR point.";
    if (lastKnownVariables['Stats']['DEXDrain'] > 0)
        restedResult += " regained a drained DEX point.";
    if (lastKnownVariables['Stats']['WILDrain'] > 0)
        restedResult += " regained a drained WIL point.";

    InformationAlert(lastKnownVariables['CharacterName'] + " took a full rest. " + restedResult, "You've rested...");
});

document.getElementById('nightRestButton').addEventListener('click', (event) => {
    UpdateCharacterElement("Wounds", SafeParseInt(lastKnownVariables['Wounds'] - 1, 0, 99), true);

    var stressToHeal = d20.roll(6);
    var stressItem;
    for (const [key, value] of Object.entries(itemList)) {
        if (value['ItemName'] == "Stress" || value['ItemName'] == "stress") {
            stressItem = key;
            break;
        }
    }
    var stressAmountRemoved = 0;
    if (stressItem != null)
        stressAmountRemoved = RemoveItem(stressItem, stressToHeal);
    UpdateCharacterElement("Items", itemList);

    var restedResult = "";
    if (lastKnownVariables['Wounds'] > 0)
        restedResult += " healed a wound.";
    if (stressAmountRemoved > 0)
        restedResult += " released " + stressAmountRemoved + " stress. (D6 result was " + stressToHeal + ")";

    InformationAlert(lastKnownVariables['CharacterName'] + " took a night's rest. " + restedResult, "You've rested...");
});

document.getElementById('toolkitRepairArmorAmount').addEventListener('input', repairArmourAmountChanged);

function repairArmourAmountChanged() {
    var repairString = document.getElementById('toolkitRepairArmorAmount').value;
    var repairAmount = SafeParseInt(document.getElementById('toolkitRepairArmorAmount').value);

    if (isNaN(repairString) || repairString == "" || repairString < 1) {
        document.getElementById('toolkitRepairArmorAmount').value = 1;
        document.getElementById('toolkitRepairArmorAmount').textContent = 1;
        document.getElementById('toolkitRepairArmorAmount').dispatchEvent(new Event('input', { bubbles: true }))
        return;
    }
}

document.getElementById('repairArmorButton').addEventListener('click', (event) => {

    var repairAmount = SafeParseInt(document.getElementById('toolkitRepairArmorAmount').value);
    if (repairAmount > 0)
        RepairArmor(repairAmount);
    else
        NegativeAlert("No armor to repair.");
});

function RepairArmor(amountToRepair) {
    if (lastKnownVariables['Armor']['Max'] == 0) {
        NegativeAlert("You don't have any equipped armor to repair!");
        return;
    }

    if (lastKnownVariables['Armor']['Max'] == lastKnownVariables['Armor']['Current']) {
        NegativeAlert("You can't repair your armor any further.");
        return;
    }

    if (lastKnownVariables['Armor']['Current'] + amountToRepair > lastKnownVariables['Armor']['Max'])
        amountToRepair = lastKnownVariables['Armor']['Max'] - lastKnownVariables['Armor']['Current'];
    var useSupply = document.getElementById('useSupplyForRepair').checked;
    ConfirmWindowPopup("Do you want to " + (useSupply ? "use a supply to " : "") + "repair " + amountToRepair + " armor?", function () {
        var supplyToRemove = null;
        if (useSupply) {
            for (const [key, value] of Object.entries(itemList)) {
                if (value['ItemName'] == "Supply" || value['ItemName'] == "supply")
                    supplyToRemove = key;
            }
            if (supplyToRemove == null) {
                NegativeAlert("You don't have any supplies to use!");
                return;
            }

            delete itemList[supplyToRemove];
            UpdateCharacterElement("Items", itemList);
        }

        UpdateCharacterElement("CurrentArmor", lastKnownVariables['Armor']['Current'] + amountToRepair, true);
        var repairResult = lastKnownVariables['CharacterName'] + ((supplyToRemove != null) ? " used a supply to repair " : " repaired ") + amountToRepair + " armor."
        InformationAlert(repairResult, "Repaired armor");
    });
}

//===================================================================================================
//STRESS
//===================================================================================================
document.getElementById('stressButton').addEventListener('click', (event) => {
    if (AddStress())
        InformationAlert(lastKnownVariables['CharacterName'] + " got stressed!");
});
document.getElementById('stressButtonWillRoll').addEventListener('click', (event) => {
    if (AddStress())
        InformationAlert(lastKnownVariables['CharacterName'] + " got stressed!");
});

function AddStress() {
    return AddItem(GetItemClass("Stress", "Rest to get rid of this"), 1, false, false, false);
}

//===================================================================================================

function GetItemClass(itemName = "New item", ExtraInfo = "") {
    var itemClass = {};
    itemClass['ItemName'] = itemName;
    itemClass['ExtraInfo'] = ExtraInfo;
    itemClass['BoxSize'] = 1;
    itemClass['ItemSize'] = 1;
    itemClass['IsBroken'] = false;
    itemClass['ItemValue'] = 0;
    itemClass['WeaponValue'] = 0;
    itemClass['ArmorValue'] = 0;
    itemClass['DepletableLightDice'] = 0;
    itemClass['PermanentLightDice'] = 0;
    return itemClass;
}

function FindPresetItem(itemName) {
    for (let i = 0; i < Object.keys(databasePresetItems).length; i++) {
        if (itemName == databasePresetItems[i]['ItemName'])
            return databasePresetItems[i];
    }
    return GetItemClass("Unknown item", "Something went wrong getting this item, please replace it with something else.");
}

//Blunder table
//===================================================================================================    
document.getElementById('blunderButton').addEventListener('click', (event) => {
    var blunder = blunderTableList[Math.round((Math.random() * 20) + 1)];
    var diceAmount = 0;
    var diceFaces = 0;
    var dieResult = -1;
    var signIndex = blunder.indexOf("$");
    if (signIndex != -1) {
        diceAmount = SafeParseInt(blunder.charAt(signIndex - 1));
        diceFaces = SafeParseInt(blunder.charAt(signIndex + 1));
        for (var i = 0; i < diceAmount; i++) {
            dieResult += Math.round(Math.random() * diceFaces) + 1;
        }
        blunder = [blunder.slice(0, signIndex + 2), ' (result: ' + dieResult + ') ', blunder.slice(signIndex + 2)].join('');
        blunder = blunder.substring(0, signIndex) + 'd' + blunder.substring(signIndex + 1);
    }

    InformationAlert(lastKnownVariables['CharacterName'] + " Rolled for a spell blunder: " + blunder, "Blunder!");
});
//===================================================================================================



//DICE ROLLS
//===================================================================================================
document.getElementById('toolkitDiceBuff').addEventListener('input', diceRollChanged);
document.getElementById('toolkitDiceBreaks').addEventListener('input', diceRollChanged);

let currentSelectedRadioDiceCheck;
var buffBreakText = "";
diceRollChanged();
function diceRollChanged() {
    document.getElementById('BuffAndBreakValues').style.display = 'none';
    document.getElementById('dieButton').style = 'Display:none';
    document.getElementById('customDiceToRollDiv').style.display = 'none';
    if (currentSelectedRadioDiceCheck == null)
        return;

    if (currentSelectedRadioDiceCheck == 3) {
        //Custom check

        document.getElementById('dieButton').style = 'Display:unset';
        document.getElementById('dieButton').innerHTML = "Roll custom dice";
        document.getElementById('customDiceToRollDiv').style.display = 'block';
        return;
    }


    var diceBuff = SafeParseInt(document.getElementById("toolkitDiceBuff").value);
    document.getElementById("toolkitDiceBuff").value = diceBuff;
    var diceBreak = SafeParseInt(document.getElementById("toolkitDiceBreaks").value);
    document.getElementById("toolkitDiceBreaks").value = diceBreak;
    var buffbreaktotal = diceBuff - diceBreak;
    buffBreakText = "";
    if (buffbreaktotal < 0)
        buffBreakText = Math.abs(buffbreaktotal) + " break" + ((buffbreaktotal < -1) ? "s" : "");
    if (buffbreaktotal > 0)
        buffBreakText = Math.abs(buffbreaktotal) + " buff" + ((buffbreaktotal > 1) ? "s" : "");
    if (buffBreakText != "")
        document.getElementById('dieButton').innerHTML = "Make " + document.getElementById('diceRollRadioLabel' + currentSelectedRadioDiceCheck).innerHTML + " check with " + buffBreakText;
    else
        document.getElementById('dieButton').innerHTML = "Make " + document.getElementById('diceRollRadioLabel' + currentSelectedRadioDiceCheck).innerHTML + " check";

    document.getElementById('dieButton').style = 'Display:unset';
    document.getElementById('BuffAndBreakValues').style.display = 'flex';

    document.getElementById('RollResults').style = 'Display:none';
    document.getElementById("blunderButton").style.display = "none";
    document.getElementById("stressButtonWillRoll").style.display = "none";
    document.getElementById("pushForStressButton").style.display = "none";
}

document.getElementById('dieButton').addEventListener('click', (event) => {
    var diceBuff = SafeParseInt(document.getElementById("toolkitDiceBuff").value);
    var diceBreak = SafeParseInt(document.getElementById("toolkitDiceBreaks").value);
    BuffBreakTotal = diceBuff - diceBreak;
    switch (currentSelectedRadioDiceCheck) {
        case 0:
            skillCheckSkillLevel = lastKnownVariables['Stats']['STR'];
            break;
        case 1:
            skillCheckSkillLevel = lastKnownVariables['Stats']['DEX'];
            break;
        case 2:
            skillCheckSkillLevel = lastKnownVariables['Stats']['WIL'];
            document.getElementById("blunderButton").style.display = "Block";
            document.getElementById("stressButtonWillRoll").style.display = "Block";
            break;
        case 3:
            var diceToRoll = document.getElementById('customDiceToRoll').textContent;
            if (!CheckIfDiceInput(diceToRoll)) {
                NegativeAlert("Enter which dice you wish to roll");
                return;
            }
            RollDice([document.getElementById('customDiceToRoll').textContent], "Rolling " + diceToRoll, lastKnownVariables['CharacterName'] + " is rolling " + diceToRoll, CustomRollComplete);

            return;
    }
    stressRoll = false;
    if (BuffBreakTotal == 0)
        RollDice(['1d20'], "Skill check", lastKnownVariables['CharacterName'] + " is rolling for a skill check...", SkillCheckComplete);
    else
        RollDice(['1d20', Math.abs(BuffBreakTotal) + 'd6'], "Skill check", lastKnownVariables['CharacterName'] + " is rolling for a skill check...", SkillCheckComplete);
});

function SkillCheckComplete(rollResult) {
    if (stressRoll)
        return;
    skillCheckBuffs = [];
    rollResult.forEach(element => {
        if (element['sides'] == 20)
            skillCheckD20result = element['value'];
        else {
            element['rolls'].forEach(val => {
                skillCheckBuffs.push(val['value']); //These are all buffs or breaks
            })
        }
    });
    SkillCheckActivate(false);
}

function CustomRollComplete(rollResult) {
    var allDice = "";
    var highest = 0;
    var total = 0;
    rollResult.forEach(element => {
        element['rolls'].forEach(val => {
            total += val['value'];
            if (val['value'] > highest)
                highest = val['value'];
            allDice += val['value'] + ", ";
        })
    });
    AddToLog(lastKnownVariables['CharacterName'] + " rolled " + allDice + " highest: " + highest + ", total: " + total);
}

var lastSkillCheckTotalValue;
var BuffBreakTotal = 0;
var skillCheckD20result = 1;
var skillCheckSkillLevel = 1;
var skillCheckBuffs = [];
var stressRoll = false;

document.getElementById('pushForStressButton').addEventListener('click', (event) => {

    if (BuffBreakTotal > 0 && skillCheckBuffs.includes(6)) {
        NegativeAlert("You won't get any higher results by pushing yourself.", "Pushed to the limits!");
        return;
    }
    if (!AddStress()) {
        NegativeAlert("You don't have any space for the stress.", "Pushed to the limits!");
        return;
    }
    stressRoll = true;
    if (BuffBreakTotal >= 0)
        RollDice(["1d6"], "Pushed skill check", lastKnownVariables['CharacterName'] + " is rolling for a pushed skill check...", StressRollComplete, true);
    else if (skillCheckBuffs.length > 0) {
        skillCheckBuffs.pop();
        BuffBreakTotal++;
        SkillCheckActivate(true);
    }
});

function StressRollComplete(rollResult) {
    rollResult.forEach(element => {
        skillCheckBuffs.push(element['value']);
    });
    BuffBreakTotal++;
    SkillCheckActivate(true);
}

function SkillCheckActivate(isPushed) {

    var BuffsExplain = "";
    var HighestBuffText = "";
    var D6Highest = 0;
    var skillCheckString = document.getElementById('diceRollRadioLabel' + currentSelectedRadioDiceCheck).innerHTML;

    for (var i = 0; i < skillCheckBuffs.length; i++) {
        if (skillCheckBuffs[i] > D6Highest)
            D6Highest = skillCheckBuffs[i];
        BuffsExplain += ((BuffBreakTotal > 0) ? "Buff roll " : "Break roll ") + (i + 1) + ": " + skillCheckBuffs[i] + "<br>";
    }

    if (D6Highest != 0)
        if ((BuffBreakTotal > 0))
            HighestBuffText = "Highest buff roll: " + D6Highest;
        else
            HighestBuffText = "Highest break roll: " + D6Highest;

    lastSkillCheckTotalValue = skillCheckD20result + SafeParseInt(skillCheckSkillLevel) + (BuffBreakTotal > 0 ? D6Highest : -D6Highest);

    document.getElementById("pushForStressButton").style.display = "Block";

    var statIcon = '<i class="fa-solid fa-chart-simple"></i>';
    if (skillCheckString.includes("STR")) statIcon = '<i class="fa-solid fa-hand-fist"></i>';
    if (skillCheckString.includes("DEX")) statIcon = '<i class="fa-solid fa-person-running"></i>';
    if (skillCheckString.includes("WIL")) statIcon = '<i class="fa-solid fa-hat-wizard"></i>';

    document.getElementById('RollResults').style = 'Display:unset';
    var combineBuffBreakText = ((D6Highest != 0) ? ((BuffBreakTotal > 0 ? " + " : " - ") + D6Highest + '<i class="fa-solid fa-dice-d6"></i>') : "");
    document.getElementById('RollResult1').innerHTML = "<h1 id= 'RollResult1'>" + skillCheckD20result + ('<i class="fa-solid fa-dice-d20"></i>') + " + " + skillCheckSkillLevel + statIcon + combineBuffBreakText + " = " + lastSkillCheckTotalValue + "</h1>";


    document.getElementById('RollResult2').innerHTML = "<p id= 'RollResult2'><p>" + BuffsExplain + "</p>";
    var logResult = lastKnownVariables['CharacterName'] + (isPushed ? " pushed themself for their " : " made a ") + skillCheckString + " check with a result of " + lastSkillCheckTotalValue + ".";
    if (skillCheckD20result == 20) {
        document.getElementById('RollResult4').innerHTML = "<p style = 'color:green' id= 'RollResult4'>Rolled a 20 on the D20! If this roll was for an attack, your attack deals double damage.</p>";
        logResult += " The D20 roll was a natural 20!";
    }
    else if (skillCheckD20result == 1) {
        document.getElementById('RollResult4').innerHTML = "<p style = 'color:red' id= 'RollResult4'>Rolled a 1 on the D20! If this roll was for an attack, your weapon is now worn.</p>";
        logResult += " The D20 roll was a natural 1!";
    }
    else
        document.getElementById('RollResult4').innerHTML = "<p id= 'RollResult4'></p>";

    InformationAlert(logResult, skillCheckString + " check!");
}

//===================================================================================================

document.getElementById('diceRollType0').addEventListener('change', UpdateCurrentSelectedRadioDiceCheck);
document.getElementById('diceRollType1').addEventListener('change', UpdateCurrentSelectedRadioDiceCheck);
document.getElementById('diceRollType2').addEventListener('change', UpdateCurrentSelectedRadioDiceCheck);
document.getElementById('diceRollType3').addEventListener('change', UpdateCurrentSelectedRadioDiceCheck);

UpdateCurrentSelectedRadioDiceCheck();
function UpdateCurrentSelectedRadioDiceCheck() {
    const rbs = document.querySelectorAll('input[name="skillcheck"]');
    for (var i = 0; i < rbs.length; i++) {
        if (rbs[i].checked) {
            currentSelectedRadioDiceCheck = i;
        }
    }
    diceRollChanged();
}

///LOG
function AddToLog(change) {
    var newLogEntree = {};
    newLogEntree['Change'] = change;
    var today = new Date();
    newLogEntree['Timestamp'] = "On " + today.toLocaleDateString() + " at " + today.getHours() + ":" + today.getMinutes();
    newLogEntree['user'] = user != null ? user.displayName : "Unknown user";
    const REF = ref(db, "Parties/" + partyID + "/Log/");
    push(REF, newLogEntree).then(() => {
        // Ensure only the last 50 items remain
        get(REF).then((snapshot) => {

            if (Object.keys(snapshot.val()).length > 100) {
                const firstKey = Object.keys(snapshot.val())[0]; // Get the oldest entry's key
                remove(ref(db, "Parties/" + partyID + "/Log/" + firstKey));
            }
        });
    });
}

//Session reminders
function AddRecap(change) {
    var newRecapEntree = {};
    newRecapEntree['Change'] = change;
    var today = new Date();
    newRecapEntree['Timestamp'] = "On " + today.toLocaleDateString() + " at " + today.getHours() + ":" + today.getMinutes();
    const REF = ref(db, "Parties/" + partyID + "/SessionRecaps/");
    push(REF, newRecapEntree).then(() => {
        // Ensure only the last 50 items remain
        get(REF).then((snapshot) => {

            if (Object.keys(snapshot.val()).length > 100) {
                const firstKey = Object.keys(snapshot.val())[0]; // Get the oldest entry's key
                remove(ref(db, "Parties/" + partyID + "/SessionRecaps/" + firstKey));
            }
        });
    });
}

function InformationAlert(alertText, title, addToLog = true) {
    Swal.fire({
        title: title,
        html: alertText,
        icon: 'info',
        confirmButtonText: 'Got it'
    })
    if (addToLog)
        AddToLog(alertText);
}

document.getElementById('CopyPartyID').addEventListener("click", function (event) {

    // Copy the text inside the text field
    navigator.clipboard.writeText(partyID);
    LogUpdateToast("Copied party-ID " + partyID + " to clipboard.");
});

document.getElementById('ChangePartyName').addEventListener("click", async function (event) {

    if (partyID == -1)
        return;

    const { value: itemName } = await Swal.fire({
        input: "text",
        inputLabel: "Party name",
        inputPlaceholder: "Party name"
    });
    if (itemName) {
        if (itemName.length > 0) {

            set(ref(db, 'Parties/' + partyID + '/PartyName'), itemName);
        }
        else
            NegativeAlert("Name too short.");
    }
});

//GM TOOLS

document.getElementById('playerDamageEnemyButton').addEventListener("click", function (event) {
    if (selectedEnemy == -1)
        return;

    if (activeEnemies[selectedEnemy] == null)
        return;

    if (CheckIfDiceInput(document.getElementById('playerDamageEnemyAmount').value)) {
        //Roll dice first for number
        RollDice([document.getElementById('playerDamageEnemyAmount').value], "Damage roll", lastKnownVariables['CharacterName'] + " is rolling for damage amount...", HandleDamageEnemyAmount);
        return;
    }

    if (!CheckIfNumber(document.getElementById('playerDamageEnemyAmount').value)) {
        NegativeAlert("Please enter a valid number or dice roll formation.");
        return;
    }

    HandleDamageEnemyAmount(null);
});

function HandleDamageEnemyAmount(rollResult) {
    var playerDamageAmount = 0;
    if (rollResult != null) {
        rollResult.forEach(element => {
            element['rolls'].forEach(val => {
                playerDamageAmount += val['value'];
            })
        });
    }
    else
        playerDamageAmount = SafeParseInt(document.getElementById('playerDamageEnemyAmount').value);

    var damageReduce = SafeParseInt(activeEnemies[selectedEnemy]['DamageReduction']);
    playerDamageAmount -= damageReduce;
    if (playerDamageAmount < 1) {
        AddToLog(lastKnownVariables['CharacterName'] + " tried to attack but did no damage to " + activeEnemies[selectedEnemy]['EnemyName']);
        return;
    }

    if (SafeParseBool(activeEnemies[selectedEnemy]['IsDead'])) {
        NegativeAlert("Stop it, it's already dead!", "You monster");
        return;
    }

    var enemyCurrentArmor = SafeParseInt(activeEnemies[selectedEnemy]['Armor']);
    var armorDamage = 0;
    var woundDamage = playerDamageAmount - enemyCurrentArmor;
    if (woundDamage < 0)
        woundDamage = 0;
    if (playerDamageAmount >= enemyCurrentArmor)
        armorDamage = enemyCurrentArmor;
    else
        armorDamage = playerDamageAmount;

    if (armorDamage < 0)
        armorDamage = 0;

    if (activeEnemies[selectedEnemy]['Damage'] == null)
        activeEnemies[selectedEnemy]['Damage'] = 0;
    activeEnemies[selectedEnemy]['Damage'] += playerDamageAmount;
    activeEnemies[selectedEnemy]['Armor'] = enemyCurrentArmor - armorDamage;
    activeEnemies[selectedEnemy]['Wounds'] = SafeParseInt(activeEnemies[selectedEnemy]['Wounds']) + woundDamage;
    var diceResult = d20.roll(SafeParseInt(activeEnemies[selectedEnemy]['HD']) + "d6");
    var enemyIsDead = diceResult < activeEnemies[selectedEnemy]['Wounds'];

    //Only check for enemy death receives new wounds
    if (woundDamage <= 0)
        enemyIsDead = false;

    var logText = lastKnownVariables['CharacterName'] + " dealt " + (playerDamageAmount + damageReduce) + " damage " + (damageReduce > 0 ? " (reduced to " + playerDamageAmount + ") " : "") + "to " + activeEnemies[selectedEnemy]['EnemyName'];

    if (activeEnemies[selectedEnemy]['Armor'] == 0 && woundDamage == 0 && armorDamage > 0)
        logText += " and depleted their armor.";
    else if (woundDamage > 0 && armorDamage)
        logText += ", depleted their armor and inflicted " + woundDamage + " wounds.";
    else if (armorDamage > 0)
        logText += ", and removed some armor.";
    else
        logText += ".";

    if (enemyIsDead) {
        logText += " It died! (Rolled " + diceResult + ", wounds: " + activeEnemies[selectedEnemy]['Wounds'] + ")";
        activeEnemies[selectedEnemy]['IsDead'] = true;
    }
    else {
        if (woundDamage > 0)
            logText += " It survived.";
    }
    UpdateEnemy(selectedEnemy, activeEnemies[selectedEnemy]);


    AddToLog(logText);

    InspectEnemy(-1);
}

//Monsters
// Initialize enemy extra info note Quill
const enemyExtraInfoNoteQuill = new Quill('#EnemyInfo-editor-container', {
    theme: 'snow',
    formats: quilFormats
});

let enemyExtraInfoNoteQuillNameSaveTimeout;
enemyExtraInfoNoteQuill.on('text-change', function (delta, oldDelta, source) {
    if (source === 'user') {
        clearTimeout(enemyExtraInfoNoteQuillNameSaveTimeout);
        enemyExtraInfoNoteQuillNameSaveTimeout = setTimeout(() => {
            if (selectedEnemy != -1)
                set(ref(db, "Parties/" + partyID + "/ActiveEnemies/" + selectedEnemy + "/Notes"), enemyExtraInfoNoteQuill.getContents());
        }, 300); // Save .3 second after user stops typing
    }
});

function UpdateActiveEnemylist() {
    document.getElementById('GMEnemyList').innerHTML = "";
    document.getElementById('PlayerEnemyList').innerHTML = "";
    var hasEnemys = false;
    var enemyExists = false;
    if (activeEnemies != null)
        for (const [key, value] of Object.entries(activeEnemies)) {
            var buttonElClickable = CreateEnemyButton(value, true);
            buttonElClickable.id = "gmEnemyInspect" + key;
            if (selectedEnemy == key) {
                buttonElClickable.className = "ModuleButton selectedButton";
                enemyExists = true;
            }
            buttonElClickable.onclick = function () { InspectEnemy(key); }
            document.getElementById('GMEnemyList').appendChild(buttonElClickable);

            var buttonEl = CreateEnemyButton(value, false);
            buttonEl.id = "playerEnemyInspect" + key;
            if (selectedEnemy == key)
                buttonEl.className = "ModuleButton selectedButton";
            buttonEl.onclick = function () { InspectEnemy(key); }

            document.getElementById('PlayerEnemyList').appendChild(buttonEl);
            hasEnemys = true;
        }
    if (!enemyExists)
        selectedEnemy = -1;

    if (!hasEnemys)
        document.getElementById('GMEnemyList').innerHTML = "<p>No active enemies.</p>";

    document.getElementById('ActiveEnemiesButtons').style.display = hasEnemys && (selectedEnemy == -1) ? "block" : "none";
    document.getElementById('PlayerEnemyPanel').style.display = hasEnemys ? "block" : "none";
    UpdateInspectEnemyPanel();
}

var selectedEnemy = -1;
function InspectEnemy(enemyID) {

    if (selectedEnemy == enemyID)
        selectedEnemy = -1;
    else
        selectedEnemy = enemyID;


    //Update the enemy notes
    enemyExtraInfoNoteQuill.setSelection(null);
    enemyExtraInfoNoteQuill.setText("Enter extra info like (special) attacks and notes here!");

    if (selectedEnemy != -1) {
        get(ref(db, "PresetEnemyList/" + selectedEnemy + "/Notes")).then((snapshot) => {
            if (snapshot.exists()) {
                enemyExtraInfoNoteQuill.setContents(snapshot.val());
                UpdateInspectEnemyPanel();
            }
            else {
                get(ref(db, "Parties/" + partyID + "/ActiveEnemies/" + selectedEnemy + "/Notes")).then((snapshot) => {
                    if (snapshot.exists())
                        enemyExtraInfoNoteQuill.setContents(snapshot.val());
                    UpdateInspectEnemyPanel();
                });

                UpdateInspectEnemyPanel();
            }
        });
    }
    else
        UpdateInspectEnemyPanel();
}

function UpdateInspectEnemyPanel() {

    console.log("Update enemies");

    document.getElementById("InspectingEnemyPanel").style.display = (selectedEnemy != -1 ? "inline" : "none");
    document.getElementById("AddEnemyPanel").style.display = (selectedEnemy != -1 ? "none" : "inline");
    document.getElementById("PlayerDamageEnemyPanel").style.display = (selectedEnemy != -1 ? "inline" : "none");
    document.getElementById("PlayerNoEnemySelected").style.display = (selectedEnemy == -1 ? "inline" : "none");

    var hasEnemy = false;
    if (activeEnemies != null)
        for (const [key, value] of Object.entries(activeEnemies)) {
            var isSelected = selectedEnemy == key;
            var enemyButtonGM = document.getElementById("gmEnemyInspect" + key);
            if (enemyButtonGM != null)
                enemyButtonGM.className = "ModuleButton" + (isSelected ? " selectedButton" : "");

            var enemyButtonPlayer = document.getElementById("playerEnemyInspect" + key);
            if (enemyButtonPlayer != null)
                enemyButtonPlayer.className = "ModuleButton" + (isSelected ? " selectedButton" : "");
            if (isSelected) {

                if (value['EnemyName'] != document.getElementById('spawnEnemyName').textContent)
                    document.getElementById('spawnEnemyName').textContent = value['EnemyName'];

                SetEnemyStatBlock('Wounds', value['Wounds']);
                SetEnemyStatBlock('HD', value['HD']);
                SetEnemyStatBlock('Armor', value['Armor']);
                SetEnemyStatBlock('DamageReduction', value['DamageReduction']);
                SetEnemyStatBlock('Skill', value['Skill']);
                SetEnemyStatBlock('Morale', value['Morale']);
                document.getElementById("inspectEnemyStatIsKilled").checked = SafeParseBool(value['IsDead']);
                document.getElementById('playerDamageEnemyButton').value = "Deal damage";
            }
            hasEnemy = true;
        }

    document.getElementById('ActiveEnemiesButtons').style.display = hasEnemy && (selectedEnemy == -1) ? "block" : "none";
}

document.getElementById('spawnEnemyName').addEventListener('input', inspectEnemyChanged);

function inspectEnemyChanged() {

    if (selectedEnemy == -1)
        return;

    if (activeEnemies[selectedEnemy] == null)
        return;

    var newEnemyState = activeEnemies[selectedEnemy];
    newEnemyState['EnemyName'] = LimitStringLength(document.getElementById('spawnEnemyName').textContent);

    UpdateEnemy(selectedEnemy, newEnemyState);
}

function CreateEnemyButton(value, showHD) {
    var returnButton = document.createElement("button");
    returnButton.style = "display: flex; background-color:" + GetWellnessState(SafeParseInt(value['Armor']), SafeParseInt(value['HD']), SafeParseInt(value['Wounds']), SafeParseInt(value['Damage']), true) + ";";
    returnButton.className = "ModuleButton";

    var numberDiv = document.createElement("div");
    numberDiv.style = "align-content: center; width: 30px; margin: auto 0px;";
    returnButton.appendChild(numberDiv);

    var numberH1 = document.createElement("H1");
    numberH1.textContent = value['EnemyNumber'];
    if (numberH1.textContent == "") numberH1.textContent = "?";
    numberDiv.appendChild(numberH1);

    var namePanelDiv = document.createElement("div");
    namePanelDiv.className = "NamePanel";
    returnButton.appendChild(namePanelDiv);

    var enemyNameP = document.createElement("p");
    enemyNameP.textContent = value['EnemyName'];
    namePanelDiv.appendChild(enemyNameP);

    var enemyStateP = document.createElement("p");
    enemyStateP.className = "ShortStats";
    if (SafeParseBool(value['IsDead'])) {
        enemyStateP.innerHTML = "dead";
        returnButton.style = "display: flex; background-color: black; color: white;";
    }
    else if (showHD) {
        var hdText = '<i class="fa-solid fa-heart"></i> ' + SafeParseInt(value['HD']);
        var armorCurAmount = SafeParseInt(value['Armor']);
        var armorText = armorCurAmount > 0 ? '&emsp;<i class="fa-solid fa-shield"></i> ' + armorCurAmount : "";

        var woundCurAmount = SafeParseInt(value['Wounds']);
        var woundsText = woundCurAmount > 0 ? '&emsp;<i class="fa-solid fa-droplet"></i> ' + woundCurAmount : "";

        enemyStateP.innerHTML = hdText + woundsText + armorText;
    }
    else
        enemyStateP.innerHTML = GetWellnessState(SafeParseInt(value['Armor']), SafeParseInt(value['HD']), SafeParseInt(value['Wounds']), SafeParseInt(value['Damage']), false);
    namePanelDiv.appendChild(enemyStateP);
    return returnButton;
}

function GetWellnessState(armor, hd, wounds, damage, getColor) {

    if (armor > 0)
        return getColor ? "rgb(84, 109, 119,.7)" : "Armored" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");

    if (wounds <= 0)
        return getColor ? "rgb(1,1,1,.4)" : "Uninjured" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");

    var currentState = wounds / (hd * 6);
    if (currentState < 0.2) return getColor ? "rgba(102, 89, 42, 0.5)" : "Scratched" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");
    if (currentState >= 0.2 && currentState < 0.4) return getColor ? "rgba(155, 79, 42, 0.7)" : "Barely Injured" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");
    if (currentState >= 0.4 && currentState < 0.6) return getColor ? "rgba(161, 114, 40, 0.92)" : "Injured" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");
    if (currentState >= 0.6 && currentState < 0.8) return getColor ? "rgb(229, 75, 15)" : "Badly Injured" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");
    if (currentState >= 0.8) return getColor ? "rgb(248, 5, 5)" : "Near Death" + (damage > 0 ? ' <i class="fa-solid fa-burst" aria-hidden="true">' + damage + '</i>' : "");
    return getColor ? "#A41C1C" : "??";
}

document.querySelectorAll('.rollCombatOrder').forEach(button => {
    button.addEventListener('click', function () {

        if (lightDiceTotal <= 0) {
            InformationAlert("The party has no light, they go last.", "Combat order", true);
            return;
        }
        if (lightDiceTotal >= uniquePlayersThatNeedLight) {
            InformationAlert("The party is in bright light, they go first.", "Combat order", true);
            return;
        }

        RollDice([
            {
                qty: 1,
                sides: 6,
                themeColor: "#eb4034"
            },
            {
                qty: 1,
                sides: 6,
                themeColor: "#3d34eb"
            },
        ], "Rolling for combat order...<br>Red: Enemies<br>Blue: Players", "Rolling for combat order...", function (rollResult) {
            var pcRoll = 0;
            var enemyRoll = 0;
            var result = "Combat order: ";
            rollResult.forEach((result) => {
                if (result.id === 0) {
                    enemyRoll = result.value;
                } else if (result.id === 1) {
                    pcRoll = result.value;
                }
            });

            if (enemyRoll > pcRoll)
                result += " Enemies go first!";
            else
                result += " Players go first!";

            result += " (Players: " + pcRoll + ", enemy: " + enemyRoll + ")";
            AddToLog(result);
        });
    });
});

document.getElementById("removeAllEnemies").addEventListener("click", function (event) {

    ConfirmWindowPopup("Are you sure you wish to remove all enemies at once?", function () {
        for (const [key, value] of Object.entries(activeEnemies)) {
            if (value != null)
                push(ref(db, "Parties/" + partyID + "/GameMaster/Session/DefeatedEnemies"), value);
        }
        set(ref(db, "Parties/" + partyID + "/ActiveEnemies"), []);
        InformationAlert("All purged enemies have been added to the 'enemies defeated' list in current session.");
    });
});

document.getElementById("OpenEnemyMenu").addEventListener("click", function (event) {

    SelectCharacter(-1);
    OpenGMTools();
    activeTab = -1;
    ToggleGMTab("Enemies");
});

document.getElementById("addCustomMonster").addEventListener("click", function (event) {
    UpdateEnemy(GetUniqueID(), GetCustomMonster());
});

function GetCustomMonster(enemyName = "Unknown enemy") {
    var newEnemy = [];
    newEnemy['EnemyName'] = enemyName;
    newEnemy['HD'] = 1;
    newEnemy['Armor'] = 0;
    newEnemy['Skill'] = 1;
    newEnemy['Morale'] = 10;
    newEnemy['Wounds'] = 0;
    newEnemy['Attacks'] = "";
    newEnemy['Abilities'] = "";
    newEnemy['IsDead'] = false;
    return newEnemy;
}

function AddEnemyFromDatabase(presetListID) {
    if (databasePresetEnemies[presetListID] != null) {
        var copiedEnemy = { ...databasePresetEnemies[presetListID] }
        copiedEnemy['Wounds'] = 0;
        UpdateEnemy(GetUniqueID(), copiedEnemy);
    }
}

function UpdateEnemy(id, enemyToAdd) {
    if (enemyToAdd['EnemyNumber'] == null || enemyToAdd['EnemyNumber'] == undefined) {
        var numberExludeArray = [];
        if (activeEnemies != null)
            for (const [key, value] of Object.entries(activeEnemies)) {
                numberExludeArray.push(SafeParseInt(value['EnemyNumber']));
            }
        for (let index = 1; index < 100; index++) {
            if (!numberExludeArray.includes(index)) {
                enemyToAdd['EnemyNumber'] = index;
                break;
            }
        }
    }
    set(ref(db, "Parties/" + partyID + "/ActiveEnemies/" + id), enemyToAdd);
}

document.getElementById("moraleRollButton").addEventListener("click", function (event) {
    if (selectedEnemy != -1) {
        if (activeEnemies[selectedEnemy] != null) {
            RollDice(["2d6"], "Morale check", "The GM is rolling for a morale...", function (rollResult) {

                var total = 0;
                rollResult.forEach(element => {
                    element['rolls'].forEach(val => {
                        total += val['value'];
                    })
                });

                var morale = SafeParseInt(activeEnemies[selectedEnemy]['Morale']);
                if (total > morale)
                    AddToLog("The GM rolled morale for " + activeEnemies[selectedEnemy]['EnemyName'] + " and it FAILED! (Morale: " + morale + ", rolled: " + total + ")");
                else
                    AddToLog("The GM rolled morale for " + activeEnemies[selectedEnemy]['EnemyName'] + " and it SUCCEEDED! (Morale: " + morale + ", rolled: " + total + ")");
            });
        }
    }
});

document.querySelectorAll('.enemyAttackCheck').forEach(button => {
    button.addEventListener('click', function () {
        if (selectedEnemy != -1) {
            if (activeEnemies[selectedEnemy] != null) {
                var roll = d20.roll("1d20");
                var skillValue = SafeParseInt(activeEnemies[selectedEnemy]['Skill']);
                var resultText = "The GM made an attack roll for " + activeEnemies[selectedEnemy]['EnemyName'] + " (" + activeEnemies[selectedEnemy]['EnemyNumber'] + ") with a result of " + (roll + skillValue) + ".";
                if (roll == 20)
                    resultText += " The D20 roll was a natural 20!";
                if (roll == 1)
                    resultText += " The D20 roll was a natural 1!";
                AddToLog(resultText);
            }
        }
    });
});

document.getElementById("enemyCopy").addEventListener("click", function (event) {
    if (selectedEnemy != -1) {
        if (activeEnemies[selectedEnemy] != null) {
            var copiedEnemy = { ...activeEnemies[selectedEnemy] }
            copiedEnemy['EnemyNumber'] = null;
            UpdateEnemy(GetUniqueID(), copiedEnemy);
        }
    }
});

document.getElementById("removeMonsterButton").addEventListener("click", function (event) {
    if (selectedEnemy != -1)
        if (activeEnemies[selectedEnemy]['IsDead'])
            RemoveEnemy(selectedEnemy);
        else {
            ConfirmWindowPopup("Are you sure you wish to remove this enemy? It's not dead yet.", function () {
                RemoveEnemy(selectedEnemy);
            });
        }
});

function RemoveEnemy(id) {
    var enemyName = "??";
    if (selectedEnemy == id)
        selectedEnemy = -1;
    if (activeEnemies[id] != null) {
        enemyName = activeEnemies[id]['EnemyName']
        push(ref(db, "Parties/" + partyID + "/GameMaster/Session/DefeatedEnemies"), activeEnemies[id]);
    }

    remove(ref(db, "Parties/" + partyID + "/ActiveEnemies/" + id));
    UpdateActiveEnemylist();

    InformationAlert(enemyName + " is removed from active enemies and added to the 'enemies defeated' list in current session.", "Removed enemy", false);
}

var GMToolsModal = document.getElementById("GMToolsModal");
//Add new character
document.getElementById("GMToolsButton").addEventListener("click", function (event) {
    TryOpenGMTools();
});

function TryOpenGMTools() {
    if (!validParty) {
        NegativeAlert("Please enter a party first.", "No active party...");
        return;
    }

    get(ref(db, "Parties/" + partyID + "/GameMaster/GMID")).then((snapshot) => {
        if (snapshot.exists()) {

            if (snapshot.val() == user.uid)
                OpenGMTools();
            else {
                ConfirmWindowPopup("You are not the game master of this party. Do you want to replace the active game master?", function () {
                    AddToLog(user.displayName + " is now the new game master.");
                    set(ref(db, "Parties/" + partyID + "/GameMaster/GMID"), user.uid);
                    OpenGMTools();
                });
            }

        } else {
            ConfirmWindowPopup("This party doesn't have a game master, are you the game master of this party?", function () {
                AddToLog(user.displayName + " is the game master.");
                set(ref(db, "Parties/" + partyID + "/GameMaster/GMID"), user.uid);
                OpenGMTools();
            });
        }
    }).catch((error) => {
        console.error(error);
    });
}

function OpenGMTools() {

    const characterContainer = document.getElementById("SelectCharacterList");
    characterContainer.innerHTML = "";

    const groupedCharacters = {
        Player: [],
        Hireling: []
    };

    for (const [key, value] of Object.entries(lastKnownCharacterList)) {
        let characterID = key;
        let characterType = value['characterType'] ?? "Player";
        let characterState = value['characterState'];

        if ((characterType !== "Player" && characterType !== "Hireling") || characterState === "Dead") continue;
        if (characterType === "Hireling") {
            if (value['HirelingProffesion'] == null || value['HirelingProffesion'] === dropdownsHirlingProffesions[0]) continue;
        }

        let stateSuffix = characterState === "Away" ? " (" + characterState + ")" : "";
        let characterName = value['CharacterName'] + stateSuffix;

        if (characterType === "Hireling") {
            characterName += ` (${value['HirelingProffesion']})`;
        }

        const isChecked = characterState !== "Away" ? 'checked="true"' : '';
        const checkboxHTML = `
            <div class="character-item">
                <input type="checkbox" id="checkbox${characterID}" name="checkbox${characterID}" value="${characterID}" ${isChecked}>
                <label for="checkbox${characterID}">${characterName}</label>
            </div>
        `;

        groupedCharacters[characterType].push(checkboxHTML);
    }

    for (const [type, items] of Object.entries(groupedCharacters)) {
        if (items.length === 0) continue;

        const section = `
            <div class="character-section ${type === 'Hireling' ? 'hirelings' : ''}">
                <h3>${type}s</h3>
                ${items.join("")}
            </div>
        `;
        characterContainer.innerHTML += section;
    }

    document.getElementById("GMToolsModal").style.display = "block";
}

//Click events
//TOOLKIT BUTTONS
var activeTab = -1;
var gmTabButtons = ["GiveRewards", "Enemies", "Notes", "Downtime"];
gmTabButtons.forEach(element => {
    document.getElementById("gmKitButton" + element).addEventListener("click", function (event) {
        ToggleGMTab(element);
    });
});

document.getElementById('gmToolGoldRewardAmount').addEventListener('input', gmToolRewardChanged);
document.getElementById('gmToolXPRewardAmount').addEventListener('input', gmToolRewardChanged);
function gmToolRewardChanged() {
    document.getElementById('gmToolGoldRewardAmount').value = SafeParseInt(document.getElementById('gmToolGoldRewardAmount').value);
    document.getElementById('gmToolXPRewardAmount').value = SafeParseInt(document.getElementById('gmToolXPRewardAmount').value);

    if (document.getElementById('manualRewardEnter').checked)
        document.getElementById("gmGiveRewardButton").value = "End session and share " + SafeParseInt(document.getElementById('gmToolGoldRewardAmount').value) + " gold and " + SafeParseInt(document.getElementById('gmToolXPRewardAmount').value) + " xp.";
}

document.getElementById("gmGiveRewardButton").addEventListener("click", function () {
    var isManual = document.getElementById('manualRewardEnter').checked;
    var goldRewardAmount = isManual ? SafeParseInt(document.getElementById('gmToolGoldRewardAmount').value) : sessionTotalGold;
    var xpRewardAmount = isManual ? SafeParseInt(document.getElementById('gmToolXPRewardAmount').value) : sessionTotalXP;

    if (document.getElementById('sessionRecap').textContent == "Session recap text") {
        NegativeAlert("Please enter a recap text for this session.");
        return;
    }

    if (goldRewardAmount < 1 && xpRewardAmount < 1) {
        ConfirmWindowPopup("Are you sure you want to end the session without any rewards?", function () {
            AddToLog("The GM ended the session without any rewards. ");
            AddRecap(document.getElementById('sessionRecap').textContent);
            remove(ref(db, 'Parties/' + partyID + '/GameMaster/Session'));
        });
        return;
    }

    var allCharacters = "";
    const checkboxes = document.querySelectorAll('#SelectCharacterList input[type="checkbox"]');
    let selectedCheckboxes = [];
    let goldShares = [];
    let xpShares = [];
    checkboxes.forEach((checkbox) => {
        if (checkbox.checked) {
            selectedCheckboxes.push(checkbox.value);
            goldShares.push(lastKnownCharacterList[checkbox.value]['characterType'] == "Hireling" ? 0.5 : 1);
            xpShares.push(lastKnownCharacterList[checkbox.value]['characterType'] == "Hireling" ? 0 : 1);
        }
    });
    if (selectedCheckboxes.length < 1) {
        NegativeAlert("No characters selected.");
        return;
    }

    let goldResult = distributeAmount(goldRewardAmount, goldShares);
    let xpResult = distributeAmount(xpRewardAmount, xpShares);
    var currentShare = 0;
    for (let index = 0; index < selectedCheckboxes.length; index++) {
        allCharacters += lastKnownCharacterList[selectedCheckboxes[index]]['CharacterName'] + (lastKnownCharacterList[selectedCheckboxes[index]]['characterType'] == "Hireling" ? " (half share)" : "");
        if (index < selectedCheckboxes.length - 2)
            allCharacters += ", ";
        else if (index < selectedCheckboxes.length - 1)
            allCharacters += " and ";
        currentShare++;
    }
    //allCharacters is not used for now but keep the code, maybe i'll put it back one day.

    ConfirmWindowPopup("Are you sure you want to end the session and split " + goldRewardAmount + " gold and " + xpRewardAmount + " xp between " + allCharacters + "?", function () {

        var currentShare = 0;
        for (let index = 0; index < selectedCheckboxes.length; index++) {
            if (goldResult[currentShare] > 0) {
                set(ref(db, "Parties/" + partyID + "/Characters/" + selectedCheckboxes[index] + "/Gold"), increment(goldResult[currentShare]));
            }
            if (xpResult[currentShare] > 0) {
                set(ref(db, "Parties/" + partyID + "/Characters/" + selectedCheckboxes[index] + "/XP"), increment(xpResult[currentShare]));
            }
            currentShare++;
        }
        SelectCharacter(-1);

        var sessionProgress = "";

        get(ref(db, 'Parties/' + partyID + '/GameMaster/Session')).then((snapshot) => {
            if (snapshot.exists()) {
                var defeatedEnemiesObject = snapshot.val()['DefeatedEnemies'];
                var defeatedEnemyList = [];
                if (defeatedEnemiesObject != null) {
                    for (const [key, value] of Object.entries(defeatedEnemiesObject)) {
                        if (defeatedEnemyList.includes(value['EnemyName']))
                            defeatedEnemyList[value['EnemyName']]++;
                        else
                            defeatedEnemyList[value['EnemyName']] = 1;
                    }
                    sessionProgress += "The party defeated " + FormatDictionaryToReadable(defeatedEnemyList);
                }

                var collectedTreasureObject = snapshot.val()['Treasure'];
                var treasureList = [];
                if (collectedTreasureObject != null) {
                    for (const [key, value] of Object.entries(collectedTreasureObject)) {
                        if (treasureList.includes(value['ItemName']))
                            treasureList[value['ItemName']]++;
                        else
                            treasureList[value['ItemName']] = 1;
                    }
                    if (sessionProgress == "")
                        sessionProgress += "The party collected " + FormatDictionaryToReadable(treasureList);
                    else
                        sessionProgress += " and collected " + FormatDictionaryToReadable(treasureList);
                }
            }
            if (sessionProgress != "")
                sessionProgress += ". ";

            var resultText = "The GM ended the session. " + sessionProgress;
            if (goldRewardAmount > 0 || xpRewardAmount > 0)
                resultText += goldRewardAmount + " gold and " + xpRewardAmount + " xp is split between the party.";
            AddToLog(resultText);
            AddRecap(document.getElementById('sessionRecap').textContent);
            remove(ref(db, 'Parties/' + partyID + '/GameMaster/Session'));
        });
    });
});

document.getElementById("addCustomSessionTreasure").addEventListener("click", async function () {
    const { value: itemName } = await Swal.fire({
        input: "text",
        inputLabel: "Item name",
        inputPlaceholder: "What's the item called"
    });
    if (itemName) {
        if (itemName.length > 0) {
            var itemToAdd = GetItemClass(itemName);

            const { value: itemValue } = await Swal.fire({
                input: "number",
                inputLabel: "Item value",
                inputPlaceholder: "What's it worth?"
            });
            if (itemValue) {
                var number = SafeParseInt(itemValue);
                itemToAdd['ItemValue'] = number;
                push(ref(db, 'Parties/' + partyID + '/GameMaster/Session/Treasure'), itemToAdd);
            }
        }
        else
            NegativeAlert("Name too short.");
    }
});

document.getElementById("addCustomSessionEnemy").addEventListener("click", async function () {
    const { value: enemyName } = await Swal.fire({
        input: "text",
        inputLabel: "Enemy name",
        inputPlaceholder: "What enemy?"
    });
    if (enemyName) {
        if (enemyName.length > 0) {
            var enemyToAdd = GetCustomMonster(enemyName);

            const { value: enemyHD } = await Swal.fire({
                input: "number",
                inputLabel: "Enemy HD",
                inputPlaceholder: "How many hit die does this enemy have?"
            });
            if (enemyHD) {
                var number = SafeParseInt(enemyHD);
                enemyToAdd['HD'] = number;
                push(ref(db, 'Parties/' + partyID + '/GameMaster/Session/DefeatedEnemies'), enemyToAdd);
            }
        }
        else
            NegativeAlert("Name too short.");
    }
});

///
///Supplies
///
document.getElementById("SuppliesVillageButton").addEventListener("click", function () {
    RollDice(["1d6"], "Rolling for village supplies", "The gm is rolling to see how many supplies there are in this village...", function (rollResult) {
        var total = 0;
        rollResult.forEach(element => {
            element['rolls'].forEach(val => {
                total += val['value'];
            })
        });
        AddToLog("The GM rolled to see how many supplies are in stock in the village: " + total);
    })
});

document.getElementById("SuppliesTownButton").addEventListener("click", function () {
    RollDice(["2d6"], "Rolling for town supplies", "The gm is rolling to see how many supplies there are in this town...", function (rollResult) {
        var total = 0;
        rollResult.forEach(element => {
            element['rolls'].forEach(val => {
                total += val['value'];
            })
        });
        AddToLog("The GM rolled to see how many supplies are in stock in the town: " + total);
    })
});

document.getElementById("SuppliesCityButton").addEventListener("click", function () {
    RollDice(["4d6"], "Rolling for city supplies", "The gm is rolling to see how many supplies there are in this city...", function (rollResult) {
        var total = 0;
        rollResult.forEach(element => {
            element['rolls'].forEach(val => {
                total += val['value'];
            })
        });
        AddToLog("The GM rolled to see how many supplies are in stock in the ciy: " + total);
    })
});
///
///
///

///
///Hirelings
///
document.getElementById("HirelingsVillageButton").addEventListener("click", function () {
    RollForHirelings("city", "1d6", "2d6", 1, 0.5);
});

document.getElementById("HirelingsTownButton").addEventListener("click", function () {
    RollForHirelings("city", "1d6", "2d6");
});

document.getElementById("HirelingsCityButton").addEventListener("click", function () {
    RollForHirelings("city", "2d6", "4d6", 2);
});

function RollForHirelings(settlementName, normalRoll, doubleRoll, amountOfDice = 1, resultMultiplier = 1) {
    var diceAmount = document.getElementById('doubleHirelingRoll').checked ? doubleRoll : normalRoll;
    RollDice([diceAmount], "Rolling for hirelings in " + settlementName, "The gm is rolling to see which hirelings there are in this " + settlementName + "...", function (rollResult) {
        var total = 0;
        var result = [];
        rollResult.forEach(element => {
            element['rolls'].forEach(element => {
                result.push(element['value']);
            });
            total = result.sort((a, b) => b - a).slice(0, amountOfDice).reduce((a, b) => a + b, 0);
        });

        total = Math.ceil(total * resultMultiplier);

        var hirelingsForHire = [];
        hirelingsForHire['Torch-bearer'] = 0;
        hirelingsForHire['Warior'] = 0;
        hirelingsForHire['Magic-user'] = 0;

        for (let index = 0; index < total; index++) {
            var typeRoll = d20.roll("1d6");
            if (typeRoll >= 1 && typeRoll <= 3)
                hirelingsForHire['Torch-bearer']++;
            else if (typeRoll >= 4 && typeRoll <= 5)
                hirelingsForHire['Warior']++;
            else
                hirelingsForHire['Magic-user']++;
        }
        var resultString = "The GM rolled to see which hirelings there are in the " + settlementName + ": ";
        resultString += FormatDictionaryToReadable(hirelingsForHire);

        AddToLog(resultString + ".");
    })
}
///
///
///

function ToggleGMTab(tabToActivate) {
    CollapseAllGMTabs();
    if (activeTab != tabToActivate) {
        document.getElementById('gmKitButton' + tabToActivate).className = "ModuleButton selectedButton";
        activeTab = tabToActivate;
        document.getElementById('gmKit' + tabToActivate).style = "display:block";
    }
    else
        activeTab = -1;
}

function CollapseAllGMTabs() {
    gmTabButtons.forEach(element => {
        document.getElementById('gmKitButton' + element).className = "ModuleButton";
        document.getElementById('gmKit' + element).style.display = "none";
    });
}

var isMobile = null;
function reportWindowSize() {
    var mobileVersion = window.innerWidth < 1200;

    if (mobileVersion != isMobile) {
        isMobile = mobileVersion;
        SetPanelScale();
    }
}

window.onresize = reportWindowSize;