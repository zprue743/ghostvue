import { GhostAvatar, GhostAvatarGroup, GhostVisuallyHidden, } from '@ghostvue/vue';
const authors = [
    { id: 'ada', name: 'Ada Lovelace', url: '#ada' },
    { id: 'grace', name: 'Grace Hopper', url: '#grace' },
    { id: 'alan', name: 'Alan Turing', url: '#alan' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['authors']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAvatarGroup | typeof GhostAvatarGroup} */
    GhostAvatarGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "authors" }, items: (__VLS_unwrap(authors, {})), max: (2), 'aria-label': "Authors",
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "authors" },
        items: (__VLS_unwrap(authors, {})),
        max: (2),
        'aria-label': "Authors",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['authors']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { item: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ item }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            href: (item.url),
        });
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            name: (item.name), 'aria-hidden': "true",
        }));
        const __VLS_9 = __VLS_8({
            name: (item.name),
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        (item.name);
        // @ts-ignore
        [authors,];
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
