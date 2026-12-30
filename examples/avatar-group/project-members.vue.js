import { shallowRef } from 'vue';
import { GhostAvatarGroup, GhostButton } from '@ghostvue/themes';
// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
function portrait(background, figure) {
    return ('data:image/svg+xml,' +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
            `<rect width="64" height="64" fill="${background}"/>` +
            `<circle cx="32" cy="25" r="12" fill="${figure}"/>` +
            `<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="${figure}"/>` +
            '</svg>'));
}
const members = shallowRef([
    { id: 'ada', name: 'Ada Lovelace', src: portrait('#4338ca', '#c7d2fe') },
    { id: 'grace', name: 'Grace Hopper' },
    { id: 'alan', name: 'Alan Turing', src: portrait('#0f766e', '#ccfbf1') },
    // Nothing is served at this path, so the avatar falls back to the initials.
    { id: 'mary', name: 'Mary Jackson', src: '/avatars/mary-jackson.jpg' },
    { id: 'tim', name: 'Tim Paterson' },
]);
const newMember = { id: 'lin', name: 'Lin Clark' };
// The order is the app's. Someone who joins first keeps the others mounted, so
// no photo loads again.
function toggleNewMember() {
    members.value = members.value.includes(newMember)
        ? members.value.filter((member) => member !== newMember)
        : [newMember, ...members.value];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(members, {});
    __VLS_withDotValue(newMember, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "project" },
    });
    /** @type {__VLS_StyleScopedClasses['project']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "avatar-group-project",
        ...{ class: "project__title" },
    });
    /** @type {__VLS_StyleScopedClasses['project__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAvatarGroup} */
    GhostAvatarGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        items: (members.value), max: (4), 'aria-labelledby': "avatar-group-project",
    }));
    const __VLS_2 = __VLS_1({
        items: (members.value),
        max: (4),
        'aria-labelledby': "avatar-group-project",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.click} */
        onClick: (toggleNewMember),
    };
    void __VLS_11;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    (members.value.includes(newMember.value) ? 'Remove Lin' : 'Add Lin');
    // @ts-ignore
    [members, members, newMember,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
