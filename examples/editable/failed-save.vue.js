import { onBeforeUnmount, ref } from 'vue';
import { GhostButton, GhostEditable } from '@ghostvue/themes';
const name = ref('Backlog');
const failed = ref(null);
const status = ref('The first save fails, so you can see the retry.');
let attempts = 0;
let timer;
function save(next) {
    const previous = name.value;
    name.value = next;
    failed.value = null;
    status.value = 'Saving…';
    clearTimeout(timer);
    // Stands in for a request.
    timer = setTimeout(() => {
        attempts += 1;
        if (attempts > 1) {
            status.value = `Saved as ${next}.`;
            return;
        }
        name.value = previous;
        failed.value = next;
        status.value = `Could not save ${next}.`;
    }, 600);
}
onBeforeUnmount(() => {
    clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(failed, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['column-name']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "column-name" },
    });
    /** @type {__VLS_StyleScopedClasses['column-name']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostEditable} */
    GhostEditable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, label: "Column name", modelValue: (__VLS_unwrap(name, {})), invalid: (failed.value !== null), 'aria-describedby': "column-status",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        label: "Column name",
        modelValue: (__VLS_unwrap(name, {})),
        invalid: (failed.value !== null),
        'aria-describedby': "column-status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (save),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "column-status",
        role: "status",
    });
    (__VLS_unwrap(status, {}));
    if (failed.value !== null) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(failed.value !== null))
                    throw 0;
                return (save(failed.value));
                // @ts-ignore
                [name, failed, failed, failed, status,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        (failed.value);
        // @ts-ignore
        [failed,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
