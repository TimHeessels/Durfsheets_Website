import { session, character } from '../core/state.js?v=76';
import { FormatListToReadable } from '../lib/helpers.js?v=76';

const statusGroups = ["Away", "Retired", "Dead"];
const mouseThreshold = 6;
const touchHoldDelay = 300;
const touchSlop = 10;
const groupOpenDelay = 500;
const moveDuration = 400;
const switchSettleTime = 150;
const switchSettleDistance = 24;

let hooks = null;
let pending = null;
let drag = null;
let swallowClick = false;
let heldSnapshot = null;

//Character info
function GetInfo(id) {
    return character.firebaseCharacterBasic?.[id] ?? null;
}

function GetType(info) {
    const type = info?.['characterType'];
    return (type == null || type == "") ? "Player" : type;
}

function GetState(info) {
    const state = info?.['characterState'];
    return (state == null || state == "") ? "Active" : state;
}

//State for a drop on a type group
function PresentState(id) {
    return GetState(GetInfo(id)) == "Unconscious" ? "Unconscious" : "Active";
}

function GetLoyalty(info) {
    const loyalty = info?.['CharacterLoyalty'];
    return (loyalty == null || loyalty == "") ? "-1" : String(loyalty);
}

function GetName(id) {
    return GetInfo(id)?.['CharacterName'] || i18next.t('party_drag.unnamed');
}

function GetCompanions(id) {
    return Object.entries(character.firebaseCharacterBasic ?? {})
        .filter(([key, info]) => key != id && info != null && GetLoyalty(info) == String(id))
        .map(([key]) => key);
}

//Plans
export function PlanStateMove(id, newState) {
    const info = GetInfo(id);
    if (info == null || GetState(info) == newState)
        return null;

    const plan = { kind: "state", id, newState, changes: { [id]: { characterState: newState } }, followers: [], detached: [] };
    if (GetType(info) != "Player")
        return plan;

    GetCompanions(id).forEach(companion => {
        const companionState = GetState(GetInfo(companion));
        if (newState == "Dead") {
            plan.detached.push(companion);
            plan.changes[companion] = { CharacterLoyalty: -1 };
        }
        else if (companionState != "Dead" && companionState != newState) {
            plan.followers.push(companion);
            plan.changes[companion] = { characterState: newState };
        }
    });
    return plan;
}

export function PlanLoyaltyMove(id, ownerId) {
    const info = GetInfo(id);
    const owner = GetInfo(ownerId);
    if (info == null || owner == null || id == ownerId)
        return null;
    if (GetType(info) == "Player" || GetType(owner) != "Player")
        return null;
    if (GetState(owner) == "Dead" || GetState(owner) == "Retired")
        return null;
    if (GetLoyalty(info) == String(ownerId))
        return null;
    return { kind: "loyalty", id, ownerId };
}

export function GetPlanNames(plan) {
    return FormatListToReadable([plan.id, ...plan.followers].map(GetName));
}

export function GetDetachedNames(plan) {
    return FormatListToReadable(plan.detached.map(GetName));
}

//Setup
export function InitPartyDrag(appHooks) {
    hooks = appHooks;
    document.addEventListener("pointerdown", OnPointerDown);
    document.addEventListener("click", OnClickCapture, true);
    document.addEventListener("contextmenu", OnContextMenu, true);
    document.addEventListener("touchmove", OnTouchMove, { passive: false });
}

export function IsPartyDragActive() {
    return drag != null;
}

function GetDraggableButton(target) {
    if (!session.partyOverviewOpen)
        return null;
    const button = target?.closest?.(".CharacterButton");
    if (button == null || GetInfo(button.id) == null)
        return null;
    if (button.closest("#PlayersGroup") == null && button.closest("#PartyListOther") == null)
        return null;
    return button;
}

//Pointer handling
function OnPointerDown(event) {
    if (drag != null || pending != null || event.button != 0)
        return;
    const button = GetDraggableButton(event.target);
    if (button == null)
        return;

    pending = { button, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, isTouch: event.pointerType != "mouse", timer: null };
    if (pending.isTouch) {
        pending.timer = setTimeout(() => {
            if (pending != null)
                StartDrag(pending.lastX ?? pending.startX, pending.lastY ?? pending.startY);
        }, touchHoldDelay);
    }
    document.addEventListener("pointermove", OnPointerMove);
    document.addEventListener("pointerup", OnPointerUp);
    document.addEventListener("pointercancel", OnPointerCancel);
    document.addEventListener("keydown", OnKeyDown);
}

