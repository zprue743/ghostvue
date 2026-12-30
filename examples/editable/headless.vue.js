import { ref } from 'vue';
import { GhostEditable } from '@ghostvue/vue';
const nickname = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['nickname']} */ ;
    /** @type {__VLS_StyleScopedClasses['nickname']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostEditable | typeof GhostEditable} */
    GhostEditable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(nickname, {})), ...{ class: "nickname" }, label: "Nickname", placeholder: "Add a nickname", autocomplete: "nickname",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(nickname, {})),
        ...{ class: "nickname" },
        label: "Nickname",
        placeholder: "Add a nickname",
        autocomplete: "nickname",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['nickname']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { display: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        (value);
        // @ts-ignore
        [nickname,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
