import { GhostAvatar, GhostBadge } from '@ghostvue/themes';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/layout.css';
// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
const adaPhoto = 'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect width="64" height="64" fill="#4338ca"/>' +
        '<circle cx="32" cy="25" r="12" fill="#c7d2fe"/>' +
        '<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="#c7d2fe"/>' +
        '</svg>');
const people = [
    {
        name: 'Ada Lovelace',
        initials: 'AL',
        photo: adaPhoto,
        state: 'Online',
        tone: 'success',
        size: 'sm',
    },
    {
        name: 'Grace Hopper',
        initials: 'GH',
        photo: undefined,
        state: 'Away',
        tone: 'warning',
        size: 'md',
    },
    {
        name: 'Alan Turing',
        initials: 'AT',
        photo: undefined,
        state: 'Offline',
        tone: 'neutral',
        size: 'lg',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "presence" },
        'aria-label': "People on this page",
    });
    /** @type {__VLS_StyleScopedClasses['presence']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (person.name),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-layout': "corner",
            'data-layout-corner': "end",
            ...{ style: {} },
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostAvatar | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            src: (person.photo), alt: (person.name), size: (person.size),
        }));
        const __VLS_3 = __VLS_2({
            src: (person.photo),
            alt: (person.name),
            size: (person.size),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        {
            const { fallback: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            (person.initials);
            let __VLS_8;
            /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
            GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            }));
            const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
            var __VLS_11;
            const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
            (person.name);
            // @ts-ignore
            [people,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            dot: true, tone: (person.tone),
        }));
        const __VLS_16 = __VLS_15({
            dot: true,
            tone: (person.tone),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        (person.state);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
