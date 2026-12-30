import { computed, onBeforeUpdate, onUpdated, useAttrs, useTemplateRef, } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
import { useGhostId } from './use-ghost-id';
import { useGhostStepper } from './use-ghost-stepper';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Data-driven step indicator (docs/components/stepper-spec.md). The whole
     * ordered `steps` array is known during render, so "Step 3 of 5", the
     * reachability rule and `disabled` / `aria-current` come out identical on the
     * server and the client.
     *
     * Interactive modes render `nav > ol > li > button`. Unreachable steps use
     * native `disabled`: they leave the Tab order but stay in the accessibility
     * tree. `navigation="none"` renders a status display, `div > ol[aria-label] >
     * li > span`, with nothing focusable.
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        navigation: 'linear',
        orientation: 'horizontal',
        disabled: false,
        messages: undefined,
        ariaLabel: undefined,
        getPositionLabel: undefined,
        completeLabel: undefined,
        invalidLabel: undefined,
    });
    const emit = defineEmits();
    const slots = defineSlots();
    const attrs = useAttrs();
    const root = useTemplateRef('root');
    const list = useTemplateRef('list');
    const stepper = useGhostStepper({
        steps: () => props.steps,
        modelValue: () => props.modelValue,
        defaultValue: props.defaultValue,
        navigation: () => props.navigation,
        disabled: () => props.disabled,
        onUpdateModelValue: (value) => {
            emit('update:modelValue', value);
        },
    });
    const { items } = stepper;
    const messages = useConfigMessages('stepper', () => props.messages);
    const label = computed(() => props.ariaLabel ?? messages.value?.label ?? 'Steps');
    const baseId = useGhostId('ghost-stepper');
    const interactive = computed(() => props.navigation !== 'none');
    const rootBindings = computed(() => {
        const extraClass = attrs.class;
        const bindings = {
            ...attrs,
            class: extraClass ? ['ghost-stepper', extraClass] : 'ghost-stepper',
            'data-ghost-stepper': '',
            'data-part': 'root',
            'data-orientation': props.orientation,
            'data-navigation': props.navigation,
            'data-disabled': props.disabled ? '' : undefined,
        };
        // The landmark carries the name; a status display names its list instead.
        if (interactive.value)
            bindings['aria-label'] = label.value;
        return bindings;
    });
    function positionText(item) {
        const { position, count } = item;
        const getText = props.getPositionLabel ?? messages.value?.position;
        const text = getText?.(position, count) ?? `Step ${String(position)} of ${String(count)}`;
        return `${text}, `;
    }
    function statusText(item) {
        if (item.invalid) {
            return `, ${props.invalidLabel ?? messages.value?.invalid ?? 'Has errors'}`;
        }
        // A current, valid step has no status text: `aria-current` announces it.
        if (item.state === 'complete') {
            return `, ${props.completeLabel ?? messages.value?.complete ?? 'Completed'}`;
        }
        return undefined;
    }
    function indicatorText(item) {
        if (item.invalid)
            return '!';
        if (item.state === 'complete')
            return '✓';
        return String(item.position);
    }
    function hasDescription(item) {
        return Boolean(slots.description) || Boolean(item.step.description);
    }
    function descriptionId(index) {
        return `${baseId.value}-description-${String(index)}`;
    }
    /** `value` keys keep identity across reorder; later duplicates get a suffix. */
    const keys = computed(() => {
        const seen = new Set();
        return items.value.map((item) => {
            const value = item.step.value;
            if (!seen.has(value)) {
                seen.add(value);
                return value;
            }
            return `${value}\u0000${String(item.index)}`;
        });
    });
    function stateAttributes(item) {
        return {
            'data-state': item.state,
            'data-completed': item.completed ? '' : undefined,
            'data-invalid': item.invalid ? '' : undefined,
            'data-disabled': item.disabled ? '' : undefined,
            'data-navigable': item.navigable ? '' : undefined,
        };
    }
    function triggerBindings(item) {
        const common = {
            ...stateAttributes(item),
            class: 'ghost-stepper-trigger',
            'data-part': 'trigger',
            'aria-current': item.current ? 'step' : undefined,
        };
        if (!interactive.value)
            return common;
        return {
            ...common,
            type: 'button',
            disabled: !item.navigable || undefined,
            'aria-describedby': hasDescription(item)
                ? descriptionId(item.index)
                : undefined,
            onClick: () => {
                stepper.select(item.step.value);
            },
        };
    }
    /** Direct trigger children of each item, in order. */
    function triggers() {
        const listElement = list.value;
        if (!listElement)
            return [];
        const found = [];
        for (const item of Array.from(listElement.children)) {
            const trigger = item.querySelector(':scope > button[data-part="trigger"]');
            if (trigger)
                found.push(trigger);
        }
        return found;
    }
    function focusTarget() {
        const enabled = triggers().filter((trigger) => !trigger.disabled);
        return (enabled.find((trigger) => trigger.getAttribute('aria-current') === 'step') ?? enabled[0]);
    }
    function focusedTrigger() {
        if (typeof document === 'undefined')
            return undefined;
        const active = document.activeElement;
        return triggers().find((trigger) => trigger === active);
    }
    /*
     * Focus repair (spec, "Focus behavior"). If the trigger that had focus is
     * disabled or removed by an update, focus moves to the current step's trigger,
     * or the first enabled trigger. Focus outside the stepper is never moved, and
     * with no enabled trigger focus is left to the browser.
     */
    let hadTriggerFocus = false;
    onBeforeUpdate(() => {
        hadTriggerFocus = focusedTrigger() !== undefined;
    });
    onUpdated(() => {
        if (!hadTriggerFocus)
            return;
        hadTriggerFocus = false;
        const focused = focusedTrigger();
        if (focused && !focused.disabled)
            return;
        const active = document.activeElement;
        // Something outside the stepper took focus during the update; leave it.
        if (active &&
            active !== document.body &&
            !root.value?.contains(active) &&
            active.isConnected) {
            return;
        }
        focusTarget()?.focus();
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return root.value;
        },
        focus(options) {
            focusTarget()?.focus(options);
        },
        blur() {
            focusedTrigger()?.blur();
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        navigation: 'linear',
        orientation: 'horizontal',
        disabled: false,
        messages: undefined,
        ariaLabel: undefined,
        getPositionLabel: undefined,
        completeLabel: undefined,
        invalidLabel: undefined,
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
        __VLS_withDotValue(interactive, {});
        __VLS_withDotValue(keys, {});
        __VLS_withDotValue(items, {});
        const __VLS_0 = (interactive.value ? 'nav' : 'div');
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "root", ...(__VLS_unwrap(rootBindings, {})),
        }));
        const __VLS_2 = __VLS_1({
            ref: "root",
            ...(__VLS_unwrap(rootBindings, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ref: "list",
            ...{ class: "ghost-stepper-list" },
            'data-part': "list",
            'aria-label': (interactive.value ? undefined : __VLS_unwrap(label, {})),
            ...{ style: ({
                    display: 'flex',
                    flexDirection: props.orientation === 'vertical' ? 'column' : 'row',
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                }) },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-stepper-list']} */ ;
        const __VLS_6 = __VLS_tryAsConstant((items.value));
        for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (keys.value[index]),
                ...{ class: "ghost-stepper-item" },
                'data-part': "item",
                ...(stateAttributes(item)),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-stepper-item']} */ ;
            const __VLS_7 = (interactive.value ? 'button' : 'span');
            // @ts-ignore
            const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                // @ts-ignore
                ...(triggerBindings(item)),
            }));
            const __VLS_9 = __VLS_8({
                ...(triggerBindings(item)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_8));
            var __VLS_10;
            const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "ghost-stepper-indicator" },
                'data-part': "indicator",
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-stepper-indicator']} */ ;
            const __VLS_14 = __VLS_asFunctionalSlot(slots.indicator);
            __VLS_14({
                ...(item),
            });
            (indicatorText(item));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "position",
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            (positionText(item));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "ghost-stepper-label" },
                'data-part': "label",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-stepper-label']} */ ;
            const __VLS_16 = __VLS_asFunctionalSlot(slots.label);
            __VLS_16({
                ...(item),
            });
            (item.step.label);
            if (statusText(item)) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "status",
                    ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
                });
                (statusText(item));
            }
            // @ts-ignore
            [interactive, interactive, interactive, rootBindings, label, items, keys, visuallyHiddenStyle, visuallyHiddenStyle,];
            if (hasDescription(item)) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (interactive.value ? descriptionId(item.index) : undefined),
                    ...{ class: "ghost-stepper-description" },
                    'data-part': "description",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-stepper-description']} */ ;
                const __VLS_18 = __VLS_asFunctionalSlot(slots.description);
                __VLS_18({
                    ...(item),
                });
                (item.step.description);
            }
            if (index < items.value.length - 1) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "ghost-stepper-separator" },
                    'data-part': "separator",
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-stepper-separator']} */ ;
                const __VLS_20 = __VLS_asFunctionalSlot(slots.separator);
                __VLS_20({
                    ...(item),
                });
            }
            // @ts-ignore
            [interactive, items,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
