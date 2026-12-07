import { formatTimestamp, FormatListToReadable, LogUpdateToast, NegativeAlert } from '../lib/helpers.js?v=76';
import { PanelAlert, PanelForm } from '../lib/panel-popup.js?v=76';
import { ref, push, set, remove, get, serverTimestamp } from '../core/firebase.js?v=76';
import { fb, session, log, gm } from '../core/state.js?v=76';

const FullLogWindow = document.getElementById("FullLogWindow");
export function BuildLog() {

    FullLogWindow.innerHTML = null;
    var firstEntry = true;
    var current = 0;

    if (log.logList.length < 1) {
        FullLogWindow.innerHTML += i18next.t('log_empty_title');
        return;
    }

    log.logList.forEach(element => {
        var logEntreeDiv = document.createElement('div');
        logEntreeDiv.className = 'logEntry' + (firstEntry ? " firstLogEntry" : "");

        var logP = document.createElement('p');
        logP.innerHTML = element['Change'];
        logEntreeDiv.appendChild(logP);

        var changeP = document.createElement('p');
        changeP.className = "logEntryDate";
        changeP.innerHTML = element['Timestamp'] + " - " + element['user'];
        logEntreeDiv.appendChild(changeP);

        FullLogWindow.appendChild(logEntreeDiv);

        firstEntry = false;
        current++;
    });
}

const FullSessionRecapWindow = document.getElementById("FullSessionRecapWindow");
export function BuildSessionRecap() {
    FullSessionRecapWindow.innerHTML = null;
    var firstEntry = true;
    var current = 0;

    if (log.sessionRecapList.length < 1) {
        FullSessionRecapWindow.innerHTML += "<br><br>" + i18next.t('session_empty_title');
        return;
    }

    log.sessionRecapList.forEach(element => {

        var logEntreeDiv = document.createElement('div');
        logEntreeDiv.className = 'logEntry' + (firstEntry ? " firstLogEntry" : "");

        var logP = document.createElement('p');
        logP.innerHTML = element['Change'];
        logEntreeDiv.appendChild(logP);

        var changeP = document.createElement('p');
        changeP.className = "logEntryDate";
        changeP.innerHTML = element['Timestamp'] + " - " + element['user'];
        logEntreeDiv.appendChild(changeP);

        FullSessionRecapWindow.appendChild(logEntreeDiv);


        firstEntry = false;
        current++;
    });

    //Only show 'show more' button when there is actually more to show
    if (log.sessionRecapList.length < 2)
        return;
}

const FullRumourWindow = document.getElementById("RumoursLogWindow");
export function BuildRumoursWindow() {
    FullRumourWindow.innerHTML = null;
    var firstEntry = true;
    var current = 0;
    var visible = false;

    if (gm.worldEvents != null)
        for (const [key, value] of Object.entries(gm.worldEvents)) {
            if (value['VisibleToPlayer'] && value['EventType'] == "Rumour") {
                visible = true;
                var logEntreeDiv = document.createElement('div');
                logEntreeDiv.className = 'logEntry' + (firstEntry ? " firstLogEntry" : "");

                // newEnemy['EventName'] = eventName;
                // newEnemy['EventSource'] = "Unknown";
                // newEnemy['EventType'] = "Unknown";

                var logP = document.createElement('p');
                logP.innerHTML = value['EventSource'] + " - " + value['EventName'];
                logP.style = "font-weight: bold;  margin-bottom: 5px;";
                logEntreeDiv.appendChild(logP);

                var changeP = document.createElement('p');
                changeP.className = "logEntryDate";
                changeP.innerHTML = value['EventContent'].replace(/\n/g, '<br>');
                changeP.style = "font-style: italic;  font-size: .8em;";
                logEntreeDiv.appendChild(changeP);
                FullRumourWindow.appendChild(logEntreeDiv);

                firstEntry = false;
                current++;
            }
        }

    if (!visible) {
        FullRumourWindow.innerHTML += "<br><br>" + i18next.t('rumours_empty_title');
        return;
    }
}