function OnPointerMove(event) {
    if (event.pointerId != (pending ?? drag)?.pointerId)
        return;
    if (pending != null) {
        const distance = Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY);
        pending.lastX = event.clientX;
        pending.lastY = event.clientY;
        if (pending.isTouch) {
            if (distance > touchSlop)
                StopListening();
            return;
        }
        if (distance < mouseThreshold)
            return;
        StartDrag(event.clientX, event.clientY);
    }
    if (drag != null) {
        event.preventDefault();
        MoveDrag(event.clientX, event.clientY);
    }
}

function OnPointerUp(event) {
    if (event.pointerId != (pending ?? drag)?.pointerId)
        return;
    if (drag == null) {
        StopListening();
        return;
    }
    MoveDrag(event.clientX, event.clientY);
    const plan = drag.target?.plan ?? null;
    const openGroup = plan != null ? (drag.placeholder ?? drag.target.element).closest(".CollapsibleGroup")?.dataset.groupKey : null;
    swallowClick = true;
    setTimeout(() => swallowClick = false, 0);
    EndDrag(openGroup);
    if (plan != null)
        hooks.applyPlan(plan);
}

function OnPointerCancel(event) {
    if (event.pointerId != (pending ?? drag)?.pointerId)
        return;
    EndDrag();
}

function OnKeyDown(event) {
    if (event.key == "Escape" && drag != null) {
        event.preventDefault();
        EndDrag();
    }
}

function OnClickCapture(event) {
    if (!swallowClick)
        return;
    swallowClick = false;
    event.stopPropagation();
    event.preventDefault();
}

function OnContextMenu(event) {
    if (pending != null || drag != null)
        event.preventDefault();
}

function OnTouchMove(event) {
    if (drag != null)
        event.preventDefault();
}

function StopListening() {
    if (pending?.timer != null)
        clearTimeout(pending.timer);
    pending = null;
    document.removeEventListener("pointermove", OnPointerMove);
    document.removeEventListener("pointerup", OnPointerUp);
    document.removeEventListener("pointercancel", OnPointerCancel);
    document.removeEventListener("keydown", OnKeyDown);
}

//Drag lifecycle
function StartDrag(x, y) {
    const { button, pointerId } = pending;
    if (pending.timer != null)
        clearTimeout(pending.timer);
    pending = null;

    const id = button.id;
    const companions = GetType(GetInfo(id)) == "Player" ? GetCompanions(id) : [];
    const wrapper = document.getElementById("characterWrapper_" + id);
    const carried = wrapper != null && wrapper.querySelector(".CharacterButton:not([id='" + id + "'])") != null ? wrapper : button;
    const rect = carried.getBoundingClientRect();
    const cardRect = button.getBoundingClientRect();
    const cards = carried.querySelectorAll(".CharacterButton");
    const carriedHeight = carried == button ? cardRect.height : cards[cards.length - 1].getBoundingClientRect().bottom - rect.top;
    const tempZones = [];
    const reservedLists = [];
    statusGroups.forEach(key => {
        const list = hooks.getStatusGroupList(key);
        list.closest(".CollapsibleGroup").classList.add("isOpen");
        if (list.children.length == 0) {
            list.style.minHeight = (carriedHeight + 5) + "px";
            reservedLists.push(list);
        }
    });

    const ghost = carried.cloneNode(true);
    [ghost, ...ghost.querySelectorAll("[id]")].forEach(el => {
        if (el.classList.contains("CharacterButton"))
            el.dataset.ghostId = el.id;
        el.removeAttribute("id");
    });
    ghost.classList.add(carried == button ? "PartyDragGhost" : "PartyDragGhostGroup");
    ghost.style.width = rect.width + "px";
    if (carried == button) {
        ghost.style.height = rect.height + "px";
        ghost.style.marginLeft = "0px";
    }
    const unseen = companions.filter(companion => !carried.contains(document.getElementById(companion)));
    if (unseen.length > 0) {
        const badge = document.createElement("div");
        badge.className = "PartyDragBadge";
        badge.textContent = "+ " + FormatListToReadable(unseen.map(GetName));
        ghost.appendChild(badge);
    }
    document.body.appendChild(ghost);

    const sources = [id, ...companions].map(key => document.getElementById(key)).filter(el => el != null);
    sources.forEach(el => el.classList.add("isDragSource"));

    drag = {
        id, pointerId, ghost, sources, tempZones, reservedLists,
        offsetX: x - rect.left, offsetY: y - rect.top,
        width: cardRect.width, height: cardRect.height,
        groupHeight: carried == button ? null : carriedHeight,
        target: null, hoverGroup: null, hoverTimer: null, openedGroups: []
    };
    document.body.classList.add("partyDragging");
    MoveDrag(x, y);
}

