import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostButton from './GhostButton.vue';
import GhostDialog from './GhostDialog.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import GhostDialogDescription from './GhostDialogDescription.vue';
import GhostDialogOverlay from './GhostDialogOverlay.vue';
import GhostDialogTitle from './GhostDialogTitle.vue';
import { useControllableState } from './use-controllable-state';
import { canTakeFocus } from './use-focus-scope';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
import { useTourTarget } from './use-tour-target';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    // Attributes go to the dialog, not to the root, which has no element.
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        open: undefined,
        defaultOpen: false,
        modelValue: undefined,
        defaultValue: undefined,
        returnFocus: undefined,
        portalTo: undefined,
        messages: () => ({}),
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    // The dialog is rendered inside a portal, so Vue cannot give it the consumer's
    // `<style scoped>` id.
    const scopeAttrs = useConsumerScopeAttrs();
    const content = useTemplateRef('content');
    const backButton = useTemplateRef('backButton');
    const nextButton = useTemplateRef('nextButton');
    const dialog = () => content.value?.element ?? null;
    const configMessages = useConfigMessages('tour', () => props.messages);
    const texts = computed(() => ({
        next: 'Next',
        back: 'Back',
        finish: 'Done',
        skip: 'Skip tour',
        position: (index, count) => `Step ${String(index)} of ${String(count)}`,
        ...configMessages.value,
    }));
    const isOpen = useControllableState({
        prop: () => props.open,
        defaultValue: () => props.defaultOpen,
        onChange: (open) => {
            emit('update:open', open);
        },
    });
    const model = useControllableState({
        prop: () => props.modelValue,
        onChange: (value) => {
            if (value !== undefined)
                emit('update:modelValue', value);
        },
    });
    /** The first step wins when two have the same value. */
    const steps = computed(() => {
        const seen = new Set();
        return props.steps.filter(({ value }) => seen.size !== seen.add(value).size);
    });
    const count = computed(() => steps.value.length);
    /**
     * Without a step to ask for, the first one. When the list changes, the step
     * that is shown stays, and one that was removed is replaced by the one that
     * took its place. A tour that opens again does not continue there.
     */
    const current = computed((previous) => {
        const asked = model.value ?? props.defaultValue;
        const find = (step) => steps.value.findIndex(({ value }) => value === step);
        let index = find(asked);
        if (index < 0 && previous?.isOpen && previous.asked === asked) {
            index = find(previous.shown);
            if (index < 0)
                index = previous.index;
        }
        index = Math.max(0, Math.min(index, count.value - 1));
        const shown = steps.value[index]?.value;
        return { asked, isOpen: isOpen.value, index, shown };
    });
    const index = computed(() => current.value.index);
    const step = computed(() => steps.value[index.value]);
    const isLast = computed(() => index.value >= count.value - 1);
    // The server renders nothing, so the tour opens after mount.
    const mounted = shallowRef(false);
    const shown = computed(() => mounted.value && isOpen.value && count.value > 0);
    /** What had focus before the tour. */
    let opener = null;
    // Synchronous, so the step is right in the first render, and the page is not
    // inert yet, which would take focus from the opener.
    watch(isOpen, (open) => {
        if (open && props.modelValue === undefined)
            model.value = undefined;
    }, { flush: 'sync' });
    watch(shown, (open) => {
        if (open)
            opener = document.activeElement;
    }, { flush: 'sync' });
    const { place, target } = useTourTarget({
        open: () => shown.value,
        step: () => step.value,
        dialog,
    });
    const dialogStyle = computed(() => {
        const at = place.value;
        if (!at) {
            // Before the first measurement there is no place to animate from.
            const middle = at === null ? '50%' : 'auto';
            return {
                position: 'fixed',
                left: middle,
                top: middle,
                transform: at === null ? 'translate(-50%, -50%)' : 'none',
            };
        }
        return {
            position: 'fixed',
            left: `${String(at.x)}px`,
            top: `${String(at.y)}px`,
            transform: 'none',
        };
    });
    const highlightStyle = computed(() => {
        const { x, y, width, height } = place.value?.target ?? {};
        return {
            position: 'fixed',
            left: `${String(x)}px`,
            top: `${String(y)}px`,
            width: `${String(width)}px`,
            height: `${String(height)}px`,
        };
    });
    const announcement = shallowRef('');
    watch([shown, () => step.value?.value], ([open, value], [wasOpen, was]) => {
        if (!open || !step.value)
            return;
        // The dialog itself is announced when it opens.
        if (!wasOpen)
            announcement.value = '';
        else if (value !== was) {
            const { title, description } = step.value;
            announcement.value = [
                texts.value.position(index.value + 1, count.value),
                title,
                description,
            ]
                .map((text) => (/\p{P}$/u.test(text) ? text : `${text}.`))
                .join(' ');
        }
    });
    function end(finished) {
        if (!step.value)
            return;
        if (finished)
            emit('finish');
        else
            emit('dismiss', { value: step.value.value });
        isOpen.value = false;
    }
    // WebKit does not focus a button on click, so Back and Next do.
    function back() {
        backButton.value?.focus({ preventScroll: true });
        model.value = steps.value[index.value - 1]?.value;
    }
    function next() {
        focusNext();
        if (isLast.value)
            end(true);
        else
            model.value = steps.value[index.value + 1]?.value;
    }
    function focusNext() {
        nextButton.value?.focus({ preventScroll: true });
    }
    /** Makes `element` able to take focus once, if it is not and can be. */
    function acceptsFocus(element) {
        if (canTakeFocus(element))
            return true;
        if (!(element instanceof HTMLElement))
            return false;
        const release = () => {
            element.removeAttribute('tabindex');
        };
        element.setAttribute('tabindex', '-1');
        if (canTakeFocus(element)) {
            element.addEventListener('blur', release, { once: true });
            return true;
        }
        release();
        return false;
    }
    /**
     * The target keeps the user where the tour ended when nothing had focus before,
     * as on page load.
     */
    function resolveReturnFocus() {
        const preferred = props.returnFocus?.();
        if (canTakeFocus(preferred))
            return preferred;
        if (canTakeFocus(opener) && opener !== document.body)
            return opener;
        // A disabled button or a part of a drawing takes no focus. What it is in does.
        let element = target.value;
        while (element && element !== document.body && !acceptsFocus(element)) {
            element = element.parentElement;
        }
        return element instanceof HTMLElement && element !== document.body
            ? element
            : null;
    }
    // Back goes away on the first step, and the slot's content with its step. The
    // browser then drops focus without an event.
    let removals;
    watch(() => (shown.value ? dialog() : null), (element) => {
        removals?.disconnect();
        if (!element)
            return;
        removals = new MutationObserver(() => {
            const { activeElement, body } = document;
            if (!activeElement || activeElement === body)
                focusNext();
        });
        removals.observe(element, { childList: true, subtree: true });
    }, { flush: 'post' });
    onBeforeUnmount(() => {
        removals?.disconnect();
    });
    onMounted(() => {
        mounted.value = true;
        if (process.env.NODE_ENV === 'production')
            return;
        watch(() => isOpen.value && count.value === 0, (empty) => {
            if (empty)
                logGhostCode('GHOST225');
        }, { immediate: true });
        watch(() => props.steps.find(({ value }, i) => props.steps.findIndex((other) => other.value === value) < i)?.value, (value) => {
            if (value !== undefined)
                logGhostCode('GHOST226', { value });
        }, { immediate: true });
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return dialog();
        },
    });
    const __VLS_defaults = {
        open: undefined,
        defaultOpen: false,
        modelValue: undefined,
        defaultValue: undefined,
        returnFocus: undefined,
        portalTo: undefined,
        messages: () => ({}),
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
        __VLS_withDotValue(place, {});
        __VLS_withDotValue(nextButton, {});
        __VLS_withDotValue(step, {});
        __VLS_withDotValue(texts, {});
        __VLS_withDotValue(isLast, {});
        const __VLS_0 = GhostDialog || GhostDialog;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(shown, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:open': {} },
            open: (__VLS_unwrap(shown, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:open'} */
            'onUpdate:open': (...[$event]) => {
                void $event;
                return (end(false));
                // @ts-ignore
                [shown,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_8 = GhostDialogOverlay || GhostDialogOverlay;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onMousedown': {} }, ...{ class: "ghost-tour-overlay" }, portalTo: (__VLS_ctx.portalTo), dataThemed: (__VLS_ctx.$attrs['data-themed']), dataAnchored: (place.value ? '' : undefined),
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onMousedown': {} },
            ...{ class: "ghost-tour-overlay" },
            portalTo: (__VLS_ctx.portalTo),
            dataThemed: (__VLS_ctx.$attrs['data-themed']),
            dataAnchored: (place.value ? '' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.mousedown} */
            onMousedown: () => { },
        };
        void __VLS_14;
        /** @type {__VLS_StyleScopedClasses['ghost-tour-overlay']} */ ;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        if (place.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                'data-part': "highlight",
                ...{ style: (__VLS_unwrap(highlightStyle, {})) },
            });
        }
        // @ts-ignore
        [portalTo, $attrs, place, place, highlightStyle,];
        const __VLS_16 = GhostDialogContent || GhostDialogContent;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }), ref: "content", ...{ class: "ghost-tour-content" }, ...{ style: (__VLS_unwrap(dialogStyle, {})) }, portalTo: (__VLS_ctx.portalTo), closeOnOutsideClick: (false), initialFocus: (() => nextButton.value?.element ?? null), returnFocus: (resolveReturnFocus), dataAnchored: (place.value ? '' : undefined),
        }));
        const __VLS_18 = __VLS_17({
            ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }),
            ref: "content",
            ...{ class: "ghost-tour-content" },
            ...{ style: (__VLS_unwrap(dialogStyle, {})) },
            portalTo: (__VLS_ctx.portalTo),
            closeOnOutsideClick: (false),
            initialFocus: (() => nextButton.value?.element ?? null),
            returnFocus: (resolveReturnFocus),
            dataAnchored: (place.value ? '' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        /** @type {__VLS_StyleScopedClasses['ghost-tour-content']} */ ;
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        if (step.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                'data-part': "position",
            });
            (texts.value.position(__VLS_unwrap(index, {}) + 1, __VLS_unwrap(count, {})));
            const __VLS_22 = GhostDialogTitle || GhostDialogTitle;
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
            // @ts-ignore
            }));
            const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
            var __VLS_25;
            const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
            (step.value.title);
            // @ts-ignore
            [portalTo, $attrs, place, scopeAttrs, dialogStyle, nextButton, step, step, texts, index, count,];
            const __VLS_28 = GhostDialogDescription || GhostDialogDescription;
            // @ts-ignore
            const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            }));
            const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
            var __VLS_31;
            const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
            (step.value.description);
            // @ts-ignore
            [step,];
            if (__VLS_ctx.$slots['default']) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "body",
                });
                const __VLS_35 = __VLS_asFunctionalSlot(__VLS_slots['default']);
                __VLS_35({
                    step: (step.value),
                    index: (__VLS_unwrap(index, {})),
                });
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "actions",
        });
        const __VLS_36 = GhostButton || GhostButton;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            ...{ 'onClick': {} }, dataPart: "skip",
        }));
        const __VLS_38 = __VLS_37({
            ...{ 'onClick': {} },
            dataPart: "skip",
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        let __VLS_41;
        const __VLS_42 = {
            /** @type {typeof __VLS_41.click} */
            onClick: (...[$event]) => {
                void $event;
                return (end(false));
                // @ts-ignore
                [step, index, $slots,];
            },
        };
        void __VLS_42;
        var __VLS_39;
        var __VLS_40;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_39.slots);
        (texts.value.skip);
        // @ts-ignore
        [texts,];
        if (__VLS_unwrap(index, {}) > 0) {
            const __VLS_44 = GhostButton || GhostButton;
            // @ts-ignore
            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                // @ts-ignore
                ...{ 'onClick': {} }, ref: "backButton", dataPart: "back",
            }));
            const __VLS_46 = __VLS_45({
                ...{ 'onClick': {} },
                ref: "backButton",
                dataPart: "back",
            }, ...__VLS_functionalComponentArgsRest(__VLS_45));
            let __VLS_49;
            const __VLS_50 = {
                /** @type {typeof __VLS_49.click} */
                onClick: (back),
            };
            void __VLS_50;
            var __VLS_47;
            var __VLS_48;
            const { default: __VLS_51 } = __VLS_nonNull(__VLS_47.slots);
            (texts.value.back);
            // @ts-ignore
            [texts, index,];
        }
        const __VLS_52 = GhostButton || GhostButton;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
            // @ts-ignore
            ...{ 'onClick': {} }, ref: "nextButton", dataPart: "next",
        }));
        const __VLS_54 = __VLS_53({
            ...{ 'onClick': {} },
            ref: "nextButton",
            dataPart: "next",
        }, ...__VLS_functionalComponentArgsRest(__VLS_53));
        let __VLS_57;
        const __VLS_58 = {
            /** @type {typeof __VLS_57.click} */
            onClick: (next),
        };
        void __VLS_58;
        var __VLS_55;
        var __VLS_56;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_55.slots);
        (isLast.value ? texts.value.finish : texts.value.next);
        // @ts-ignore
        [texts, texts, isLast,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        });
        (__VLS_unwrap(announcement, {}));
        // @ts-ignore
        [visuallyHiddenStyle, announcement,];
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
