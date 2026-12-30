import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, useTemplateRef, } from 'vue';
import { GhostBadge, GhostButton, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteGroup, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteLabel, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteSeparator, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, GhostContextMenu, GhostContextMenuContent, GhostContextMenuItem, GhostContextMenuLabel, GhostContextMenuSeparator, GhostContextMenuTrigger, GhostKbd, GhostMenubar, GhostMenubarContent, GhostMenubarItem, GhostMenubarMenu, GhostMenubarRadioGroup, GhostMenubarRadioItem, GhostMenubarSeparator, GhostMenubarTrigger, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, useGhostToast, } from '@ghostvue/themes';
import DeploymentDetail from './DeploymentDetail.vue';
import { canRun, deploymentStatusTones, initialDeployments, nextDeploymentId, productionFor, projects, slotLabel, workspaceName, } from './deployments';
import './deploy-console.css';
const { toast } = useGhostToast();
const prefix = useId();
const frame = useTemplateRef('frame');
const deployments = shallowRef(initialDeployments);
const selectedSlot = ref('checkout-api/production/us-east');
const expanded = ref([...projects]);
const tab = ref('overview');
/*
 * Below the two-column width the service tree collapses behind the Services
 * button. CSS decides the width (a container query on the console), so this
 * flag only matters while the console is narrow.
 */
const treeOpen = ref(false);
const paletteOpen = ref(false);
const search = ref('');
const announcement = ref('');
const selected = computed(() => deployments.value.find((entry) => entry.slot === selectedSlot.value));
function deploymentsOf(project) {
    return deployments.value.filter((entry) => entry.project === project);
}
const actionOrder = ['promote', 'rollback', 'redeploy'];
function actionsFor(entry) {
    return actionOrder.filter((action) => canRun(deployments.value, entry, action));
}
const selectedActions = computed(() => selected.value ? actionsFor(selected.value) : []);
/** Visible action label for menus, which already name the deployment. */
const menuLabels = {
    promote: 'Promote to production',
    rollback: 'Roll back',
    redeploy: 'Redeploy',
};
/** Palette label: the palette lists every deployment, so it names one. */
function paletteLabel(entry, action) {
    switch (action) {
        case 'promote':
            return `Promote ${entry.project} ${entry.release.version} to production`;
        case 'rollback':
            return `Roll back ${entry.project} production to ${entry.previous?.version ?? ''}`;
        case 'redeploy':
            return `Redeploy ${entry.project} ${entry.channel}`;
    }
}
// ---------------------------------------------------------------------------
// Rollouts
// ---------------------------------------------------------------------------
/** Percent rolled out per slot while it is Building. */
const rollouts = ref({});
const timers = new Map();
const ROLLOUT_STEP_MS = 600;
const ROLLOUT_STEP_PERCENT = 20;
const rolloutSteps = [
    'Build finished',
    'Starting instances',
    'Health check passed',
    'Shifting traffic',
    'Rollout complete',
];
function replace(slot, change) {
    deployments.value = deployments.value.map((entry) => entry.slot === slot ? change(entry) : entry);
}
/** Clears the region first so a repeated message is announced again. */
async function announce(message) {
    announcement.value = '';
    await nextTick();
    announcement.value = message;
}
/**
 * Advances a slot that was just set to Building in fixed steps, appending a
 * log line per step. `finish` gives the deployment its final status and
 * fields, and the polite status region then says it is done.
 */
function startRollout(slot, finish, doneMessage) {
    rollouts.value = { ...rollouts.value, [slot]: 0 };
    let step = 0;
    const timer = setInterval(() => {
        const line = rolloutSteps[step] ?? 'Rollout complete';
        step += 1;
        const percent = Math.min(100, step * ROLLOUT_STEP_PERCENT);
        replace(slot, (entry) => ({ ...entry, logs: [...entry.logs, line] }));
        if (percent < 100) {
            rollouts.value = { ...rollouts.value, [slot]: percent };
            return;
        }
        clearInterval(timer);
        timers.delete(slot);
        rollouts.value = Object.fromEntries(Object.entries(rollouts.value).filter(([key]) => key !== slot));
        replace(slot, finish);
        const done = deployments.value.find((entry) => entry.slot === slot);
        if (done)
            void announce(doneMessage(done));
    }, ROLLOUT_STEP_MS);
    timers.set(slot, timer);
}
function run(entry, action) {
    // Menus and the palette are built from the same rule, but the data can
    // change between rendering a command and choosing it.
    if (!canRun(deployments.value, entry, action))
        return;
    const building = 'Building';
    if (action === 'promote') {
        const target = productionFor(deployments.value, entry);
        if (!target)
            return;
        const release = entry.release;
        replace(target.slot, (current) => ({
            ...current,
            id: nextDeploymentId(deployments.value),
            release,
            previous: current.serving ?? current.release,
            // The old release keeps serving until the rollout finishes.
            serving: current.serving ?? current.release,
            status: building,
            author: 'You',
            started: 'Just now',
            logs: [`Promoting ${release.version} from staging`],
        }));
        void announce(`Promoting ${entry.project} ${release.version} to ${slotLabel(target)}`);
        startRollout(target.slot, (current) => ({ ...current, status: 'Live', serving: undefined }), (done) => `${done.project} ${done.release.version} is live on ${slotLabel(done)}`);
        return;
    }
    if (action === 'rollback') {
        const previous = entry.previous;
        if (!previous)
            return;
        replace(entry.slot, (current) => ({
            ...current,
            status: building,
            serving: current.release,
            logs: [...current.logs, `Rolling back to ${previous.version}`],
        }));
        void announce(`Rolling back ${entry.project} to ${previous.version}`);
        startRollout(entry.slot, (current) => ({
            ...current,
            status: 'Rolled back',
            serving: previous,
            previous: undefined,
        }), (done) => `${done.project} rolled back. ${previous.version} is serving ${slotLabel(done)}`);
        return;
    }
    replace(entry.slot, (current) => ({
        ...current,
        id: nextDeploymentId(deployments.value),
        status: building,
        author: 'You',
        started: 'Just now',
        logs: [`Redeploying ${current.release.version}`],
    }));
    void announce(`Redeploying ${entry.project} ${entry.channel}`);
    startRollout(entry.slot, (current) => ({ ...current, status: 'Live' }), (done) => `${done.project} ${done.release.version} is live on ${slotLabel(done)}`);
}
function runOnSelected(action) {
    if (selected.value)
        run(selected.value, action);
}
onBeforeUnmount(() => {
    for (const timer of timers.values())
        clearInterval(timer);
    timers.clear();
});
async function copyId(entry) {
    if (!entry)
        return;
    try {
        await navigator.clipboard.writeText(entry.id);
        toast({ title: 'Deployment ID copied', description: entry.id });
    }
    catch {
        toast({
            title: 'Could not copy',
            description: `The browser blocked the clipboard. The ID is ${entry.id}.`,
        });
    }
}
// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------
/**
 * Only deployment rows hold a selection; a project row just groups them.
 * The tree is controlled, so ignoring a project value keeps the current
 * deployment selected.
 */
