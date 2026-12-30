import { GhostAvatar, GhostBadge, GhostCard } from '@ghostvue/themes';
// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
const adaPhoto = 'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect width="64" height="64" fill="#4338ca"/>' +
        '<circle cx="32" cy="25" r="12" fill="#c7d2fe"/>' +
        '<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="#c7d2fe"/>' +
        '</svg>');
const members = [
    {
        name: 'Ada Lovelace',
        role: 'Design Systems',
        badge: 'Owner',
        tone: 'accent',
        src: adaPhoto,
    },
    {
        name: 'Grace Hopper',
        role: 'Platform Infrastructure',
        badge: 'Maintainer',
        tone: 'neutral',
        // Nothing is served at this path, so the image fails to load and the
        // avatar keeps showing the initials.
        src: '/avatars/grace-hopper.jpg',
    },
    {
        name: 'Alan Turing',
        role: 'Accessibility QA',
        badge: 'Reviewer',
        tone: 'neutral',
        // No photo on file: an empty src shows the initials without a request.
        src: '',
    },
];
// The release bot below is the fourth member.
const memberCount = members.length + 1;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['avatar-roster__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "avatar-roster" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "avatar-roster__header" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "avatar-roster__title" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "neutral", variant: "outline", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            tone: "neutral",
            variant: "outline",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (__VLS_unwrap(memberCount, {}));
        // @ts-ignore
        [memberCount,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "avatar-roster__list" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__list']} */ ;
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(members, {})));
    for (const [member] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (member.name),
            ...{ class: "avatar-roster__row" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "avatar-roster__person" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__person']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            name: (member.name), src: (member.src), alt: "", 'aria-hidden': "true",
        }));
        const __VLS_16 = __VLS_15({
            name: (member.name),
            src: (member.src),
            alt: "",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "avatar-roster__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__meta']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "avatar-roster__name" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__name']} */ ;
        (member.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "avatar-roster__role" },
        });
        /** @type {__VLS_StyleScopedClasses['avatar-roster__role']} */ ;
        (member.role);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            tone: (member.tone), variant: "soft", size: "sm",
        }));
        const __VLS_21 = __VLS_20({
            tone: (member.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        (member.badge);
        // @ts-ignore
        [members,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        ...{ class: "avatar-roster__row" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "avatar-roster__person" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__person']} */ ;
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostAvatar | typeof GhostAvatar} */
    GhostAvatar;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        name: "Release bot",
    }));
    const __VLS_27 = __VLS_26({
        name: "Release bot",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    {
        const { fallback: __VLS_31 } = __VLS_nonNull(__VLS_28.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'aria-hidden': "true",
            viewBox: "0 0 24 24",
            width: "18",
            height: "18",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "2",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
            x: "4",
            y: "8",
            width: "16",
            height: "12",
            rx: "3",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M12 4v4M9 13h.01M15 13h.01M9 17h6",
        });
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "avatar-roster__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__meta']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "avatar-roster__name" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__name']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "avatar-roster__role" },
    });
    /** @type {__VLS_StyleScopedClasses['avatar-roster__role']} */ ;
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        tone: "neutral", variant: "outline", size: "sm",
    }));
    const __VLS_34 = __VLS_33({
        tone: "neutral",
        variant: "outline",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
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
