import { useTemplateRef } from 'vue';
import { useGhostClipboard } from '@ghostvue/vue';
import CopyCodeIcon from './CopyCodeIcon.vue';
import { DEMO_COPY_STATUS_MS } from './demo-preview-controls';
const { defineProps, } = {};
const props = defineProps();
const code = useTemplateRef('code');
const { state: copyState, announcement, liveRegionProps, copy, } = useGhostClipboard({
    copiedDuration: DEMO_COPY_STATUS_MS,
    messages: {
        copied: 'Copied',
        failed: 'Copy failed. The setup is selected below; press Ctrl+C or ⌘C.',
    },
});
/*
 * An older write that fails after a newer one must not replace the reader's
 * selection; the clipboard state does not say which write failed.
 */
let copyRequest = 0;
function copySetup() {
    const request = ++copyRequest;
    void copy(props.setup).then((copied) => {
        if (copied || request !== copyRequest || !code.value)
            return;
        window.getSelection()?.selectAllChildren(code.value);
    });
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(copyState, {});
    __VLS_withDotValue(announcement, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.details, __VLS_intrinsics.details)({
        ...{ class: "ghost-example__setup" },
        'data-testid': "ghost-example-setup",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__setup']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.summary, __VLS_intrinsics.summary)({
        ...{ class: "ghost-example__setup-summary" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__setup-summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__source-strip" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__source-strip']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-example__source-label" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__source-label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (copySetup) },
        ...{ class: "ghost-example__copy" },
        type: "button",
        'aria-label': (`Copy ${__VLS_ctx.title} setup`),
        'data-copied': (copyState.value === 'copied' ? '' : undefined),
        'data-state': (copyState.value),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__copy']} */ ;
    const __VLS_0 = CopyCodeIcon;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-example__setup-status" },
        ...(__VLS_unwrap(liveRegionProps, {})),
        'data-state': (copyState.value),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__setup-status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        key: (announcement.value.key),
    });
    (announcement.value.text);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "code",
        ...{ class: "ghost-example__setup-code" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__setup-code']} */ ;
    (__VLS_ctx.setup);
    // @ts-ignore
    [title, copyState, copyState, copyState, liveRegionProps, announcement, announcement, setup,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
