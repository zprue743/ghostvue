import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostSplitter, GhostSplitterHandle, GhostSplitterPanel, GhostTextarea, } from '@ghostvue/themes';
const size = ref(45);
const isNarrow = shallowRef(false);
let query;
function update() {
    isNarrow.value = query?.matches ?? false;
}
onMounted(() => {
    query = window.matchMedia('(max-width: 40rem)');
    query.addEventListener('change', update);
    update();
});
onBeforeUnmount(() => {
    query?.removeEventListener('change', update);
});
const reply = ref('');
const messages = [
    {
        from: 'Priya Natarajan',
        text: 'Since this morning about one in ten requests to checkout-api fails. This is from our log:',
        log: '2026-11-03T09:40:12Z eu-west POST /v2/payments 504 upstream timeout after 3000 ms',
    },
    {
        from: 'Tideline support',
        text: 'Thank you, the log helps. The timeout in eu-west was too short, and we raised it to 8 seconds.',
    },
    {
        from: 'Priya Natarajan',
        text: 'That fixed it. Will the failed requests be on our next invoice?',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['ticket']} */ ;
    /** @type {__VLS_StyleScopedClasses['ticket']} */ ;
    /** @type {__VLS_StyleScopedClasses['ticket__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['ticket__messages']} */ ;
    /** @type {__VLS_StyleScopedClasses['ticket__messages']} */ ;
    /** @type {__VLS_StyleScopedClasses['ticket__messages']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        size: (__VLS_unwrap(size, {})), ...{ class: "ticket" }, unsplit: (__VLS_unwrap(isNarrow, {})), min: "220px", secondaryMin: "240px",
    }));
    const __VLS_2 = __VLS_1({
        size: (__VLS_unwrap(size, {})),
        ...{ class: "ticket" },
        unsplit: (__VLS_unwrap(isNarrow, {})),
        min: "220px",
        secondaryMin: "240px",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['ticket']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        side: "start", ...{ class: "ticket__panel" },
    }));
    const __VLS_8 = __VLS_7({
        side: "start",
        ...{ class: "ticket__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['ticket__panel']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "ticket__title" },
    });
    /** @type {__VLS_StyleScopedClasses['ticket__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "ticket__messages" },
    });
    /** @type {__VLS_StyleScopedClasses['ticket__messages']} */ ;
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.text),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (message.from);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (message.text);
        if (message.log) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
                dir: "ltr",
                role: "region",
                'aria-label': "Log from Priya Natarajan",
                tabindex: "0",
            });
            (message.log);
        }
        // @ts-ignore
        [size, isNarrow, messages,];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        'aria-label': "Messages width",
    }));
    const __VLS_15 = __VLS_14({
        'aria-label': "Messages width",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        side: "end", ...{ class: "ticket__panel" },
    }));
    const __VLS_20 = __VLS_19({
        side: "end",
        ...{ class: "ticket__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    /** @type {__VLS_StyleScopedClasses['ticket__panel']} */ ;
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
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
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    {
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_47));
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(reply, {})), rows: (6),
        }));
        const __VLS_50 = __VLS_49({
            ...(field),
            modelValue: (__VLS_unwrap(reply, {})),
            rows: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        // @ts-ignore
        [reply,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
