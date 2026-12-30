import { ref } from 'vue';
import { GhostPresence } from '@ghostvue/vue';
const open = ref(false);
const exits = ref(0);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(exits, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['presence-basic__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['presence-basic__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['presence-basic__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "presence-basic" },
    });
    /** @type {__VLS_StyleScopedClasses['presence-basic']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (open.value = !open.value);
                // @ts-ignore
                [open, open,];
            } },
        type: "button",
        ...{ class: "presence-basic__toggle" },
        'aria-controls': "presence-basic-panel",
        'aria-expanded': (open.value),
    });
    /** @type {__VLS_StyleScopedClasses['presence-basic__toggle']} */ ;
    (open.value ? 'Hide inspector' : 'Show inspector');
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPresence | typeof GhostPresence} */
    GhostPresence;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onExitComplete': {} }, present: (open.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onExitComplete': {} },
        present: (open.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.exitComplete} */
        onExitComplete: (...[$event]) => {
            void $event;
            return (exits.value += 1);
            // @ts-ignore
            [open, open, open, exits,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.aside, __VLS_intrinsics.aside)({
        id: "presence-basic-panel",
        ...{ class: "presence-basic__panel" },
        'aria-label': "Inspector",
    });
    /** @type {__VLS_StyleScopedClasses['presence-basic__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "button",
        ...{ class: "presence-basic__toggle" },
    });
    /** @type {__VLS_StyleScopedClasses['presence-basic__toggle']} */ ;
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "presence-basic__status" },
    });
    /** @type {__VLS_StyleScopedClasses['presence-basic__status']} */ ;
    (exits.value);
    // @ts-ignore
    [exits,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