function MoveDrag(x, y) {
    if (drag == null)
        return;
    drag.ghost.style.transform = `translate(${x - drag.offsetX}px, ${y - drag.offsetY}px)`;

    drag.lastX = x;
    drag.lastY = y;
    const element = document.elementFromPoint(x, y);
    UpdateHoverOpen(element);
    if (IsOverPlaceholder(x, y))
        return;
    const target = ResolveTarget(element, x, y);
    if (SameTarget(target, drag.target) || IsSwitchSettling(target, x, y))
        return;
    drag.lastSwitch = { from: drag.target, x, y, time: performance.now() };
    const before = SnapshotCardRects();
    ClearIndicators();
    drag.target = target;
    ShowIndicators();
    AnimateCardsFrom(before);
}

//Holds a fresh target until the pointer really moves, so a layout shift can't flip it back
function IsSwitchSettling(target, x, y) {
    const last = drag.lastSwitch;
    if (last == null || Math.hypot(x - last.x, y - last.y) >= switchSettleDistance)
        return false;
    if (target != null && drag.target != null && target.kind == drag.target.kind && target.element == drag.target.element)
        return false;
    return SameTarget(target, last.from) || performance.now() - last.time < switchSettleTime;
}

function EndDrag(openGroup = null) {
    StopListening();
    if (drag == null)
        return;
    const before = SnapshotCardRects();
    drag.ghost.style.rotate = "0deg";
    drag.ghost.querySelectorAll("[data-ghost-id]").forEach(el => before.set(el.dataset.ghostId, el.getBoundingClientRect()));
    if (drag.ghost.dataset.ghostId != null)
        before.set(drag.ghost.dataset.ghostId, drag.ghost.getBoundingClientRect());
    ClearIndicators();
    clearTimeout(drag.hoverTimer);
    drag.ghost.remove();
    drag.sources.forEach(el => el.classList.remove("isDragSource"));
    drag.tempZones.forEach(zone => zone.remove());
    drag.reservedLists.forEach(list => list.style.minHeight = "");
    document.body.classList.remove("partyDragging");
    drag = null;
    heldSnapshot = before;
    hooks.onDragEnd(openGroup);
    heldSnapshot = null;
    AnimateCardsFrom(before);
}

//Targets
function ResolveTarget(element, x, y) {
    if (element == null)
        return null;

    const card = element.closest(".CharacterButton");
    if (card != null && !card.classList.contains("PartyDragGhost")) {
        const plan = PlanLoyaltyMove(drag.id, card.id);
        if (plan != null)
            return { kind: "card", element: card, plan, index: -1 };
    }

    const group = element.closest(".CollapsibleGroup");
    if (group == null || (group.closest("#PlayersGroup") == null && group.closest("#PartyListOther") == null))
        return null;
    const key = group.dataset.groupKey;
    const newState = statusGroups.includes(key) ? key : PresentState(drag.id);
    return ResolveGroupTarget(group, newState, x, y);
}

function ResolveGroupTarget(group, newState, x, y) {
    const statePlan = PlanStateMove(drag.id, newState);
    const plan = statePlan ?? { kind: "state", id: drag.id, newState, changes: {}, followers: [], detached: [] };
    plan.stateChanged = statePlan != null;
    plan.reordered = false;

    const landing = GetLanding(newState);
    let insert = null;
    if (landing != null && !landing.nested && group.classList.contains("isOpen") && landing.container.closest(".CollapsibleGroup") == group) {
        insert = GetInsertion(landing.container, x, y);
        if (insert.changed && insert.items.length > 0) {
            plan.reordered = true;
            insert.ids.forEach((id, index) => plan.changes[id] = { ...plan.changes[id], ListOrder: index });
        }
        else
            insert = null;
    }

    if (!plan.stateChanged && !plan.reordered)
        return { kind: "group", element: group, plan: null, index: -1 };
    return { kind: "group", element: group, plan, landing, insert, index: insert?.index ?? -1 };
}

function SameTarget(a, b) {
    if (a == null || b == null)
        return a == b;
    return a.kind == b.kind && a.element == b.element && a.index == b.index && (a.plan == null) == (b.plan == null);
}

//Insertion point among the cards of the same type, from the pointer
function GetListEntryId(child) {
    return child.id.startsWith("characterWrapper_") ? child.id.slice("characterWrapper_".length) : child.id;
}

