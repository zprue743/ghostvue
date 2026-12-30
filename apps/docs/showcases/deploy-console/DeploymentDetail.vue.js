import { computed, nextTick, useId, useTemplateRef, watch } from 'vue';
import { GhostBadge, GhostButton, GhostProgress, GhostScrollArea, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, GhostTooltip, GhostTooltipContent, GhostTooltipTrigger, } from '@ghostvue/themes';
import { deploymentStatusTones, projectSettings, slotLabel, } from './deployments';
const { defineProps, defineEmits, defineModel, } = {};
const props = defineProps();
const tab = defineModel('tab', { required: true });
const emit = defineEmits();
const headingId = useId();
const actionLabels = {
    promote: 'Promote to production',
    rollback: 'Roll back',
    redeploy: 'Redeploy',
};
const heading = useTemplateRef('heading');
const actionRow = useTemplateRef('actionRow');
/*
 * An action that has started, here or by someone else, no longer applies, so
 * its button goes away. Focus then moves to the name of the service instead of
 * falling back to the page.
 */
watch(() => props.actions, async () => {
    if (!actionRow.value?.contains(document.activeElement))
        return;
    await nextTick();
    if (document.activeElement === document.body)
        heading.value?.focus();
});
const settings = computed(() => projectSettings[props.deployment.project]);
/**
 * What serves traffic on this slot: an explicit `serving` release (during a
 * rollout or after a rollback), else the release itself once it is Live.
 * A Queued or Failed deployment serves nothing yet.
 */
const serving = computed(() => props.deployment.serving ??
    (props.deployment.status === 'Live' ? props.deployment.release : undefined));
