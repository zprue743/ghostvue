import { ref } from 'vue';
import { GhostPortal, GhostPresence } from '@ghostvue/vue';
const open = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['presence-portal__backdrop']} */ ;
    /** @type {__VLS_StyleScopedClasses['presence-portal__notice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "presence-portal" },
    });
    /** @type {__VLS_StyleScopedClasses['presence-portal']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (open.value = !open.value);
                // @ts-ignore
                [open, open,];
            } },
        type: "button",
        ...{ class: "presence-portal__toggle" },
        'aria-expanded': (open.value),
    });
    /** @type {__VLS_StyleScopedClasses['presence-portal__toggle']} */ ;
    (open.value ? 'Hide draft' : 'Show draft');
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPortal | typeof GhostPortal} */
    GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostPresence | typeof GhostPresence} */
    GhostPresence;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        present: (open.value),
    }));
    const __VLS_8 = __VLS_7({
        present: (open.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    {
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const [{ state, exiting, setElement }] = __VLS_vSlot(__VLS_nonNull(__VLS_11));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (open.value = false);
                    // @ts-ignore
                    [open, open, open, open,];
                } },
            ...{ class: "presence-portal__backdrop" },
            'aria-hidden': "true",
            'data-state': (state),
        });
        /** @type {__VLS_StyleScopedClasses['presence-portal__backdrop']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: (setElement),
            ...{ class: "presence-portal__notice" },
            role: "region",
            'aria-label': "Saved draft",
            'data-state': (state),
            inert: (exiting || undefined),
        });
        /** @type {__VLS_StyleScopedClasses['presence-portal__notice']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (open.value = false);
                    // @ts-ignore
                    [open,];
                } },
            type: "button",
            ...{ class: "presence-portal__toggle" },
        });
        /** @type {__VLS_StyleScopedClasses['presence-portal__toggle']} */ ;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
