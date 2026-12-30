import { shallowRef } from 'vue';
import { GhostAlertDialog, GhostButton, GhostDialogTrigger, } from '@ghostvue/themes';
const status = shallowRef('');
// Stands in for a request. The dialog waits for the returned promise.
async function deleteWorkspace() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    status.value = 'Workspace deleted.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "delete-workspace" },
    });
    /** @type {__VLS_StyleScopedClasses['delete-workspace']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAlertDialog | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        title: "Delete workspace?", description: "This removes 12 projects and cannot be undone.", confirmLabel: "Delete workspace", messages: ({ pending: 'Deleting the workspace' }), action: (deleteWorkspace),
    }));
    const __VLS_2 = __VLS_1({
        title: "Delete workspace?",
        description: "This removes 12 projects and cannot be undone.",
        confirmLabel: "Delete workspace",
        messages: ({ pending: 'Deleting the workspace' }),
        action: (deleteWorkspace),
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
        [GhostButton,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "delete-workspace__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['delete-workspace__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