let __VLS_modelEmit;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(deploymentStatusTones, {});
    __VLS_withDotValue(serving, {});
    __VLS_withDotValue(actionLabels, {});
    __VLS_withDotValue(settings, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "deploy-detail" },
        'aria-labelledby': (__VLS_unwrap(headingId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "deploy-detail__header" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-detail__title" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (__VLS_unwrap(headingId, {})),
        ref: "heading",
        tabindex: "-1",
    });
    (__VLS_ctx.deployment.project);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "deploy-detail__slot" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__slot']} */ ;
    (__VLS_unwrap(slotLabel, {})(__VLS_ctx.deployment));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        tone: (deploymentStatusTones.value[__VLS_ctx.deployment.status]), variant: "soft", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        tone: (deploymentStatusTones.value[__VLS_ctx.deployment.status]),
        variant: "soft",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    (__VLS_ctx.deployment.status);
    // @ts-ignore
    [headingId, headingId, deployment, deployment, deployment, deployment, slotLabel, deploymentStatusTones,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-detail__id" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__id']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
    (__VLS_ctx.deployment.id);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
    GhostTooltip;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
    GhostTooltipTrigger;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ 'onClick': {} }, as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "Copy deployment ID",
    }));
    const __VLS_14 = __VLS_13({
        ...{ 'onClick': {} },
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        iconOnly: true,
        'aria-label': "Copy deployment ID",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    const __VLS_18 = {
        /** @type {typeof __VLS_17.click} */
        onClick: (...[$event]) => {
            void $event;
            return (__VLS_unwrap(emit, {})('copyId'));
            // @ts-ignore
            [deployment, GhostButton, emit,];
        },
    };
    void __VLS_18;
    var __VLS_15;
    var __VLS_16;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'data-part': "icon",
        'aria-hidden': "true",
        focusable: "false",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: "5.5",
        y: "5.5",
        width: "8",
        height: "8",
        rx: "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M10.5 3.5v-1a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1",
    });
    // @ts-ignore
    [];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
    GhostTooltipContent;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        placement: "top", offset: (6),
    }));
    const __VLS_22 = __VLS_21({
        placement: "top",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (__VLS_ctx.progress !== undefined) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "deploy-detail__progress" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-detail__progress']} */ ;
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostProgress} */
        GhostProgress;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            label: (`Rolling out ${__VLS_ctx.deployment.release.version} to ${__VLS_unwrap(slotLabel, {})(__VLS_ctx.deployment)}`), value: (__VLS_ctx.progress), max: (100), valueText: (`${String(__VLS_ctx.progress)}% rolled out`),
        }));
        const __VLS_28 = __VLS_27({
            label: (`Rolling out ${__VLS_ctx.deployment.release.version} to ${__VLS_unwrap(slotLabel, {})(__VLS_ctx.deployment)}`),
            value: (__VLS_ctx.progress),
            max: (100),
            valueText: (`${String(__VLS_ctx.progress)}% rolled out`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "deploy-detail__progress-text" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['deploy-detail__progress-text']} */ ;
        (__VLS_ctx.progress);
    }
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        modelValue: (__VLS_unwrap(tab, {})),
    }));
    const __VLS_33 = __VLS_32({
        modelValue: (__VLS_unwrap(tab, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-detail__tabs" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__tabs']} */ ;
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        'aria-label': "Deployment",
    }));
    const __VLS_39 = __VLS_38({
        'aria-label': "Deployment",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        value: "overview",
    }));
    const __VLS_45 = __VLS_44({
        value: "overview",
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    // @ts-ignore
    [deployment, deployment, slotLabel, progress, progress, progress, progress, tab,];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        value: "logs",
    }));
    const __VLS_51 = __VLS_50({
        value: "logs",
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        value: "settings",
    }));
    const __VLS_57 = __VLS_56({
        value: "settings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_61;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        value: "overview", ...{ class: "deploy-detail__panel" },
    }));
    const __VLS_63 = __VLS_62({
        value: "overview",
        ...{ class: "deploy-detail__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_62));
    /** @type {__VLS_StyleScopedClasses['deploy-detail__panel']} */ ;
    var __VLS_64;
    const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
        ...{ class: "deploy-facts" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-facts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (__VLS_ctx.deployment.release.version);
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
    (__VLS_ctx.deployment.release.commit);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    if (serving.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (serving.value.version);
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (serving.value.commit);
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (__VLS_ctx.deployment.previous?.version ?? 'None kept');
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (__VLS_ctx.deployment.channel);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (__VLS_ctx.deployment.region);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (__VLS_ctx.deployment.started);
    (__VLS_ctx.deployment.author);
    if (__VLS_ctx.actions.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "actionRow",
            ...{ class: "deploy-detail__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-detail__actions']} */ ;
        const __VLS_67 = __VLS_tryAsConstant((__VLS_ctx.actions));
        for (const [action] of __VLS_vFor(__VLS_nonNull(__VLS_67))) {
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                ...{ 'onClick': {} }, key: (action), variant: (action === 'promote' ? 'solid' : 'outline'), size: "sm",
            }));
            const __VLS_70 = __VLS_69({
                ...{ 'onClick': {} },
                key: (action),
                variant: (action === 'promote' ? 'solid' : 'outline'),
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            let __VLS_73;
            const __VLS_74 = {
                /** @type {typeof __VLS_73.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(__VLS_ctx.actions.length))
                        throw 0;
                    return (__VLS_unwrap(emit, {})('run', action));
                    // @ts-ignore
                    [deployment, deployment, deployment, deployment, deployment, deployment, deployment, emit, serving, serving, serving, actions, actions,];
                },
            };
            void __VLS_74;
            var __VLS_71;
            var __VLS_72;
            const { default: __VLS_75 } = __VLS_nonNull(__VLS_71.slots);
            (actionLabels.value[action]);
            // @ts-ignore
            [actionLabels,];
            // @ts-ignore
            [];
        }
    }
    // @ts-ignore
    [];
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
        // @ts-ignore
        value: "logs", ...{ class: "deploy-detail__panel" },
    }));
    const __VLS_78 = __VLS_77({
        value: "logs",
        ...{ class: "deploy-detail__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_77));
    /** @type {__VLS_StyleScopedClasses['deploy-detail__panel']} */ ;
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
    let __VLS_82;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
        // @ts-ignore
        label: (`Logs for ${__VLS_ctx.deployment.id}`), ...{ class: "deploy-logs" },
    }));
    const __VLS_84 = __VLS_83({
        label: (`Logs for ${__VLS_ctx.deployment.id}`),
        ...{ class: "deploy-logs" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_83));
    /** @type {__VLS_StyleScopedClasses['deploy-logs']} */ ;
    var __VLS_85;
    const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "deploy-logs__list" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-logs__list']} */ ;
    const __VLS_88 = __VLS_tryAsConstant((__VLS_ctx.deployment.logs));
    for (const [line, index] of __VLS_vFor(__VLS_nonNull(__VLS_88))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (index),
        });
        (line);
        // @ts-ignore
        [deployment, deployment,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
        // @ts-ignore
        value: "settings", ...{ class: "deploy-detail__panel" },
    }));
    const __VLS_91 = __VLS_90({
        value: "settings",
        ...{ class: "deploy-detail__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_90));
    /** @type {__VLS_StyleScopedClasses['deploy-detail__panel']} */ ;
    var __VLS_92;
    const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
    if (settings.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "deploy-facts" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-facts']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (settings.value.buildCommand);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (settings.value.healthCheck);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (settings.value.rollbackWindow);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "deploy-detail__note" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-detail__note']} */ ;
    (__VLS_ctx.deployment.project);
    // @ts-ignore
    [deployment, settings, settings, settings, settings,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