export function BuildQuestsWindow() {
    document.getElementById('ActiveQuests').innerHTML = null;
    var visible = false;

    if (gm.worldEvents != null)
        for (const [key, value] of Object.entries(gm.worldEvents)) {
            if (value['VisibleToPlayer'] && value['EventType'] == "Quest") {
                visible = true;
                var logEntreeDiv = document.createElement('div');
                logEntreeDiv.style = "margin-top:15px";

                // newEnemy['EventName'] = eventName;
                // newEnemy['EventSource'] = "Unknown";
                // newEnemy['EventType'] = "Unknown";

                var logP = document.createElement('p');
                logP.innerHTML = value['EventSource'] + " - " + value['EventName'];
                logP.style = "font-weight: bold;  margin-bottom: 5px;";
                logEntreeDiv.appendChild(logP);

                var changeP = document.createElement('p');
                changeP.innerHTML = value['EventContent'].replace(/\n/g, '<br>');
                changeP.style = "font-style: italic;  font-size: .8em;";
                logEntreeDiv.appendChild(changeP);
                document.getElementById('ActiveQuests').appendChild(logEntreeDiv);

            }
        }

    document.getElementById('questPanel').style.display = visible ? "" : "none";
}



var listPanelItems = ["FullLogWindow", "FullSessionRecapWindow", "RumoursLogWindow"];
listPanelItems.forEach(element => {
    var toOpen = "open" + element;
    document.getElementById(toOpen).addEventListener("click", function (event) { SetListPanelButtonActive(element) });
});

//Open log by default
SetListPanelButtonActive(listPanelItems[0]);
export function SetListPanelButtonActive(panelToActivate) {
    listPanelItems.forEach(element => {
        document.getElementById("open" + element).className = "ModuleButton" + (element == panelToActivate ? " selectedButton" : "");
        document.getElementById(element).style.display = (element == panelToActivate ? "Block" : "None");
    });
}

///LOG
export function AddToLog(change) {
    if (session.currentPartyID == -1)
        return;
    var newLogEntree = {};
    newLogEntree['Change'] = change;
    var today = new Date();
    newLogEntree['Timestamp'] = i18next.t('timestamp_log', { date: today.toLocaleDateString(), hour: today.getHours().toString().padStart(2, '0'), minute: today.getMinutes().toString().padStart(2, '0') });
    newLogEntree['user'] = session.user != null ? session.user.displayName : i18next.t('unknown_user');
    const REF = ref(fb.db, "Parties/" + session.currentPartyID + "/Log/");
    push(REF, newLogEntree).then(() => {
        // Ensure only the last 50 items remain
        get(REF).then((snapshot) => {

            if (Object.keys(snapshot.val()).length > 100) {
                const firstKey = Object.keys(snapshot.val())[0]; // Get the oldest entry's key
                remove(ref(fb.db, "Parties/" + session.currentPartyID + "/Log/" + firstKey));
            }
        });
    });
}

//Session reminders
export function AddRecap(change) {
    var newRecapEntree = {};
    newRecapEntree['Change'] = change;
    var today = new Date();
    newRecapEntree['Timestamp'] = i18next.t('timestamp_log', { date: today.toLocaleDateString(), hour: today.getHours().toString().padStart(2, '0'), minute: today.getMinutes().toString().padStart(2, '0') });
    const REF = ref(fb.db, "Parties/" + session.currentPartyID + "/SessionRecaps/");
    push(REF, newRecapEntree).then(() => {
        // Ensure only the last 50 items remain
        get(REF).then((snapshot) => {

            if (Object.keys(snapshot.val()).length > 100) {
                const firstKey = Object.keys(snapshot.val())[0]; // Get the oldest entry's key
                remove(ref(fb.db, "Parties/" + session.currentPartyID + "/SessionRecaps/" + firstKey));
            }
        });
    });
}

export function InformationAlert(alertText, title, addToLog = true) {
    PanelAlert(alertText, { title: title || i18next.t('popups.info_title'), isHtml: true });
    if (addToLog)
        AddToLog(alertText);
}

["CopyPartyID", "InvitePlayersButton"].forEach(id => document.getElementById(id).addEventListener("click", function () {
    const inviteLink = window.location.origin + window.location.pathname + "?partyID=" + session.currentPartyID;
    navigator.clipboard.writeText(inviteLink);
    LogUpdateToast(i18next.t('popups.copied_invite_link'));
}));

document.getElementById('ChangePartyNameButton').addEventListener("click", async function (event) {

    if (session.currentPartyID == -1)
        return;

    const form = await PanelForm({
        title: i18next.t('party_name_title'),
        fields: [{ key: 'name', label: i18next.t('short_words.name'), placeholder: i18next.t('party_name_title'), required: true }]
    });
    if (form)
        set(ref(fb.db, 'Parties/' + session.currentPartyID + '/PartyName'), form.name);
});

//GM TOOLS
