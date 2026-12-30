import { computed, inject, mergeProps, onMounted, provide, shallowRef, useAttrs, useSlots, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { findListboxLabelInSlot, ghostListboxContextKey, ghostListboxGroupContextKey, resolveListboxHtmlElement, } from './ghost-listbox';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
// Fallthrough attributes are merged in `groupAttrs` so a consumer `role` or
// `data-part` cannot replace the group semantics and styling hook.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'div',
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const listbox = inject(ghostListboxContextKey, null);
if (!listbox) {
    throw new Error('GhostListboxGroup must be used inside GhostListbox');
}
const hostTag = listbox.hostTag;
const attrs = useAttrs();
// Untyped view of the same slots, read for the label scan below.
const slots = useSlots();
const hostRef = useTemplateRef('host');
const element = computed(() => resolveListboxHtmlElement(hostRef.value));
// The label id is generated here, not in the label, so the group can name
// itself in server HTML before the label runs setup.
const defaultLabelId = useGhostId('ghost-listbox-label');
const labels = shallowRef([]);
provide(ghostListboxGroupContextKey, {
    defaultLabelId,
    registerLabel(id) {
        labels.value = [...labels.value, id];
        return () => {
            labels.value = labels.value.filter((entry) => entry !== id);
        };
    },
});
/**
 * Called from the template. The group's own attributes are serialized before
 * its label runs setup, so the server render and the hydration render read
 * the label from the slot's vnodes; runtime registration stays the client
 * source of truth (it also sees labels inside wrapper components).
 */
function resolveLabelledBy() {
    if (attrs['aria-labelledby'] !== undefined ||
        attrs['aria-label'] !== undefined) {
        return undefined;
    }
    const registered = labels.value[0];
    if (registered) {
        return registered();
    }
    const scanned = findListboxLabelInSlot(slots['default']?.());
    if (!scanned.found) {
        return undefined;
    }
    return scanned.id ?? defaultLabelId.value;
}
/**
 * Called from the template for the same reason as `resolveLabelledBy`.
 * Consumer attributes come first so the owned `role` and `data-part` win;
 * `class` and `style` merge. A consumer `aria-label` / `aria-labelledby`
 * still names the group, so the generated reference is only added when
 * `resolveLabelledBy` returns one.
 */
function groupAttrs() {
    const own = {
        class: 'ghost-listbox-group',
        role: 'group',
        'data-part': 'group',
    };
    const labelledBy = resolveLabelledBy();
    if (labelledBy !== undefined) {
        own['aria-labelledby'] = labelledBy;
    }
    return mergeProps(attrs, own);
}
onMounted(() => {
    if (process.env.NODE_ENV === 'production') {
        return;
    }
    if (hostTag.value === 'ul' || hostTag.value === 'ol') {
        logGhostCode('GHOST033', { tag: hostTag.value });
    }
    if (labels.value.length === 0 &&
        attrs['aria-label'] === undefined &&
        attrs['aria-labelledby'] === undefined) {
        logGhostCode('GHOST032');
    }
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    as: 'div',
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
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(groupAttrs()),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(groupAttrs()),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
