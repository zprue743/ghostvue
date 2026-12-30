import { onBeforeUnmount, ref } from 'vue';
import { useGhostButton } from '@ghostvue/vue';
const saving = ref(false);
const { rootProps } = useGhostButton({ loading: saving });
let resetTimer;
function save() {
    saving.value = true;
    resetTimer = setTimeout(() => {
        saving.value = false;
    }, 1200);
}
onBeforeUnmount(() => {
    clearTimeout(resetTimer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (save) },
        ...(__VLS_unwrap(rootProps, {})),
    });
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
