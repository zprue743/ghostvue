import { computed, getCurrentInstance, inject, onBeforeMount, onBeforeUnmount, onMounted, provide, queuePostFlushCb, shallowRef, watch, watchPostEffect, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useConfigField } from './ghost-config-provider';
import { ghostPortalRaiseKey, ghostPortalSettledKey, } from './ghost-portal';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    to: undefined,
    disabled: false,
    defer: false,
});
const configured = useConfigField('portalTo', () => props.to);
const target = computed(() => configured.value === undefined ? 'body' : configured.value);
// Keep SSR and initial hydration inline until mount so Teleport never touches
// document during SSR setup or depends on ssrContext.teleports.
const mounted = shallowRef(false);
// The element the content moves into once mounted, or null to stay inline.
//
// Vue's Teleport resolves a selector once, when it mounts. It stays disabled
// until our own mount, so a selector that matched nothing then left it with a
// null target, and enabling it afterwards threw from `insertBefore` instead of
// warning. GhostPortal resolves the target itself at the same moment and keeps
// the content inline, with a development warning, while nothing matches.
const resolvedTarget = shallowRef(null);
let warnedSelector;
function resolveTarget(to) {
    if (typeof to !== 'string') {
        resolvedTarget.value = to;
        return;
    }
    const element = document.querySelector(to);
    resolvedTarget.value = element;
    if (process.env.NODE_ENV !== 'production' &&
        !element &&
        warnedSelector !== to) {
        warnedSelector = to;
        logGhostCode('GHOST123', { target: to });
    }
}
// Without `defer`, Teleport looks the selector up while this component's
// render is inserted, which onBeforeMount immediately precedes: an element
// rendered later in the same tree is not in the document yet, so it does not
// count, exactly as for Teleport. With `defer`, the lookup waits for the
// mounted tree, which onMounted sees.
onBeforeMount(() => {
    if (!props.defer)
        resolveTarget(target.value);
});
onMounted(() => {
    if (props.defer)
        resolveTarget(target.value);
    mounted.value = true;
});
watch(target, (to) => {
    if (mounted.value)
        resolveTarget(to);
});
// Portals with one target stack in body order, so a portal must land after
// the one that contains it: a list opened from a dialog has the dialog's
// z-index and would otherwise render behind it. When both move in one update
// Vue moves the inner one first, because Teleport patches its children before
// it moves them. A nested portal therefore stays inline, inside the content
// that is moving, until the portal around it has settled: every pending move
// is in the DOM, or it is known to stay inline.
const containerSettled = inject(ghostPortalSettledKey, { value: true });
const allowed = computed(() => mounted.value && containerSettled.value);
const released = shallowRef(false);
const canMove = computed(() => allowed.value && released.value);
const destination = computed(() => props.disabled || !canMove.value ? null : resolvedTarget.value);
// The first move, and each move after the portal around this one, renders here
// and not with the next flush, in setup order (the `id`), so a backdrop lands
// before its dialog. A flush gives no such order: when the app changes state in
// its own mounted hook, Vue updates some portals early, from their parent, and
// the rest later.
let instance = getCurrentInstance();
// A release can still be queued, and would render the slot into the target.
onBeforeUnmount(() => {
    instance = null;
});
const release = Object.assign(() => {
    released.value = allowed.value;
    if (destination.value)
        instance?.update();
}, { id: instance?.uid ?? 0 });
watch(allowed, () => {
    queuePostFlushCb(release);
}, { flush: 'sync' });
const placedIn = shallowRef(null);
// Post flush, so the move is in the DOM. The nested portals it releases still
// update in the same tick.
watchPostEffect(() => {
    placedIn.value = destination.value;
});
provide(ghostPortalSettledKey, computed(() => canMove.value && placedIn.value === destination.value));
// A new key makes a new Teleport, which reserves its place at the end of the
// target. Only called while the slot is empty, so nothing is remounted.
const place = shallowRef(0);
const raiser = inject(ghostPortalRaiseKey, undefined);
if (raiser) {
    raiser.raise = () => {
        if (destination.value) {
            place.value += 1;
            instance?.update();
        }
    };
}
// The portals in the slot are not the caller's to raise.
provide(ghostPortalRaiseKey, undefined);
// A selector while disabled, the resolved element while enabled: never the
// same value for both, so Teleport sees a target change on every enable and
// appends to the end of the target. With an unchanged target it would reuse
// the slot it reserved at mount, which a nested portal reserves before the
// portal around it, and which does not exist when the selector matched nothing.
const teleportTarget = computed(() => destination.value ??
    (typeof target.value === 'string' ? target.value : 'body'));
const __VLS_defaults = {
    to: undefined,
    disabled: false,
    defer: false,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(destination, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof __VLS_components.Teleport | typeof __VLS_components.Teleport} */
    Teleport;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        key: (__VLS_unwrap(place, {})), to: (__VLS_unwrap(teleportTarget, {})), disabled: (!destination.value), defer: (__VLS_ctx.defer),
    }));
    const __VLS_2 = __VLS_1({
        key: (__VLS_unwrap(place, {})),
        to: (__VLS_unwrap(teleportTarget, {})),
        disabled: (!destination.value),
        defer: (__VLS_ctx.defer),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [place, teleportTarget, destination, defer,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
