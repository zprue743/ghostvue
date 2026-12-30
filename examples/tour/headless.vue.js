import { GhostTour } from '@ghostvue/vue';
import { shallowRef } from 'vue';
const open = shallowRef(false);
const steps = [
    {
        value: 'notes',
        title: 'Your notes',
        description: 'Notes are cards on a board. The newest one is first.',
        picture: true,
    },
    {
        value: 'add',
        title: 'Add a note',
        description: 'The Add button at the top puts a new note in front.',
        target: '#headless-tour-add',
        placement: 'top',
        picture: false,
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notes" },
    });
    /** @type {__VLS_StyleScopedClasses['notes']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (open.value = true);
                // @ts-ignore
                [open,];
            } },
        type: "button",
        ...{ class: "notes__button" },
    });
    /** @type {__VLS_StyleScopedClasses['notes__button']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        id: "headless-tour-add",
        type: "button",
        ...{ class: "notes__button" },
    });
    /** @type {__VLS_StyleScopedClasses['notes__button']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTour | typeof GhostTour} */
    GhostTour;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (open.value), ...{ class: "notes-tour" }, steps: (__VLS_unwrap(steps, {})),
    }));
    const __VLS_2 = __VLS_1({
        open: (open.value),
        ...{ class: "notes-tour" },
        steps: (__VLS_unwrap(steps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['notes-tour']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ step }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        if (step.picture) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                ...{ class: "notes-tour__picture" },
                viewBox: "0 0 120 40",
                role: "img",
                'aria-label': "Three cards in a row",
            });
            /** @type {__VLS_StyleScopedClasses['notes-tour__picture']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "4",
                y: "4",
                width: "32",
                height: "32",
                rx: "4",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "44",
                y: "4",
                width: "32",
                height: "32",
                rx: "4",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "84",
                y: "4",
                width: "32",
                height: "32",
                rx: "4",
            });
        }
        // @ts-ignore
        [open, steps,];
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
