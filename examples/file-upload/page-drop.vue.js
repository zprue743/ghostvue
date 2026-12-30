import { shallowRef } from 'vue';
import { GhostCheckbox, GhostField, GhostFieldControl, GhostFieldLabel, GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostLink, } from '@ghostvue/themes';
// The unstyled zone: it wraps a page, so it must not look like a drop panel.
import { GhostFileUploadDropzone } from '@ghostvue/vue';
const notesReady = shallowRef(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['page-drop__page']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "page-drop" }, 'aria-describedby': "page-drop-hint",
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "page-drop" },
        'aria-describedby': "page-drop-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['page-drop']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
        GhostFileUploadDropzone;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            clickToOpen: (false), ...{ class: "page-drop__page" },
        }));
        const __VLS_8 = __VLS_7({
            clickToOpen: (false),
            ...{ class: "page-drop__page" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['page-drop__page']} */ ;
        var __VLS_9;
        {
            const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
            const [{ dragging }] = __VLS_vSlot(__VLS_nonNull(__VLS_11));
            __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
                ...{ class: "page-drop__header" },
            });
            /** @type {__VLS_StyleScopedClasses['page-drop__header']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
                ...{ class: "page-drop__title" },
            });
            /** @type {__VLS_StyleScopedClasses['page-drop__title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: "page-drop-hint",
                ...{ class: "page-drop__hint" },
            });
            /** @type {__VLS_StyleScopedClasses['page-drop__hint']} */ ;
            (dragging
                ? 'Drop to attach to this release.'
                : 'Drop files anywhere on this page, or choose them.');
            let __VLS_12;
            /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
            GhostFileUploadTrigger;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            }));
            const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
            var __VLS_15;
            const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "page-drop__text" },
            });
            /** @type {__VLS_StyleScopedClasses['page-drop__text']} */ ;
            let __VLS_18;
            /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
            GhostLink;
            // @ts-ignore
            const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                // @ts-ignore
                href: "#page-drop-checklist",
            }));
            const __VLS_20 = __VLS_19({
                href: "#page-drop-checklist",
            }, ...__VLS_functionalComponentArgsRest(__VLS_19));
            var __VLS_21;
            const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
            let __VLS_24;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                // @ts-ignore
                id: "page-drop-checklist", ...{ class: "page-drop__check" },
            }));
            const __VLS_26 = __VLS_25({
                id: "page-drop-checklist",
                ...{ class: "page-drop__check" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_25));
            /** @type {__VLS_StyleScopedClasses['page-drop__check']} */ ;
            var __VLS_27;
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            }));
            const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
            var __VLS_33;
            {
                const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_35));
                let __VLS_36;
                /** @ts-ignore @type { | typeof GhostCheckbox} */
                GhostCheckbox;
                // @ts-ignore
                const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                    // @ts-ignore
                    ...(field), modelValue: (__VLS_unwrap(notesReady, {})),
                }));
                const __VLS_38 = __VLS_37({
                    ...(field),
                    modelValue: (__VLS_unwrap(notesReady, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_37));
                // @ts-ignore
                [notesReady,];
            }
            let __VLS_41;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            }));
            const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
            var __VLS_44;
            const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
            GhostFileUploadList;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                'aria-label': "Attached files",
            }));
            const __VLS_49 = __VLS_48({
                'aria-label': "Attached files",
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            var __VLS_50;
            const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
            const __VLS_53 = __VLS_tryAsConstant((entries));
            for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_53))) {
                let __VLS_54;
                /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
                GhostFileUploadItem;
                // @ts-ignore
                const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
                    // @ts-ignore
                    key: (entry.id), file: (entry.file),
                }));
                const __VLS_56 = __VLS_55({
                    key: (entry.id),
                    file: (entry.file),
                }, ...__VLS_functionalComponentArgsRest(__VLS_55));
                var __VLS_57;
                const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (entry.file.name);
                let __VLS_60;
                /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
                GhostFileUploadItemRemove;
                // @ts-ignore
                const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
                // @ts-ignore
                }));
                const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
                var __VLS_63;
                const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
