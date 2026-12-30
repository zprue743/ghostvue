import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { writeClipboardText } from '@ghostvue/vue';
import { DEMO_COPY_STATUS_MS } from './demo-preview-controls';
import { demoPlaygroundValue, formatDemoPlaygroundBinding, summarizeDemoPlayground, withDemoPlaygroundValue, } from './demo-playgrounds';
const { defineProps, defineModel, } = {};
const props = defineProps();
const overrides = defineModel({ required: true });
const uid = useId();
const fieldId = (prop) => `ghost-playground-${uid}-${prop}`;
const summaryId = `ghost-playground-summary-${uid}`;
const failedBindingId = `ghost-playground-binding-${uid}`;
const summary = computed(() => summarizeDemoPlayground(props.playground, overrides.value));
const binding = computed(() => formatDemoPlaygroundBinding(props.playground, overrides.value));
function valueOf(control) {
    return demoPlaygroundValue(control, overrides.value);
}
function update(control, value) {
    overrides.value = withDemoPlaygroundValue(overrides.value, control, value);
}
/*
 * Values are read back from the native control rather than trusted from the
 * event: a choice must be one of the adapter's declared options, so anything
 * else (a stale option after hot reload) is ignored instead of reaching the
 * demo as an unsupported prop value.
 */
function onChoice(control, event) {
    if (control.kind !== 'choice')
        return;
    if (!(event.target instanceof HTMLSelectElement))
        return;
    const value = event.target.value;
    if (control.options.includes(value))
        update(control, value);
}
function onSwitch(control, event) {
    if (control.kind !== 'switch')
        return;
    if (event.target instanceof HTMLInputElement) {
        update(control, event.target.checked);
    }
}
const copyState = ref('idle');
let copyTimer;
function clearCopyTimer() {
    if (copyTimer !== undefined) {
        clearTimeout(copyTimer);
        copyTimer = undefined;
    }
}
function selectFailedBinding() {
    const target = document.getElementById(failedBindingId);
    const selection = window.getSelection();
    if (!target || !selection)
        return;
    const range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
}
/*
 * Clipboard writes settle in any order (a permission prompt can hold one
 * back), so only the latest request may set the status; an older write that
 * settles late must not replace a newer "copied" with "failed".
 */
