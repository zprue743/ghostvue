import { shallowRef, watch } from 'vue';
import { GhostAlertDialog, GhostButton, GhostDialogTrigger, GhostField, GhostFieldControl, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
const project = 'atlas-web';
const open = shallowRef(false);
const typed = shallowRef('');
const status = shallowRef('');
watch(open, (isOpen) => {
    if (isOpen)
        typed.value = '';
});
function deleteProject() {
    status.value = `Deleted ${project}.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(typed, {});
    __VLS_withDotValue(project, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "type-to-confirm" },
    });
    /** @type {__VLS_StyleScopedClasses['type-to-confirm']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAlertDialog | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})), title: (`Delete ${project.value}?`), description: "Its deployments, domains and logs are deleted too. This cannot be undone.", confirmLabel: "Delete project", confirmDisabled: (typed.value !== project.value), action: (deleteProject),
    }));
    const __VLS_2 = __VLS_1({
        open: (__VLS_unwrap(open, {})),
        title: (`Delete ${project.value}?`),
        description: "Its deployments, domains and logs are deleted too. This cannot be undone.",
        confirmLabel: "Delete project",
        confirmDisabled: (typed.value !== project.value),
        action: (deleteProject),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { trigger: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), tone: "danger", variant: "outline",
        }));
        const __VLS_9 = __VLS_8({
            as: (__VLS_unwrap(GhostButton, {})),
            tone: "danger",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [open, project, project, typed, GhostButton,];
        // @ts-ignore
        [];
    }
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    (project.value);
    // @ts-ignore
    [project,];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...(field), modelValue: (typed.value), autocomplete: "off", block: true, dataAutofocus: true, spellcheck: "false",
        }));
        const __VLS_33 = __VLS_32({
            ...(field),
            modelValue: (typed.value),
            autocomplete: "off",
            block: true,
            dataAutofocus: true,
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        // @ts-ignore
        [typed,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "type-to-confirm__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['type-to-confirm__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
