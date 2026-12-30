import { GhostCopyButton, GhostIcon } from '@ghostvue/vue';
const icons = {
    idle: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
    copied: 'M5 12.5 10 17.5 19 7',
    failed: 'M6 6l12 12M18 6 6 18',
};
const members = [
    { name: 'Ada Lovelace', role: 'Owner' },
    { name: 'Grace Hopper', role: 'Editor' },
];
// A function runs only when the button is pressed, so a long export is not
// built on every render.
function toCsv() {
    return ['Name,Role', ...members.map(({ name, role }) => `${name},${role}`)]
        .join('\n')
        .concat('\n');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(icons, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['copy-csv']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCopyButton | typeof GhostCopyButton} */
    GhostCopyButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "copy-csv" }, text: (toCsv), messages: ({ copied: 'Members copied as CSV' }),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "copy-csv" },
        text: (toCsv),
        messages: ({ copied: 'Members copied as CSV' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['copy-csv']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ state }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            path: (icons.value[state]),
        }));
        const __VLS_8 = __VLS_7({
            path: (icons.value[state]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        // @ts-ignore
        [icons,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