function selectSlot(value) {
    if (typeof value !== 'string')
        return;
    if (deployments.value.some((entry) => entry.slot === value))
        selectedSlot.value = value;
}
function treeItemFor(slot) {
    return (frame.value?.querySelector(`[role="treeitem"][data-ghost-tree-value="${CSS.escape(slot)}"]`) ?? null);
}
/** Opens the tree (when narrow) with the slot's project expanded and in view. */
function revealSlot(slot) {
    const entry = deployments.value.find((item) => item.slot === slot);
    if (!entry)
        return;
    selectedSlot.value = slot;
    treeOpen.value = true;
    if (!expanded.value.includes(entry.project))
        expanded.value = [...expanded.value, entry.project];
}
async function focusServices() {
    revealSlot(selectedSlot.value);
    await nextTick();
    treeItemFor(selectedSlot.value)?.focus();
}
function setAllExpanded(open) {
    expanded.value = open ? [...projects] : [];
}
/** Slot to focus once the palette closes after a Go to command. */
let jumpTarget;
/**
 * Set when Go > Command palette opens the palette. The menu item that
 * opened it is gone by then, so the palette would otherwise have nowhere to
 * return focus; the Go button is where the reader came from.
 */
let openedFromMenu = false;
async function openPaletteFromMenu() {
    // Let the menu close and hand focus back to the Go button first.
    await nextTick();
    openedFromMenu = true;
    paletteOpen.value = true;
}
const commandGroups = computed(() => {
    const goTo = deployments.value.map((entry) => ({
        id: `go:${entry.slot}`,
        label: `${entry.project} ${slotLabel(entry)}`,
        hint: entry.status,
        run: () => {
            revealSlot(entry.slot);
            jumpTarget = entry.slot;
        },
    }));
    const actions = deployments.value.flatMap((entry) => actionsFor(entry).map((action) => ({
        id: `${action}:${entry.slot}`,
        label: paletteLabel(entry, action),
        run: () => {
            run(entry, action);
        },
    })));
    const view = [
        ['overview', 'Show overview'],
        ['logs', 'Show logs'],
        ['settings', 'Show settings'],
    ].map(([value, label]) => ({
        id: `tab:${value}`,
        label,
        run: () => {
            tab.value = value;
        },
    }));
    return [
        { id: 'actions', label: 'Actions', commands: actions },
        { id: 'go', label: 'Go to service', commands: goTo },
        { id: 'view', label: 'View', commands: view },
    ];
});
/** Every word of the query must appear in the label, in any order. */
const visibleGroups = computed(() => {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return commandGroups.value
        .map((group) => ({
        ...group,
        commands: group.commands.filter((command) => {
            const label = command.label.toLowerCase();
            return words.every((word) => label.includes(word));
        }),
    }))
        .filter((group) => group.commands.length > 0);
});
function onCommand({ id }) {
    jumpTarget = undefined;
    commandGroups.value
        .flatMap((group) => group.commands)
        .find((command) => command.id === id)
        ?.run();
}
/**
 * After a Go to command, focus lands on that service's tree row instead of
 * where the palette was opened, so Shift+F10 or the arrow keys act on it
 * next. Other commands fall back to the opener.
 */
function paletteReturnFocus() {
    const slot = jumpTarget;
    const fromMenu = openedFromMenu;
    jumpTarget = undefined;
    openedFromMenu = false;
    if (slot)
        return treeItemFor(slot);
    return fromMenu ? document.getElementById(`${prefix}-go`) : null;
}
/*
 * Ctrl/⌘+K opens the palette, but only while focus is inside this console.
 * The docs site binds the same keys to its search on `window` and does not
 * check `defaultPrevented`, so the console claims the press in the capture
 * phase, before any bubbling listener runs, and stops it there. Presses
 * outside the console reach the docs search unchanged.
 *
 * The palette and menus render in a layer on `<body>`, outside the console
 * element, and carry `deploy-console-layer`. A press inside them is also
 * the console's: it is swallowed so docs search never opens over the
 * console's own overlay.
 */
