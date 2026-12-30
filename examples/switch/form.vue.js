import { onMounted, ref, useId } from 'vue';
import { GhostButton, GhostSwitch, } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'md', tone = 'accent', disabled, } = __VLS_props;
const digestId = useId();
const storageKey = 'ghostvue-example:daily-digest';
const enabled = ref(true);
const status = ref('');
function describeSaved(value) {
    return value ? 'Daily digest saved: On.' : 'Daily digest saved: Off.';
}
onMounted(() => {
    try {
        const saved = localStorage.getItem(storageKey);
        if (saved === 'on' || saved === 'off') {
            enabled.value = saved === 'on';
            status.value = describeSaved(enabled.value);
        }
    }
    catch {
        status.value = 'Browser storage is unavailable.';
    }
});
function save(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    // A disabled switch is not submitted, so its missing entry does not mean Off.
    if (disabled)
        return;
    // An unchecked switch contributes no entry to the native form.
    const next = new FormData(form).get('digest') === 'daily';
    try {
        localStorage.setItem(storageKey, next ? 'on' : 'off');
        status.value = describeSaved(next);
    }
    catch {
        status.value = 'Browser storage is unavailable.';
    }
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (__VLS_unwrap(digestId, {})),
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: (__VLS_unwrap(digestId, {})), modelValue: (__VLS_unwrap(enabled, {})), name: "digest", value: "daily", defaultValue: true, size: size, tone: tone, disabled: disabled,
    }));
    const __VLS_2 = __VLS_1({
        id: (__VLS_unwrap(digestId, {})),
        modelValue: (__VLS_unwrap(enabled, {})),
        name: "digest",
        value: "daily",
        defaultValue: true,
        size: size,
        tone: tone,
        disabled: disabled,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_7 = __VLS_6({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [digestId, digestId, enabled,];
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        type: "reset", variant: "ghost", tone: "neutral",
    }));
    const __VLS_13 = __VLS_12({
        type: "reset",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        for: (__VLS_unwrap(digestId, {})),
    });
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [digestId, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
