import { onBeforeUnmount, ref } from 'vue';
import { GhostTag, GhostTagGroup } from '@ghostvue/themes';
const reviewers = ref(['Ana Silva', 'Marcus Lee', 'Priya Nair', 'Tom Baker']);
const saving = ref(new Set());
const status = ref('Tom Baker is required, so the server keeps that reviewer.');
const timers = new Set();
// Stands in for a request.
function saveRemoval(name) {
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            timers.delete(timer);
            resolve(name !== 'Tom Baker');
        }, 800);
        timers.add(timer);
    });
}
async function removeReviewer(name) {
    saving.value.add(name);
    status.value = `Removing ${name}…`;
    const accepted = await saveRemoval(name);
    saving.value.delete(name);
    if (accepted) {
        reviewers.value = reviewers.value.filter((reviewer) => reviewer !== name);
        status.value = `${name} was removed.`;
    }
    else {
        status.value = `${name} is a required reviewer and was not removed.`;
    }
}
onBeforeUnmount(() => {
    for (const timer of timers)
        clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(saving, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['tag-reviewers']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tag-reviewers" },
    });
    /** @type {__VLS_StyleScopedClasses['tag-reviewers']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "reviewers-label",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
    GhostTagGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-labelledby': "reviewers-label",
    }));
    const __VLS_2 = __VLS_1({
        'aria-labelledby': "reviewers-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(reviewers, {})));
    for (const [name] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onRemove': {} }, key: (name), removable: true, tone: "accent", disabled: (saving.value.has(name)),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onRemove': {} },
            key: (name),
            removable: true,
            tone: "accent",
            disabled: (saving.value.has(name)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.remove} */
            onRemove: (...[$event]) => {
                void $event;
                return (removeReviewer(name));
                // @ts-ignore
                [reviewers, saving,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        (name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
