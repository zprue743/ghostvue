import { computed, onUnmounted, provide, shallowRef, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { createDialogPartExposed, createDialogPartsContext, } from './dialog-shared';
import { useConfigMessages } from './ghost-config-provider';
import { ghostNavigationShellBreakpoints, navigationShellContextKey, resolveNavigationShellBreakpoint, } from './ghost-navigation-shell';
import { resolveTextDirection } from './text-direction';
import { useGhostDrawer } from './use-ghost-drawer';
import { useNavigationShellLayout } from './use-navigation-shell-layout';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    breakpoint: 'md',
    closeOnNavigate: true,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const element = useTemplateRef('element');
const panelElement = shallowRef(null);
const resolvedBreakpoint = computed(() => {
    const resolved = resolveNavigationShellBreakpoint(props.breakpoint);
    if (resolved) {
        return resolved;
    }
    if (process.env.NODE_ENV !== 'production') {
        logGhostCode('GHOST140', { breakpoint: props.breakpoint });
    }
    return { name: 'md', length: ghostNavigationShellBreakpoints.md };
});
// The drawer is portaled, so it cannot inherit the shell's direction. Read when
// it opens rather than from the trigger's subtree: a shell driven only by
// `v-model:open` has no trigger.
const drawerDir = shallowRef();
const state = useGhostDrawer({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    side: 'start',
    dir: drawerDir,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
const layout = useNavigationShellLayout({
    minWidth: () => resolvedBreakpoint.value.length,
    focusTarget: (next) => next === 'wide' ? panelElement.value : drawer.triggerElement.value,
});
// `open` means nothing in the wide layout, and nothing yet before mount. Every
// drawer part reads this value, so none of them can act on a drawer that the
// layout does not show.
const isShown = computed({
    get: () => layout.value === 'narrow' && state.isOpen.value,
    set: (next) => {
        state.isOpen.value = next;
    },
});
const drawer = {
    ...createDialogPartsContext({ ...state, isOpen: isShown }),
    side: state.side,
    dir: state.dir,
    // The panel never overrides the side.
    setContentSide: () => undefined,
};
// Reset an `open` the wide layout cannot show, so that a later switch to the
// narrow one does not open a drawer nobody asked for.
watch([layout, state.isOpen], () => {
    if (layout.value === 'wide') {
        state.close();
    }
});
function onPopState() {
    if (props.closeOnNavigate) {
        state.close();
    }
}
// `sync` so this runs before the drawer renders for the first time: it needs the
// direction, and its focus scope returns focus to whatever had it at that point.
// That must be the trigger, also when the app opened the drawer itself.
watch(isShown, (shown) => {
    if (shown) {
        drawer.triggerElement.value?.focus({ preventScroll: true });
        drawerDir.value = resolveTextDirection(element.value);
        window.addEventListener('popstate', onPopState);
    }
    else {
        window.removeEventListener('popstate', onPopState);
    }
}, { flush: 'sync' });
onUnmounted(() => {
    window.removeEventListener('popstate', onPopState);
});
provide(navigationShellContextKey, {
    layout,
    closeOnNavigate: computed(() => props.closeOnNavigate),
    drawer,
    panelElement,
    messages: useConfigMessages('navigationShell', () => props.messages),
});
let __VLS_exposed;
defineExpose(createDialogPartExposed(() => element.value));
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    breakpoint: 'md',
    closeOnNavigate: true,
    messages: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(resolvedBreakpoint, {});
    __VLS_withDotValue(layout, {});
    __VLS_withDotValue(state, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "element",
        ...{ class: "ghost-navigation-shell" },
        'data-part': "root",
        'data-breakpoint': (resolvedBreakpoint.value.name),
        'data-shell-layout': (layout.value ?? undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        layout: (layout.value),
        open: (__VLS_unwrap(isShown, {})),
        close: (state.value.close),
    });
    // @ts-ignore
    [resolvedBreakpoint, layout, layout, isShown, state,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
