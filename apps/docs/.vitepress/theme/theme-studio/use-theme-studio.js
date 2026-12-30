import { computed, nextTick, ref, shallowRef } from 'vue';
import { findControl, isColorPair, settingIds } from './controls';
import { readTheme } from './files/read-theme';
import { latestOnly } from './latest-only';
import { describeProblems } from './problems';
import { loadWork, saveWork } from './saved-work';
import { changeStart, differingSettings, nearestStart, readSetting, resetSetting, sameValue, startingPoints, writeSetting, } from './settings';
/** Changes of one setting that follow each other this fast are one step. */
const SAME_STEP_MS = 1_000;
const STEP_LIMIT = 200;
/**
 * The preview shares its thread with the page, and a new theme styles all of it
 * again. On a fast computer that is over before anyone notices. Where the page
 * stands still for longer than this, a slider would stick to its place while it
 * is dragged, so the preview waits until the value has rested.
 */
const LONG_DRAWING_MS = 100;
const REST_MS = 300;
/**
 * The state of Theme Studio: the settings, the steps to undo and redo, the last
 * good theme and the problems of a bad one.
 *
 * @param generate - Makes a theme. For the preview, it is never called while it
 * still works on the settings before.
 * @param drawn - Resolves when the page has drawn the theme that has become
 * `shown`, with the milliseconds that it stood still. The next theme is made
 * after that.
 */
