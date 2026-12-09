import { formatTimestamp, FormatListToReadable, LogUpdateToast, NegativeAlert } from '../lib/helpers.js?v=77';
import { PanelAlert, PanelForm } from '../lib/panel-popup.js?v=77';
import { ref, push, set, remove, get, serverTimestamp } from '../core/firebase.js?v=77';
import { fb, session, log, gm } from '../core/state.js?v=77';
import { SetMultilineText } from '../lib/rich-text.js?v=77';

//Entries from before PlainText were stored as HTML
function SetEntryText(element, entry) {
    if (entry['PlainText']) {
        SetMultilineText(element, entry['Change']);
        return;
    }
    const html = String(entry['Change'] ?? '').replace(/<br\s*\/?>/gi, '\n');
    SetMultilineText(element, new DOMParser().parseFromString(html, 'text/html').body.textContent);
}

function AppendEmptyText(container, text, withSpacing) {
    if (withSpacing)
        container.append(document.createElement("br"), document.createElement("br"));
    container.append(text);
}

//Log and recap rows
function BuildEntryList(container, entries, emptyKey, withUser) {
    container.replaceChildren();
    if (entries.length < 1) {
        AppendEmptyText(container, i18next.t(emptyKey), false);
        return;
    }

    entries.forEach(element => {
        const entry = document.createElement('div');
        entry.className = 'ChronicleEntry ChronicleLogEntry';

        const text = document.createElement('p');
        SetEntryText(text, element);
        entry.appendChild(text);

        const meta = document.createElement('span');
        meta.className = 'ChronicleEntrySource';
        meta.textContent = withUser && element['user'] ? element['Timestamp'] + " · " + element['user'] : element['Timestamp'];
        entry.appendChild(meta);

        container.appendChild(entry);
    });
}

const FullLogWindow = document.getElementById("FullLogWindow");
export function BuildLog() {
    BuildEntryList(FullLogWindow, log.logList, 'log_empty_title', true);
}

const FullSessionRecapWindow = document.getElementById("FullSessionRecapWindow");
export function BuildSessionRecap() {
    BuildEntryList(FullSessionRecapWindow, log.sessionRecapList, 'session_empty_title', false);
}

//World events
function BuildWorldEventPage(windowId, countId, eventType, emptyKey) {
    const page = document.getElementById(windowId);
    page.replaceChildren();
    var count = 0;

    if (gm.worldEvents != null)
        for (const value of Object.values(gm.worldEvents)) {
            if (!value['VisibleToPlayer'] || value['EventType'] != eventType)
                continue;
            count++;

            const entry = document.createElement('div');
            entry.className = 'ChronicleEntry';

            const name = document.createElement('b');
            name.textContent = value['EventName'];
            entry.appendChild(name);

            if (value['EventSource']) {
                const source = document.createElement('span');
                source.className = 'ChronicleEntrySource';
                source.textContent = value['EventSource'];
                entry.appendChild(source);
            }

            if (value['EventContent']) {
                const content = document.createElement('p');
                SetMultilineText(content, value['EventContent']);
                entry.appendChild(content);
            }
            page.appendChild(entry);
        }

    if (count == 0)
        AppendEmptyText(page, i18next.t(emptyKey), false);

    const countBadge = document.getElementById(countId);
    countBadge.textContent = count;
    countBadge.style.display = count > 0 ? "" : "none";
}

export function BuildRumoursWindow() {
    BuildWorldEventPage("RumoursLogWindow", "RumoursCount", "Rumour", 'rumours_empty_title');
}

export function BuildQuestsWindow() {
    BuildWorldEventPage("QuestsWindow", "QuestsCount", "Quest", 'quests_empty_title');
}

//Chronicle tabs
var listPanelItems = ["FullLogWindow", "QuestsWindow", "RumoursLogWindow", "FullSessionRecapWindow", "PartyNotesWindow"];
listPanelItems.forEach(element => {
    document.getElementById("open" + element).addEventListener("click", function () { SetListPanelButtonActive(element) });
});

//Open log by default
SetListPanelButtonActive(listPanelItems[0]);
export function SetListPanelButtonActive(panelToActivate) {
    listPanelItems.forEach(element => {
        const isActive = element == panelToActivate;
        const tab = document.getElementById("open" + element);
        tab.classList.toggle("isSelected", isActive);
        tab.setAttribute("aria-selected", isActive);
        document.getElementById(element).style.display = isActive ? "block" : "none";
    });
}

///LOG
export function AddToLog(change) {
    if (session.currentPartyID == -1)
        return;
    var newLogEntree = {};
    newLogEntree['Change'] = change;
    newLogEntree['PlainText'] = true;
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
    newRecapEntree['PlainText'] = true;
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
    PanelAlert(alertText, { title: title || i18next.t('popups.info_title') });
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