let copyRequest = 0;
async function copyBinding() {
    const request = ++copyRequest;
    clearCopyTimer();
    // Reset first so a repeated identical message is announced again.
    copyState.value = 'idle';
    await nextTick();
    const copied = await writeClipboardText(`${binding.value}\n`);
    if (request !== copyRequest)
        return;
    if (copied) {
        copyState.value = 'copied';
        copyTimer = setTimeout(() => {
            copyState.value = 'idle';
            copyTimer = undefined;
        }, DEMO_COPY_STATUS_MS);
    }
    else {
        copyState.value = 'failed';
        await nextTick();
        selectFailedBinding();
    }
}
function reset() {
    clearCopyTimer();
    copyState.value = 'idle';
    overrides.value = {};
}
onBeforeUnmount(clearCopyTimer);
let __VLS_modelEmit;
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
    __VLS_withDotValue(summary, {});
    __VLS_withDotValue(copyState, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-playground" },
        'data-testid': "ghost-playground",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-playground__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground__fields']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_ctx.playground.controls));
    for (const [control] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (control.prop),
        });
        if (control.kind === 'choice') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ghost-playground__field" },
                'data-prop': (control.prop),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__field']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "ghost-playground__label" },
                for: (__VLS_unwrap(fieldId, {})(control.prop)),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__label']} */ ;
            (control.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "ghost-playground__select-wrap" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__select-wrap']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
                ...{ onChange: (...[$event]) => {
                        void $event;
                        if (!(control.kind === 'choice'))
                            throw 0;
                        return (onChoice(control, $event));
                        // @ts-ignore
                        [playground, fieldId,];
                    } },
                id: (__VLS_unwrap(fieldId, {})(control.prop)),
                ...{ class: "ghost-playground__select" },
                value: (valueOf(control)),
                'aria-describedby': (__VLS_unwrap(summaryId, {})),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__select']} */ ;
            const __VLS_1 = __VLS_tryAsConstant((control.options));
            for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
                    key: (option),
                    value: (option),
                });
                (option);
                // @ts-ignore
                [fieldId, summaryId,];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                ...{ class: "ghost-playground__select-icon" },
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "12",
                height: "12",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__select-icon']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M3.5 6 8 10.5 12.5 6",
                fill: "none",
                stroke: "currentColor",
                'stroke-linecap': "round",
                'stroke-linejoin': "round",
                'stroke-width': "1.75",
            });
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ghost-playground__field ghost-playground__field--switch" },
                'data-prop': (control.prop),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__field']} */ ;
            /** @type {__VLS_StyleScopedClasses['ghost-playground__field--switch']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onChange: (...[$event]) => {
                        void $event;
                        if (!!(control.kind === 'choice'))
                            throw 0;
                        return (onSwitch(control, $event));
                        // @ts-ignore
                        [];
                    } },
                id: (__VLS_unwrap(fieldId, {})(control.prop)),
                ...{ class: "ghost-playground__checkbox" },
                type: "checkbox",
                checked: (valueOf(control) === true),
                'aria-describedby': (__VLS_unwrap(summaryId, {})),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__checkbox']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "ghost-playground__label" },
                for: (__VLS_unwrap(fieldId, {})(control.prop)),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-playground__label']} */ ;
            (control.label);
        }
        // @ts-ignore
        [fieldId, fieldId, summaryId,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-playground__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground__footer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(summaryId, {})),
        ...{ class: "ghost-playground__summary" },
        'data-testid': "ghost-playground-summary",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground__summary']} */ ;
    if (summary.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
            ...{ class: "ghost-playground__code" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-playground__code']} */ ;
        (summary.value);
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-playground__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground__actions']} */ ;
    let __VLS_2;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "ghost-playground__copy" }, type: "button", size: "sm", variant: "ghost", tone: "neutral", 'aria-label': (`Copy props for ${__VLS_ctx.title}`),
    }));
    const __VLS_4 = __VLS_3({
        ...{ 'onClick': {} },
        ...{ class: "ghost-playground__copy" },
        type: "button",
        size: "sm",
        variant: "ghost",
        tone: "neutral",
        'aria-label': (`Copy props for ${__VLS_ctx.title}`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_3));
    let __VLS_7;
    const __VLS_8 = {
        /** @type {typeof __VLS_7.click} */
        onClick: (copyBinding),
    };
    void __VLS_8;
    /** @type {__VLS_StyleScopedClasses['ghost-playground__copy']} */ ;
    var __VLS_5;
    var __VLS_6;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_5.slots);
    // @ts-ignore
    [summaryId, summary, summary, title,];
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "ghost-playground__reset" }, type: "button", size: "sm", variant: "ghost", tone: "neutral", 'aria-label': (`Reset ${__VLS_ctx.title} settings`),
    }));
    const __VLS_12 = __VLS_11({
        ...{ 'onClick': {} },
        ...{ class: "ghost-playground__reset" },
        type: "button",
        size: "sm",
        variant: "ghost",
        tone: "neutral",
        'aria-label': (`Reset ${__VLS_ctx.title} settings`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    let __VLS_15;
    const __VLS_16 = {
        /** @type {typeof __VLS_15.click} */
        onClick: (reset),
    };
    void __VLS_16;
    /** @type {__VLS_StyleScopedClasses['ghost-playground__reset']} */ ;
    var __VLS_13;
    var __VLS_14;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_13.slots);
    // @ts-ignore
    [title,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-playground__status" },
        role: "status",
        'data-state': (copyState.value),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-playground__status']} */ ;
    if (copyState.value === 'copied') {
    }
    else if (copyState.value === 'failed') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
            id: (__VLS_unwrap(failedBindingId, {})),
            ...{ class: "ghost-playground__code" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-playground__code']} */ ;
        (__VLS_unwrap(binding, {}));
    }
    // @ts-ignore
    [copyState, copyState, copyState, failedBindingId, binding,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