function GetInsertion(container, x, y) {
    const type = GetType(GetInfo(drag.id));
    const entries = [...container.children]
        .map(child => ({ id: GetListEntryId(child), element: child, card: child.classList.contains("CharacterButton") ? child : child.querySelector(".CharacterButton") }))
        .filter(entry => entry.card != null && GetInfo(entry.id) != null && GetType(GetInfo(entry.id)) == type);
    const current = entries.map(entry => entry.id);
    const items = entries.filter(entry => entry.id != drag.id);
    const stacked = IsStacked(container);
    const rects = items.map(entry => GetEntryRect(entry, stacked));

    const slot = GetSlotIndex(container, current);
    let index = items.length;
    if (slot != null) {
        const hovered = rects.findIndex(rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
        index = hovered < 0 ? slot : hovered < slot ? hovered : hovered + 1;
    }
    else if (stacked)
        index = rects.findIndex(rect => y < rect.top + rect.height / 2);
    if (index < 0)
        index = items.length;
    else if (slot == null && !stacked && items.length > 0) {
        let rowTop = rects[0].top;
        let bestDistance = Infinity;
        rects.forEach(rect => {
            const distance = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
            if (distance < bestDistance) {
                bestDistance = distance;
                rowTop = rect.top;
            }
        });
        const row = rects.map((rect, i) => i).filter(i => Math.abs(rects[i].top - rowTop) < rects[i].height / 2);
        index = row.find(i => x < rects[i].left + rects[i].width / 2) ?? (row[row.length - 1] + 1);
    }

    const ids = items.map(entry => entry.id);
    ids.splice(index, 0, drag.id);
    const changed = ids.length != current.length || ids.some((id, i) => id != current[i]);
    return { container, items, ids, index, changed, stacked };
}

//Where the card currently sits in this list: its placeholder, or the card itself before it has moved
function GetSlotIndex(container, current) {
    if (drag.placeholder?.parentElement == container && drag.target?.insert?.container == container)
        return drag.target.insert.index;
    const source = current.indexOf(drag.id);
    return source >= 0 && drag.hiddenSource == null ? source : null;
}

function IsStacked(container) {
    const style = getComputedStyle(container);
    return !style.display.includes("flex") || style.flexDirection.startsWith("column");
}

function GetEntryRect(entry, stacked) {
    return GetLayoutRect(stacked ? entry.element : entry.card);
}

//Rect without the move animation's transform, so moving cards don't shift the drop point
function GetLayoutRect(element) {
    const rect = element.getBoundingClientRect();
    const transform = getComputedStyle(element).transform;
    if (transform == null || transform == "none")
        return rect;
    const matrix = new DOMMatrixReadOnly(transform);
    return { left: rect.left - matrix.e, right: rect.right - matrix.e, top: rect.top - matrix.f, bottom: rect.bottom - matrix.f, width: rect.width, height: rect.height };
}

//Card move animation
function GetPartyCards() {
    return document.querySelectorAll("#PlayersGroup .CharacterButton, #PartyListOther .CharacterButton");
}

export function SnapshotCardRects() {
    if (heldSnapshot != null)
        return heldSnapshot;
    const snapshot = new Map();
    GetPartyCards().forEach(card => {
        const rect = card.getBoundingClientRect();
        if (card.id != "" && rect.width > 0 && rect.height > 0)
            snapshot.set(card.id, { left: rect.left, top: rect.top });
    });
    return snapshot;
}

export function AnimateCardsFrom(snapshot) {
    if (snapshot == null || snapshot.size == 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
    const cards = [...GetPartyCards()].filter(card => snapshot.has(card.id));
    cards.forEach(card => card.getAnimations().filter(animation => animation.id == "partyMove").forEach(animation => animation.cancel()));
    const moves = cards.map(card => {
        const rect = card.getBoundingClientRect();
        const from = snapshot.get(card.id);
        return { card, dx: from.left - rect.left, dy: from.top - rect.top, visible: rect.width > 0 && rect.height > 0 };
    });
    moves.forEach(({ card, dx, dy, visible }) => {
        if (!visible || (Math.abs(dx) < 1 && Math.abs(dy) < 1))
            return;
        card.animate([
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: "translate(0px, 0px)" }
        ], { id: "partyMove", duration: moveDuration, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    });
}

function UpdateHoverOpen(element) {
    const group = element?.closest?.(".CollapsibleGroup") ?? null;
    if (group == drag.hoverGroup)
        return;
    clearTimeout(drag.hoverTimer);
    drag.hoverGroup = group;
    if (group == null || group.classList.contains("isOpen"))
        return;
    drag.hoverTimer = setTimeout(() => {
        if (drag == null || drag.hoverGroup != group)
            return;
        const before = SnapshotCardRects();
        drag.lastSwitch = { from: drag.target, x: drag.lastX, y: drag.lastY, time: performance.now() };
        group.classList.add("isOpen");
        ClearIndicators();
        drag.target = ResolveTarget(group, drag.lastX, drag.lastY);
        ShowIndicators();
        AnimateCardsFrom(before);
    }, groupOpenDelay);
}

//Indicators
function ShowIndicators() {
    const target = drag.target;
    document.body.classList.toggle("partyDragInvalid", target?.plan == null);
    if (target == null || target.plan == null)
        return;

    target.element.classList.add("isDropTarget");
    if (target.kind == "card") {
        drag.placeholder = CreatePlaceholder(true);
        drag.placeholder.textContent = GetTargetLabel(target.plan);
        target.element.parentElement.appendChild(drag.placeholder);
        return;
    }

    if (target.insert != null) {
        const insert = target.insert;
        const sourceEntry = [...insert.container.children].find(child => GetListEntryId(child) == drag.id);
        if (sourceEntry != null) {
            sourceEntry.style.display = "none";
            drag.hiddenSource = sourceEntry;
        }
        drag.placeholder = CreatePlaceholder(false, insert.container);
        const next = insert.items[insert.index]?.element ?? insert.items[insert.items.length - 1].element.nextSibling;
        insert.container.insertBefore(drag.placeholder, next);
        return;
    }

    const landing = target.landing;
    if (landing == null)
        return;
    drag.placeholder = CreatePlaceholder(landing.nested, landing.container);
    landing.container.insertBefore(drag.placeholder, landing.before);
}

function IsOverPlaceholder(x, y) {
    if (drag.placeholder == null || !drag.placeholder.isConnected)
        return false;
    const rect = drag.placeholder.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function ClearIndicators() {
    document.querySelectorAll(".isDropTarget").forEach(el => el.classList.remove("isDropTarget"));
    document.body.classList.remove("partyDragInvalid");
    drag?.placeholder?.remove();
    if (drag?.hiddenSource != null)
        drag.hiddenSource.style.display = "";
    if (drag != null) {
        drag.placeholder = null;
        drag.hiddenSource = null;
    }
}

function GetTargetLabel(plan) {
    const type = GetType(GetInfo(plan.id));
    if (type == "Vehicle" || type == "Storage")
        return i18next.t('party_drag.label_owner', { characterName: GetName(plan.ownerId) });
    return i18next.t('party_drag.label_loyal_to', { characterName: GetName(plan.ownerId) });
}

function CreatePlaceholder(nested, container = null) {
    const placeholder = document.createElement("div");
    placeholder.className = "PartyDropPlaceholder" + (nested ? " isNested" : "");
    const carriesGroup = !nested && drag.groupHeight != null && !(drag.target?.plan?.detached?.length > 0);
    placeholder.style.height = (carriesGroup ? drag.groupHeight : drag.height) + "px";
    if (!nested) {
        const sibling = container?.querySelector(".CharacterButton:not(.isDragSource)");
        if (sibling != null)
            placeholder.style.width = sibling.getBoundingClientRect().width + "px";
    }
    placeholder.textContent = GetName(drag.id);
    return placeholder;
}

//Where the dragged card lands, following the placement rules of addCharacterButton
function GetLanding(newState) {
    const info = { ...GetInfo(drag.id), characterState: newState };
    const type = GetType(info);
    const state = GetState(info);

    if (state == "Dead" || state == "Retired")
        return SortedLanding(hooks.getStatusGroupList(state), info);

    const ownerWrapper = document.getElementById("characterWrapper_" + GetLoyalty(info));
    if (state == "Away") {
        if (type != "Player" && ownerWrapper?.closest("#TypeAway") != null)
            return { container: ownerWrapper, before: null, nested: true };
        return SortedLanding(hooks.getStatusGroupList("Away"), info);
    }

    if (type == "Player")
        return SortedLanding(document.getElementById("PartyList"), info);
    if (ownerWrapper != null)
        return { container: ownerWrapper, before: null, nested: true };
    const list = hooks.getTypeGroupList(type, info);
    const parent = list.closest(".CollapsibleGroup").parentElement;
    if (!drag.tempZones.includes(parent) && list.children.length == 0) {
        parent.classList.add("isTempDropZone");
        list.closest(".CollapsibleGroup").classList.add("isOpen");
        drag.tempZones.push(parent);
    }
    return SortedLanding(list, info);
}

function SortedLanding(container, info) {
    const before = [...container.children].find(child => {
        const childId = GetListEntryId(child);
        const childInfo = GetInfo(childId);
        return childInfo != null && childId != drag.id && hooks.compareOrder(drag.id, info, childId, childInfo) < 0;
    }) ?? null;
    return { container, before, nested: false };
}
