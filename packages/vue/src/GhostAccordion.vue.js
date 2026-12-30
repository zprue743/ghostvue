import { computed, onMounted, onUnmounted, provide, useTemplateRef, watch, } from 'vue';
import { focusFirstEnabledAccordionTrigger, handleAccordionHeaderKeydown, } from './accordion-header-keyboard';
import { ghostAccordionContextKey, resolveAccordionHtmlElement, } from './ghost-accordion';
import { useGhostAccordion } from './use-ghost-accordion';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        // The generic default is `'single'` too; only the type needs help.
        type: 'single',
        collapsible: false,
        modelValue: undefined,
        defaultValue: undefined,
        headingLevel: 3,
        disabled: false,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const accordion = useGhostAccordion({
        type: () => props.type ?? 'single',
        collapsible: () => props.collapsible,
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        onValueChange: (next) => {
            // Sound for the mode: `setItemOpen` builds an array in multiple mode and one
            // string or `undefined` otherwise.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
            emit('update:modelValue', next);
        },
    });
    provide(ghostAccordionContextKey, {
        type: accordion.type,
        collapsible: accordion.collapsible,
        headingLevel: computed(() => props.headingLevel),
        disabled: computed(() => props.disabled),
        isItemOpen: accordion.isItemOpen,
        setItemOpen: accordion.setItemOpen,
        isItemDisabled: () => props.disabled,
    });
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveAccordionHtmlElement(hostRef.value));
    let stopKeydownWatch;
    onMounted(() => {
        stopKeydownWatch = watch(element, (host, _prev, onCleanup) => {
            if (!host) {
                return;
            }
            const onKeyDown = (event) => {
                handleAccordionHeaderKeydown(event, host);
            };
            host.addEventListener('keydown', onKeyDown);
            onCleanup(() => {
                host.removeEventListener('keydown', onKeyDown);
            });
        }, { immediate: true });
    });
    onUnmounted(() => {
        stopKeydownWatch?.();
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            const host = element.value;
            if (!host) {
                return;
            }
            focusFirstEnabledAccordionTrigger(host, options);
        },
        blur() {
            const host = element.value;
            if (!host) {
                return;
            }
            // The root `div` is not focusable, so focus usually sits on a trigger or
            // inside a panel. Blurring only the root would leave that focus in place;
            // remove focus from whatever descendant holds it, as pagination does.
            const active = host.ownerDocument.activeElement;
            if (active instanceof HTMLElement && host.contains(active)) {
                active.blur();
            }
        },
    });
    const __VLS_defaults = {
        // The generic default is `'single'` too; only the type needs help.
        type: 'single',
        collapsible: false,
        modelValue: undefined,
        defaultValue: undefined,
        headingLevel: 3,
        disabled: false,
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "host",
            ...{ class: "ghost-accordion" },
            'data-part': "root",
            'data-ghost-accordion': true,
        });
        /** @type {__VLS_StyleScopedClasses['ghost-accordion']} */ ;
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({});
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