export function useThemeStudio(generate, drawn) {
    const state = shallowRef({
        start: 'default',
        settings: startingPoints.default.settings,
    });
    const past = shallowRef([]);
    const future = shallowRef([]);
    const shown = shallowRef();
    const problems = shallowRef([]);
    const problemTitle = computed(() => {
        if (problems.value.length === 0)
            return '';
        return problems.value.some(({ ids }) => ids.length > 0)
            ? 'The preview shows your last working theme'
            : 'The preview cannot show your theme';
    });
    /** What happened without a visible change at the control, for a live region. */
    const message = ref('');
    const changed = computed(() => new Set(differingSettings(settingIds, state.value.settings, startingPoints[state.value.start].settings)));
    let slow = false;
    const request = latestOnly(generate, async (answer, settings) => {
        // The value is moving again, and will rest again.
        if (slow && settings !== state.value.settings)
            return;
        if ('failures' in answer) {
            const before = problemTitle.value;
            problems.value = describeProblems(answer.failures, settings);
            save();
            if (problemTitle.value !== before)
                void say(`${problemTitle.value}.`);
            return;
        }
        problems.value = [];
        shown.value = { settings, ...answer };
        save();
        slow = (await drawn()) > LONG_DRAWING_MS;
    });
    function save() {
        const good = shown.value?.settings;
        saveWork({
            state: state.value,
            ...(good && good !== state.value.settings && { shown: good }),
        });
    }
    let resting;
    function apply(next, rest = 0) {
        state.value = next;
        save();
        clearTimeout(resting);
        if (rest === 0)
            request(next.settings);
        else
            resting = setTimeout(request, rest, next.settings);
    }
    let lastEdit;
    function step(next, edited) {
        const time = Date.now();
        const sameStep = edited !== undefined &&
            edited === lastEdit?.id &&
            time - lastEdit.time < SAME_STEP_MS;
        if (!sameStep)
            past.value = [...past.value, state.value].slice(-STEP_LIMIT);
        lastEdit = edited === undefined ? undefined : { id: edited, time };
        future.value = [];
        const rest = slow && edited !== undefined ? REST_MS : 0;
        const before = past.value.at(-1);
        if (sameStep && before && sameState(before, next)) {
            // A slider that is back where it was. There is nothing left to undo.
            past.value = past.value.slice(0, -1);
            lastEdit = undefined;
            apply(before, rest);
            return;
        }
        apply(next, rest);
    }
    /** Emptied first, so that the same message twice is said twice. */
    async function say(text) {
        message.value = '';
        await nextTick();
        message.value = text;
    }
    function set(id, value) {
        const { settings } = state.value;
        if (sameValue(readSetting(settings, id), value))
            return;
        step({ ...state.value, settings: writeSetting(settings, id, value) }, id);
    }
    /**
     * Sets an exact color for one mode. `defineTheme` takes both, so the other one
     * stays as it is in the theme. While the preview still shows another palette,
     * both get the new color: one from the old palette would go unnoticed.
     */
    function setExactColor(id, mode, color) {
        const control = findControl(id);
        if (control?.kind !== 'exact')
            return;
        const { settings } = state.value;
        const own = readSetting(settings, id);
        const good = shown.value;
        const palette = good &&
            differingSettings(settingIds, good.settings, settings).every((other) => other === 'name' || other.startsWith('overrides.'))
            ? good.colors[control.token]
            : undefined;
        set(id, {
            light: color,
            dark: color,
            ...(isColorPair(own) ? own : palette),
            [mode]: color,
        });
    }
    function reset(id) {
        step(resetSetting(state.value, id));
        void say(`${labelOf(id)} is reset.`);
    }
    function resetAll() {
        if (changed.value.size === 0)
            return;
        const { start } = state.value;
        step({ start, settings: startingPoints[start].settings });
        void say('All settings are reset. You can undo this.');
    }
    function startFrom(start) {
        if (start !== state.value.start) {
            step(changeStart(settingIds, state.value, start));
        }
    }
    function undo() {
        const previous = past.value.at(-1);
        if (!previous)
            return;
        const current = state.value;
        past.value = past.value.slice(0, -1);
        future.value = [current, ...future.value];
        lastEdit = undefined;
        if (current.settings === opened.value?.settings)
            opened.value = undefined;
        apply(previous);
        void say(`Undone: ${describeStep(previous, current)}.`);
    }
    function redo() {
        const [next, ...rest] = future.value;
        if (!next)
            return;
        const current = state.value;
        past.value = [...past.value, current];
        future.value = rest;
        lastEdit = undefined;
        apply(next);
        void say(`Redone: ${describeStep(current, next)}.`);
    }
    /** The theme that was opened last, until that is undone or put away. */
    const opened = shallowRef();
    /** Why the last link did not open. A dialog shows its own problems. */
    const linkProblem = ref('');
    /**
     * Opens an exported stylesheet, settings as JSON or a link in the place of the
     * current settings. Returns what is wrong when there is nothing to open.
     */
    async function openTheme(text, fromLink = false) {
        const theme = await readTheme(text, generate);
        if ('problem' in theme)
            return theme.problem;
        const { settings, leftOut } = theme;
        const next = { start: nearestStart(settingIds, settings), settings };
        if (!sameState(state.value, next))
            step(next);
        linkProblem.value = '';
        opened.value = { ...theme, fromLink };
        const rest = leftOut.length > 0 ? ' Some settings were left out.' : '';
        void say(`${settings.name} is open. You can undo this.${rest}`);
        return undefined;
    }
    async function openLink(link) {
        const problem = await openTheme(link, true);
        if (problem === undefined)
            return;
        opened.value = undefined;
        linkProblem.value = problem;
        void say(`The link did not open. ${problem}`);
    }
    function dismissOpened() {
        opened.value = undefined;
        linkProblem.value = '';
    }
    /** Takes up the saved work and makes the first theme. */
    function open() {
        const work = loadWork();
        if (work) {
            state.value = work.state;
            // The current settings had a problem. The theme from before it is shown
            // first, and stays when the problem is still there.
            if (work.shown)
                request(work.shown);
        }
        request(state.value.settings);
    }
    return {
        state,
        shown,
        problems,
        /** What the problems mean for the preview. Empty when there are none. */
        problemTitle,
        message,
        /** The settings that differ from the starting point. */
        changed,
        canUndo: computed(() => past.value.length > 0),
        canRedo: computed(() => future.value.length > 0),
        opened,
        linkProblem,
        open,
        openTheme,
        openLink,
        dismissOpened,
        set,
        setExactColor,
        reset,
        resetAll,
        startFrom,
        undo,
        redo,
    };
}
function sameState(left, right) {
    return (left.start === right.start &&
        differingSettings(settingIds, left.settings, right.settings).length === 0);
}
function labelOf(id) {
    return findControl(id)?.label ?? id;
}
function describeStep(from, to) {
    if (from.start !== to.start)
        return 'starting point';
    const ids = differingSettings(settingIds, from.settings, to.settings);
    const [first] = ids;
    return ids.length === 1 && first
        ? labelOf(first)
        : `${String(ids.length)} settings`;
}