function onShortcut(event) {
    if (event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.ctrlKey || event.metaKey) ||
        event.key.toLowerCase() !== 'k')
        return;
    const target = event.target;
    const root = frame.value;
    if (!root || !(target instanceof Element))
        return;
    const inConsole = root.contains(target);
    if (!inConsole && !target.closest('.deploy-console-layer'))
        return;
    event.preventDefault();
    event.stopPropagation();
    if (inConsole)
        paletteOpen.value = true;
}
onMounted(() => {
    window.addEventListener('keydown', onShortcut, { capture: true });
});
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onShortcut, { capture: true });
});
function tone(status) {
    return deploymentStatusTones[status];
}
function setTab(value) {
    if (value === 'overview' || value === 'logs' || value === 'settings')
        tab.value = value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selectedActions, {});
    __VLS_withDotValue(treeOpen, {});
    __VLS_withDotValue(menuLabels, {});
    __VLS_withDotValue(selectedSlot, {});
    __VLS_withDotValue(tab, {});
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(rollouts, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ref: "frame",
        ...{ class: "deploy-console" },
        'aria-labelledby': "deploy-console-title",
    });
    /** @type {__VLS_StyleScopedClasses['deploy-console']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "deploy-console__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-console__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "deploy-console-title",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(workspaceName, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommand': {} }, open: (__VLS_unwrap(paletteOpen, {})), search: (__VLS_unwrap(search, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommand': {} },
        open: (__VLS_unwrap(paletteOpen, {})),
        search: (__VLS_unwrap(search, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.command} */
        onCommand: (onCommand),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
    GhostCommandPaletteTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", size: "sm", 'aria-keyshortcuts': "Control+K Meta+K",
    }));
    const __VLS_10 = __VLS_9({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        size: "sm",
        'aria-keyshortcuts': "Control+K Meta+K",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        size: "sm", keys: (['mod', 'k']),
    }));
    const __VLS_16 = __VLS_15({
        size: "sm",
        keys: (['mod', 'k']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    // @ts-ignore
    [workspaceName, paletteOpen, search, GhostButton,];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        ...{ class: "deploy-console-layer deploy-palette" }, returnFocus: (paletteReturnFocus),
    }));
    const __VLS_26 = __VLS_25({
        ...{ class: "deploy-console-layer deploy-palette" },
        returnFocus: (paletteReturnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    /** @type {__VLS_StyleScopedClasses['deploy-console-layer']} */ ;
    /** @type {__VLS_StyleScopedClasses['deploy-palette']} */ ;
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
    GhostCommandPaletteTitle;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
    GhostCommandPaletteInput;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        placeholder: "Search services and actions",
    }));
    const __VLS_38 = __VLS_37({
        placeholder: "Search services and actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
    GhostCommandPaletteList;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        ...{ class: "deploy-palette__list" },
    }));
    const __VLS_43 = __VLS_42({
        ...{ class: "deploy-palette__list" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    /** @type {__VLS_StyleScopedClasses['deploy-palette__list']} */ ;
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    const __VLS_47 = __VLS_tryAsConstant((__VLS_unwrap(visibleGroups, {})));
    for (const [group, index] of __VLS_vFor(__VLS_nonNull(__VLS_47))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (group.id),
        });
        if (index > 0) {
            let __VLS_48;
            /** @ts-ignore @type { | typeof GhostCommandPaletteSeparator} */
            GhostCommandPaletteSeparator;
            // @ts-ignore
            const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            }));
            const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        }
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        }));
        const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        }));
        const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        (group.label);
        // @ts-ignore
        [visibleGroups,];
        const __VLS_65 = __VLS_tryAsConstant((group.commands));
        for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_65))) {
            let __VLS_66;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
                // @ts-ignore
                id: (command.id), key: (command.id), textValue: (command.label),
            }));
            const __VLS_68 = __VLS_67({
                id: (command.id),
                key: (command.id),
                textValue: (command.label),
            }, ...__VLS_functionalComponentArgsRest(__VLS_67));
            var __VLS_69;
            const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "deploy-palette__label" },
            });
            /** @type {__VLS_StyleScopedClasses['deploy-palette__label']} */ ;
            (command.label);
            if (command.hint) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "deploy-palette__hint" },
                });
                /** @type {__VLS_StyleScopedClasses['deploy-palette__hint']} */ ;
                (command.hint);
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_72;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
    // @ts-ignore
    const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
    // @ts-ignore
    }));
    const __VLS_74 = __VLS_73({}, ...__VLS_functionalComponentArgsRest(__VLS_73));
    var __VLS_75;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-palette__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-palette__footer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_78;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        keys: "up",
    }));
    const __VLS_80 = __VLS_79({
        keys: "up",
    }, ...__VLS_functionalComponentArgsRest(__VLS_79));
    let __VLS_83;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
        // @ts-ignore
        keys: "down",
    }));
    const __VLS_85 = __VLS_84({
        keys: "down",
    }, ...__VLS_functionalComponentArgsRest(__VLS_84));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_88;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
        // @ts-ignore
        keys: "enter",
    }));
    const __VLS_90 = __VLS_89({
        keys: "enter",
    }, ...__VLS_functionalComponentArgsRest(__VLS_89));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_93;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
        // @ts-ignore
        keys: "esc",
    }));
    const __VLS_95 = __VLS_94({
        keys: "esc",
    }, ...__VLS_functionalComponentArgsRest(__VLS_94));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-console__bar" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-console__bar']} */ ;
    let __VLS_98;
    /** @ts-ignore @type { | typeof GhostMenubar | typeof GhostMenubar} */
    GhostMenubar;
    // @ts-ignore
    const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
        // @ts-ignore
        ...{ class: "deploy-menubar" }, 'aria-label': "Console",
    }));
    const __VLS_100 = __VLS_99({
        ...{ class: "deploy-menubar" },
        'aria-label': "Console",
    }, ...__VLS_functionalComponentArgsRest(__VLS_99));
    /** @type {__VLS_StyleScopedClasses['deploy-menubar']} */ ;
    var __VLS_101;
    const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
    let __VLS_104;
    /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
    GhostMenubarMenu;
    // @ts-ignore
    const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
    // @ts-ignore
    }));
    const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
    var __VLS_107;
    const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
    let __VLS_110;
    /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
    GhostMenubarTrigger;
    // @ts-ignore
    const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
    }));
    const __VLS_112 = __VLS_111({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_111));
    var __VLS_113;
    const { default: __VLS_115 } = __VLS_nonNull(__VLS_113.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_116;
    /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
    GhostMenubarContent;
    // @ts-ignore
    const __VLS_117 = __VLS_asFunctionalComponent1(__VLS_116, new __VLS_116({
        // @ts-ignore
        ...{ class: "deploy-console-layer" }, 'aria-label': "Deployment", offset: (6),
    }));
    const __VLS_118 = __VLS_117({
        ...{ class: "deploy-console-layer" },
        'aria-label': "Deployment",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_117));
    /** @type {__VLS_StyleScopedClasses['deploy-console-layer']} */ ;
    var __VLS_119;
    const { default: __VLS_121 } = __VLS_nonNull(__VLS_119.slots);
    let __VLS_122;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
        // @ts-ignore
        ...{ 'onSelect': {} }, disabled: (!selectedActions.value.includes('promote')),
    }));
    const __VLS_124 = __VLS_123({
        ...{ 'onSelect': {} },
        disabled: (!selectedActions.value.includes('promote')),
    }, ...__VLS_functionalComponentArgsRest(__VLS_123));
    let __VLS_127;
    const __VLS_128 = {
        /** @type {typeof __VLS_127.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (runOnSelected('promote'));
            // @ts-ignore
            [selectedActions,];
        },
    };
    void __VLS_128;
    var __VLS_125;
    var __VLS_126;
    const { default: __VLS_129 } = __VLS_nonNull(__VLS_125.slots);
    // @ts-ignore
    [];
    let __VLS_130;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
        // @ts-ignore
        ...{ 'onSelect': {} }, disabled: (!selectedActions.value.includes('rollback')),
    }));
    const __VLS_132 = __VLS_131({
        ...{ 'onSelect': {} },
        disabled: (!selectedActions.value.includes('rollback')),
    }, ...__VLS_functionalComponentArgsRest(__VLS_131));
    let __VLS_135;
    const __VLS_136 = {
        /** @type {typeof __VLS_135.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (runOnSelected('rollback'));
            // @ts-ignore
            [selectedActions,];
        },
    };
    void __VLS_136;
    var __VLS_133;
    var __VLS_134;
    const { default: __VLS_137 } = __VLS_nonNull(__VLS_133.slots);
    // @ts-ignore
    [];
    let __VLS_138;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
        // @ts-ignore
        ...{ 'onSelect': {} }, disabled: (!selectedActions.value.includes('redeploy')),
    }));
    const __VLS_140 = __VLS_139({
        ...{ 'onSelect': {} },
        disabled: (!selectedActions.value.includes('redeploy')),
    }, ...__VLS_functionalComponentArgsRest(__VLS_139));
    let __VLS_143;
    const __VLS_144 = {
        /** @type {typeof __VLS_143.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (runOnSelected('redeploy'));
            // @ts-ignore
            [selectedActions,];
        },
    };
    void __VLS_144;
    var __VLS_141;
    var __VLS_142;
    const { default: __VLS_145 } = __VLS_nonNull(__VLS_141.slots);
    // @ts-ignore
    [];
    let __VLS_146;
    /** @ts-ignore @type { | typeof GhostMenubarSeparator} */
    GhostMenubarSeparator;
    // @ts-ignore
    const __VLS_147 = __VLS_asFunctionalComponent1(__VLS_146, new __VLS_146({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_148 = __VLS_147({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_147));
    let __VLS_151;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_152 = __VLS_asFunctionalComponent1(__VLS_151, new __VLS_151({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_153 = __VLS_152({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_152));
    let __VLS_156;
    const __VLS_157 = {
        /** @type {typeof __VLS_156.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (copyId(selected.value));
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_157;
    var __VLS_154;
    var __VLS_155;
    const { default: __VLS_158 } = __VLS_nonNull(__VLS_154.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_159;
    /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
    GhostMenubarMenu;
    // @ts-ignore
    const __VLS_160 = __VLS_asFunctionalComponent1(__VLS_159, new __VLS_159({
    // @ts-ignore
    }));
    const __VLS_161 = __VLS_160({}, ...__VLS_functionalComponentArgsRest(__VLS_160));
    var __VLS_162;
    const { default: __VLS_164 } = __VLS_nonNull(__VLS_162.slots);
    let __VLS_165;
    /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
    GhostMenubarTrigger;
    // @ts-ignore
    const __VLS_166 = __VLS_asFunctionalComponent1(__VLS_165, new __VLS_165({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
    }));
    const __VLS_167 = __VLS_166({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_166));
    var __VLS_168;
    const { default: __VLS_170 } = __VLS_nonNull(__VLS_168.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_171;
    /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
    GhostMenubarContent;
    // @ts-ignore
    const __VLS_172 = __VLS_asFunctionalComponent1(__VLS_171, new __VLS_171({
        // @ts-ignore
        ...{ class: "deploy-console-layer" }, 'aria-label': "View", offset: (6),
    }));
    const __VLS_173 = __VLS_172({
        ...{ class: "deploy-console-layer" },
        'aria-label': "View",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_172));
    /** @type {__VLS_StyleScopedClasses['deploy-console-layer']} */ ;
    var __VLS_174;
    const { default: __VLS_176 } = __VLS_nonNull(__VLS_174.slots);
    let __VLS_177;
    /** @ts-ignore @type { | typeof GhostMenubarRadioGroup | typeof GhostMenubarRadioGroup} */
    GhostMenubarRadioGroup;
    // @ts-ignore
    const __VLS_178 = __VLS_asFunctionalComponent1(__VLS_177, new __VLS_177({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (tab.value),
    }));
    const __VLS_179 = __VLS_178({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (tab.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_178));
    let __VLS_182;
    const __VLS_183 = {
        /** @type {typeof __VLS_182.'update:modelValue'} */
        'onUpdate:modelValue': (setTab),
    };
    void __VLS_183;
    var __VLS_180;
    var __VLS_181;
    const { default: __VLS_184 } = __VLS_nonNull(__VLS_180.slots);
    let __VLS_185;
    /** @ts-ignore @type { | typeof GhostMenubarRadioItem | typeof GhostMenubarRadioItem} */
    GhostMenubarRadioItem;
    // @ts-ignore
    const __VLS_186 = __VLS_asFunctionalComponent1(__VLS_185, new __VLS_185({
        // @ts-ignore
        value: "overview",
    }));
    const __VLS_187 = __VLS_186({
        value: "overview",
    }, ...__VLS_functionalComponentArgsRest(__VLS_186));
    var __VLS_188;
    const { default: __VLS_190 } = __VLS_nonNull(__VLS_188.slots);
    // @ts-ignore
    [tab,];
    let __VLS_191;
    /** @ts-ignore @type { | typeof GhostMenubarRadioItem | typeof GhostMenubarRadioItem} */
    GhostMenubarRadioItem;
    // @ts-ignore
    const __VLS_192 = __VLS_asFunctionalComponent1(__VLS_191, new __VLS_191({
        // @ts-ignore
        value: "logs",
    }));
    const __VLS_193 = __VLS_192({
        value: "logs",
    }, ...__VLS_functionalComponentArgsRest(__VLS_192));
    var __VLS_194;
    const { default: __VLS_196 } = __VLS_nonNull(__VLS_194.slots);
    // @ts-ignore
    [];
    let __VLS_197;
    /** @ts-ignore @type { | typeof GhostMenubarRadioItem | typeof GhostMenubarRadioItem} */
    GhostMenubarRadioItem;
    // @ts-ignore
    const __VLS_198 = __VLS_asFunctionalComponent1(__VLS_197, new __VLS_197({
        // @ts-ignore
        value: "settings",
    }));
    const __VLS_199 = __VLS_198({
        value: "settings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_198));
    var __VLS_200;
    const { default: __VLS_202 } = __VLS_nonNull(__VLS_200.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_203;
    /** @ts-ignore @type { | typeof GhostMenubarSeparator} */
    GhostMenubarSeparator;
    // @ts-ignore
    const __VLS_204 = __VLS_asFunctionalComponent1(__VLS_203, new __VLS_203({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_205 = __VLS_204({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_204));
    let __VLS_208;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_209 = __VLS_asFunctionalComponent1(__VLS_208, new __VLS_208({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_210 = __VLS_209({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_209));
    let __VLS_213;
    const __VLS_214 = {
        /** @type {typeof __VLS_213.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (setAllExpanded(true));
            // @ts-ignore
            [];
        },
    };
    void __VLS_214;
    var __VLS_211;
    var __VLS_212;
    const { default: __VLS_215 } = __VLS_nonNull(__VLS_211.slots);
    // @ts-ignore
    [];
    let __VLS_216;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_217 = __VLS_asFunctionalComponent1(__VLS_216, new __VLS_216({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_218 = __VLS_217({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_217));
    let __VLS_221;
    const __VLS_222 = {
        /** @type {typeof __VLS_221.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (setAllExpanded(false));
            // @ts-ignore
            [];
        },
    };
    void __VLS_222;
    var __VLS_219;
    var __VLS_220;
    const { default: __VLS_223 } = __VLS_nonNull(__VLS_219.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_224;
    /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
    GhostMenubarMenu;
    // @ts-ignore
    const __VLS_225 = __VLS_asFunctionalComponent1(__VLS_224, new __VLS_224({
    // @ts-ignore
    }));
    const __VLS_226 = __VLS_225({}, ...__VLS_functionalComponentArgsRest(__VLS_225));
    var __VLS_227;
    const { default: __VLS_229 } = __VLS_nonNull(__VLS_227.slots);
    let __VLS_230;
    /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
    GhostMenubarTrigger;
    // @ts-ignore
    const __VLS_231 = __VLS_asFunctionalComponent1(__VLS_230, new __VLS_230({
        // @ts-ignore
        id: (`${__VLS_unwrap(prefix, {})}-go`), as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
    }));
    const __VLS_232 = __VLS_231({
        id: (`${__VLS_unwrap(prefix, {})}-go`),
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_231));
    var __VLS_233;
    const { default: __VLS_235 } = __VLS_nonNull(__VLS_233.slots);
    // @ts-ignore
    [GhostButton, prefix,];
    let __VLS_236;
    /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
    GhostMenubarContent;
    // @ts-ignore
    const __VLS_237 = __VLS_asFunctionalComponent1(__VLS_236, new __VLS_236({
        // @ts-ignore
        ...{ class: "deploy-console-layer" }, 'aria-label': "Go", offset: (6),
    }));
    const __VLS_238 = __VLS_237({
        ...{ class: "deploy-console-layer" },
        'aria-label': "Go",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_237));
    /** @type {__VLS_StyleScopedClasses['deploy-console-layer']} */ ;
    var __VLS_239;
    const { default: __VLS_241 } = __VLS_nonNull(__VLS_239.slots);
    let __VLS_242;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_243 = __VLS_asFunctionalComponent1(__VLS_242, new __VLS_242({
        // @ts-ignore
        ...{ 'onSelect': {} }, 'aria-haspopup': "dialog",
    }));
    const __VLS_244 = __VLS_243({
        ...{ 'onSelect': {} },
        'aria-haspopup': "dialog",
    }, ...__VLS_functionalComponentArgsRest(__VLS_243));
    let __VLS_247;
    const __VLS_248 = {
        /** @type {typeof __VLS_247.select} */
        onSelect: (openPaletteFromMenu),
    };
    void __VLS_248;
    var __VLS_245;
    var __VLS_246;
    const { default: __VLS_249 } = __VLS_nonNull(__VLS_245.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "deploy-menu__label" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-menu__label']} */ ;
    let __VLS_250;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_251 = __VLS_asFunctionalComponent1(__VLS_250, new __VLS_250({
        // @ts-ignore
        size: "sm", keys: (['mod', 'k']),
    }));
    const __VLS_252 = __VLS_251({
        size: "sm",
        keys: (['mod', 'k']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_251));
    // @ts-ignore
    [];
    let __VLS_255;
    /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
    GhostMenubarItem;
    // @ts-ignore
    const __VLS_256 = __VLS_asFunctionalComponent1(__VLS_255, new __VLS_255({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_257 = __VLS_256({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_256));
    let __VLS_260;
    const __VLS_261 = {
        /** @type {typeof __VLS_260.select} */
        onSelect: (focusServices),
    };
    void __VLS_261;
    var __VLS_258;
    var __VLS_259;
    const { default: __VLS_262 } = __VLS_nonNull(__VLS_258.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_263;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_264 = __VLS_asFunctionalComponent1(__VLS_263, new __VLS_263({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "deploy-console__services-toggle" }, variant: "outline", tone: "neutral", size: "sm", 'aria-expanded': (treeOpen.value), 'aria-controls': (`${__VLS_unwrap(prefix, {})}-services`),
    }));
    const __VLS_265 = __VLS_264({
        ...{ 'onClick': {} },
        ...{ class: "deploy-console__services-toggle" },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-expanded': (treeOpen.value),
        'aria-controls': (`${__VLS_unwrap(prefix, {})}-services`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_264));
    let __VLS_268;
    const __VLS_269 = {
        /** @type {typeof __VLS_268.click} */
        onClick: (...[$event]) => {
            void $event;
            return (treeOpen.value = !treeOpen.value);
            // @ts-ignore
            [prefix, treeOpen, treeOpen, treeOpen,];
        },
    };
    void __VLS_269;
    /** @type {__VLS_StyleScopedClasses['deploy-console__services-toggle']} */ ;
    var __VLS_266;
    var __VLS_267;
    const { default: __VLS_270 } = __VLS_nonNull(__VLS_266.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-console__body" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-console__body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        id: (`${__VLS_unwrap(prefix, {})}-services`),
        ...{ class: "deploy-console__services" },
        'data-open': (treeOpen.value),
    });
    /** @type {__VLS_StyleScopedClasses['deploy-console__services']} */ ;
    let __VLS_271;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_272 = __VLS_asFunctionalComponent1(__VLS_271, new __VLS_271({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, expanded: (__VLS_unwrap(expanded, {})), ...{ class: "deploy-tree" }, 'aria-label': "Services", modelValue: (selectedSlot.value), expandOnClick: (true),
    }));
    const __VLS_273 = __VLS_272({
        ...{ 'onUpdate:modelValue': {} },
        expanded: (__VLS_unwrap(expanded, {})),
        ...{ class: "deploy-tree" },
        'aria-label': "Services",
        modelValue: (selectedSlot.value),
        expandOnClick: (true),
    }, ...__VLS_functionalComponentArgsRest(__VLS_272));
    let __VLS_276;
    const __VLS_277 = {
        /** @type {typeof __VLS_276.'update:modelValue'} */
        'onUpdate:modelValue': (selectSlot),
    };
    void __VLS_277;
    /** @type {__VLS_StyleScopedClasses['deploy-tree']} */ ;
    var __VLS_274;
    var __VLS_275;
    const { default: __VLS_278 } = __VLS_nonNull(__VLS_274.slots);
    const __VLS_279 = __VLS_tryAsConstant((__VLS_unwrap(projects, {})));
    for (const [project] of __VLS_vFor(__VLS_nonNull(__VLS_279))) {
        let __VLS_280;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_281 = __VLS_asFunctionalComponent1(__VLS_280, new __VLS_280({
            // @ts-ignore
            key: (project), value: (project),
        }));
        const __VLS_282 = __VLS_281({
            key: (project),
            value: (project),
        }, ...__VLS_functionalComponentArgsRest(__VLS_281));
        var __VLS_283;
        const { default: __VLS_285 } = __VLS_nonNull(__VLS_283.slots);
        {
            const { default: __VLS_286 } = __VLS_nonNull(__VLS_283.slots);
            const [{ expanded: open }] = __VLS_vSlot(__VLS_nonNull(__VLS_286));
            let __VLS_287;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_288 = __VLS_asFunctionalComponent1(__VLS_287, new __VLS_287({
            // @ts-ignore
            }));
            const __VLS_289 = __VLS_288({}, ...__VLS_functionalComponentArgsRest(__VLS_288));
            var __VLS_290;
            const { default: __VLS_292 } = __VLS_nonNull(__VLS_290.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "deploy-tree__chevron" },
                'data-open': (open),
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['deploy-tree__chevron']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "deploy-tree__project" },
            });
            /** @type {__VLS_StyleScopedClasses['deploy-tree__project']} */ ;
            (project);
            // @ts-ignore
            [prefix, treeOpen, expanded, selectedSlot, projects,];
            let __VLS_293;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_294 = __VLS_asFunctionalComponent1(__VLS_293, new __VLS_293({
            // @ts-ignore
            }));
            const __VLS_295 = __VLS_294({}, ...__VLS_functionalComponentArgsRest(__VLS_294));
            var __VLS_296;
            const { default: __VLS_298 } = __VLS_nonNull(__VLS_296.slots);
            const __VLS_299 = __VLS_tryAsConstant((deploymentsOf(project)));
            for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_299))) {
                let __VLS_300;
                /** @ts-ignore @type { | typeof GhostContextMenu | typeof GhostContextMenu} */
                GhostContextMenu;
                // @ts-ignore
                const __VLS_301 = __VLS_asFunctionalComponent1(__VLS_300, new __VLS_300({
                    // @ts-ignore
                    key: (entry.slot),
                }));
                const __VLS_302 = __VLS_301({
                    key: (entry.slot),
                }, ...__VLS_functionalComponentArgsRest(__VLS_301));
                var __VLS_303;
                const { default: __VLS_305 } = __VLS_nonNull(__VLS_303.slots);
                let __VLS_306;
                /** @ts-ignore @type { | typeof GhostContextMenuTrigger | typeof GhostContextMenuTrigger} */
                GhostContextMenuTrigger;
                // @ts-ignore
                const __VLS_307 = __VLS_asFunctionalComponent1(__VLS_306, new __VLS_306({
                    // @ts-ignore
                    as: (__VLS_unwrap(GhostTreeItem, {})), value: (entry.slot), ...{ class: "deploy-tree__deployment" },
                }));
                const __VLS_308 = __VLS_307({
                    as: (__VLS_unwrap(GhostTreeItem, {})),
                    value: (entry.slot),
                    ...{ class: "deploy-tree__deployment" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_307));
                /** @type {__VLS_StyleScopedClasses['deploy-tree__deployment']} */ ;
                var __VLS_309;
                const { default: __VLS_311 } = __VLS_nonNull(__VLS_309.slots);
                let __VLS_312;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_313 = __VLS_asFunctionalComponent1(__VLS_312, new __VLS_312({
                // @ts-ignore
                }));
                const __VLS_314 = __VLS_313({}, ...__VLS_functionalComponentArgsRest(__VLS_313));
                var __VLS_315;
                const { default: __VLS_317 } = __VLS_nonNull(__VLS_315.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "deploy-tree__slot" },
                });
                /** @type {__VLS_StyleScopedClasses['deploy-tree__slot']} */ ;
                (__VLS_unwrap(slotLabel, {})(entry));
                let __VLS_318;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_319 = __VLS_asFunctionalComponent1(__VLS_318, new __VLS_318({
                    // @ts-ignore
                    tone: (tone(entry.status)), variant: "soft", size: "sm",
                }));
                const __VLS_320 = __VLS_319({
                    tone: (tone(entry.status)),
                    variant: "soft",
                    size: "sm",
                }, ...__VLS_functionalComponentArgsRest(__VLS_319));
                var __VLS_321;
                const { default: __VLS_323 } = __VLS_nonNull(__VLS_321.slots);
                (entry.status);
                // @ts-ignore
                [GhostTreeItem, slotLabel,];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                let __VLS_324;
                /** @ts-ignore @type { | typeof GhostContextMenuContent | typeof GhostContextMenuContent} */
                GhostContextMenuContent;
                // @ts-ignore
                const __VLS_325 = __VLS_asFunctionalComponent1(__VLS_324, new __VLS_324({
                    // @ts-ignore
                    ...{ class: "deploy-console-layer" }, 'aria-label': (`Actions for ${entry.project} ${__VLS_unwrap(slotLabel, {})(entry)}`),
                }));
                const __VLS_326 = __VLS_325({
                    ...{ class: "deploy-console-layer" },
                    'aria-label': (`Actions for ${entry.project} ${__VLS_unwrap(slotLabel, {})(entry)}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_325));
                /** @type {__VLS_StyleScopedClasses['deploy-console-layer']} */ ;
                var __VLS_327;
                const { default: __VLS_329 } = __VLS_nonNull(__VLS_327.slots);
                let __VLS_330;
                /** @ts-ignore @type { | typeof GhostContextMenuLabel | typeof GhostContextMenuLabel} */
                GhostContextMenuLabel;
                // @ts-ignore
                const __VLS_331 = __VLS_asFunctionalComponent1(__VLS_330, new __VLS_330({
                // @ts-ignore
                }));
                const __VLS_332 = __VLS_331({}, ...__VLS_functionalComponentArgsRest(__VLS_331));
                var __VLS_333;
                const { default: __VLS_335 } = __VLS_nonNull(__VLS_333.slots);
                (entry.project);
                (__VLS_unwrap(slotLabel, {})(entry));
                // @ts-ignore
                [slotLabel, slotLabel,];
                let __VLS_336;
                /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
                GhostContextMenuSeparator;
                // @ts-ignore
                const __VLS_337 = __VLS_asFunctionalComponent1(__VLS_336, new __VLS_336({
                    // @ts-ignore
                    decorative: true,
                }));
                const __VLS_338 = __VLS_337({
                    decorative: true,
                }, ...__VLS_functionalComponentArgsRest(__VLS_337));
                const __VLS_341 = __VLS_tryAsConstant((actionsFor(entry)));
                for (const [action] of __VLS_vFor(__VLS_nonNull(__VLS_341))) {
                    let __VLS_342;
                    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
                    GhostContextMenuItem;
                    // @ts-ignore
                    const __VLS_343 = __VLS_asFunctionalComponent1(__VLS_342, new __VLS_342({
                        // @ts-ignore
                        ...{ 'onSelect': {} }, key: (action),
                    }));
                    const __VLS_344 = __VLS_343({
                        ...{ 'onSelect': {} },
                        key: (action),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_343));
                    let __VLS_347;
                    const __VLS_348 = {
                        /** @type {typeof __VLS_347.select} */
                        onSelect: (...[$event]) => {
                            void $event;
                            return (run(entry, action));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_348;
                    var __VLS_345;
                    var __VLS_346;
                    const { default: __VLS_349 } = __VLS_nonNull(__VLS_345.slots);
                    (menuLabels.value[action]);
                    // @ts-ignore
                    [menuLabels,];
                    // @ts-ignore
                    [];
                }
                let __VLS_350;
                /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
                GhostContextMenuItem;
                // @ts-ignore
                const __VLS_351 = __VLS_asFunctionalComponent1(__VLS_350, new __VLS_350({
                    // @ts-ignore
                    ...{ 'onSelect': {} },
                }));
                const __VLS_352 = __VLS_351({
                    ...{ 'onSelect': {} },
                }, ...__VLS_functionalComponentArgsRest(__VLS_351));
                let __VLS_355;
                const __VLS_356 = {
                    /** @type {typeof __VLS_355.select} */
                    onSelect: (() => {
                        selectedSlot.value = entry.slot;
                        tab.value = 'logs';
                    }),
                };
                void __VLS_356;
                var __VLS_353;
                var __VLS_354;
                const { default: __VLS_357 } = __VLS_nonNull(__VLS_353.slots);
                // @ts-ignore
                [tab, selectedSlot,];
                let __VLS_358;
                /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
                GhostContextMenuItem;
                // @ts-ignore
                const __VLS_359 = __VLS_asFunctionalComponent1(__VLS_358, new __VLS_358({
                    // @ts-ignore
                    ...{ 'onSelect': {} },
                }));
                const __VLS_360 = __VLS_359({
                    ...{ 'onSelect': {} },
                }, ...__VLS_functionalComponentArgsRest(__VLS_359));
                let __VLS_363;
                const __VLS_364 = {
                    /** @type {typeof __VLS_363.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        return (copyId(entry));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_364;
                var __VLS_361;
                var __VLS_362;
                const { default: __VLS_365 } = __VLS_nonNull(__VLS_361.slots);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    if (selected.value) {
        const __VLS_366 = DeploymentDetail;
        // @ts-ignore
        const __VLS_367 = __VLS_asFunctionalComponent1(__VLS_366, new __VLS_366({
            // @ts-ignore
            ...{ 'onRun': {} }, ...{ 'onCopyId': {} }, tab: (tab.value), ...{ class: "deploy-console__detail" }, deployment: (selected.value), progress: (rollouts.value[selected.value.slot]), actions: (selectedActions.value),
        }));
        const __VLS_368 = __VLS_367({
            ...{ 'onRun': {} },
            ...{ 'onCopyId': {} },
            tab: (tab.value),
            ...{ class: "deploy-console__detail" },
            deployment: (selected.value),
            progress: (rollouts.value[selected.value.slot]),
            actions: (selectedActions.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_367));
        let __VLS_371;
        const __VLS_372 = {
            /** @type {typeof __VLS_371.run} */
            onRun: (runOnSelected),
        };
        void __VLS_372;
        const __VLS_373 = {
            /** @type {typeof __VLS_371.copyId} */
            onCopyId: (...[$event]) => {
                void $event;
                if (!(selected.value))
                    throw 0;
                return (copyId(selected.value));
                // @ts-ignore
                [selectedActions, selected, selected, selected, selected, tab, rollouts,];
            },
        };
        void __VLS_373;
        /** @type {__VLS_StyleScopedClasses['deploy-console__detail']} */ ;
        var __VLS_369;
        var __VLS_370;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "deploy-visually-hidden" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['deploy-visually-hidden']} */ ;
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [announcement,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
