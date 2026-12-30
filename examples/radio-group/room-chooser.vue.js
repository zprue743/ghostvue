import { computed, ref } from 'vue';
import { GhostButton, GhostRadioCard, GhostRadioGroup } from '@ghostvue/themes';
const rooms = [
    {
        id: 'garden',
        name: 'Garden room',
        detail: 'Queen bed · Sleeps 2 · $160 a night',
    },
    {
        id: 'ocean',
        name: 'Ocean suite',
        detail: 'King bed · Sleeps 2 · $240 a night',
    },
    {
        id: 'loft',
        name: 'Loft',
        detail: 'Two queens · Sleeps 4 · $280 a night',
        soldOut: true,
    },
    {
        id: 'family',
        name: 'Family suite',
        detail: 'King and bunks · Sleeps 5 · $320 a night',
    },
];
const room = ref('ocean');
const submitted = ref(null);
const selectedName = computed(() => rooms.find((option) => option.id === room.value)?.name ?? 'none');
function book(event) {
    if (!(event.currentTarget instanceof HTMLFormElement))
        return;
    const value = new FormData(event.currentTarget).get('room');
    submitted.value = typeof value === 'string' ? value : null;
}
function clearSubmitted() {
    submitted.value = null;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (book) },
        ...{ onChange: (clearSubmitted) },
        ...{ onReset: (clearSubmitted) },
        ...{ class: "booking" },
    });
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(room, {})), defaultValue: "ocean", name: "room", ...{ class: "booking__rooms" },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(room, {})),
        defaultValue: "ocean",
        name: "room",
        ...{ class: "booking__rooms" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['booking__rooms']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "booking__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['booking__legend']} */ ;
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(rooms, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostRadioCard | typeof GhostRadioCard} */
        GhostRadioCard;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (option.id), value: (option.id), disabled: (Boolean(option.soldOut)),
        }));
        const __VLS_9 = __VLS_8({
            key: (option.id),
            value: (option.id),
            disabled: (Boolean(option.soldOut)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (option.name);
        {
            const { description: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
            (option.soldOut ? 'Sold out for these dates' : option.detail);
            // @ts-ignore
            [room, rooms,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "booking__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['booking__actions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "booking__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['booking__status']} */ ;
    (submitted.value
        ? `Submitted room=${submitted.value}`
        : `Selected: ${__VLS_unwrap(selectedName, {})}`);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        type: "reset", variant: "ghost",
    }));
    const __VLS_16 = __VLS_15({
        type: "reset",
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [submitted, submitted, selectedName,];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_22 = __VLS_21({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
