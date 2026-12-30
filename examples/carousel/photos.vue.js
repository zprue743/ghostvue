import { ref } from 'vue';
import { GhostCarousel } from '@ghostvue/themes';
// Drawings instead of photos, so that the example loads nothing.
function draw(sky, sun, hills) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><path fill="${sky}" d="M0 0h640v400H0z"/><circle cx="450" cy="150" r="56" fill="${sun}"/><path fill="${hills}" fill-opacity=".55" d="M0 280 170 130l130 120 90-70 250 170v50H0z"/><path fill="${hills}" d="M0 340q170-90 330-20t310-40v120H0z"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const photos = [
    {
        value: 'morning',
        label: 'Morning',
        alt: 'A pale sun over green hills',
        src: draw('#fde8c8', '#fbbf77', '#3f7d5c'),
    },
    {
        value: 'noon',
        label: 'Noon',
        alt: 'A white sun in a clear blue sky',
        src: draw('#a9d6f5', '#ffffff', '#2f7a4d'),
    },
    {
        value: 'evening',
        label: 'Evening',
        alt: 'A red sun over purple hills',
        src: draw('#f7b2a0', '#e2553d', '#5b3f76'),
    },
    {
        value: 'night',
        label: 'Night',
        alt: 'A bright moon over dark hills',
        src: draw('#1d2a4d', '#e9ecf5', '#0d1730'),
    },
];
const photo = ref('morning');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['photos']} */ ;
    /** @type {__VLS_StyleScopedClasses['photos']} */ ;
    /** @type {__VLS_StyleScopedClasses['photos']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCarousel | typeof GhostCarousel} */
    GhostCarousel;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(photo, {})), ...{ class: "photos" }, 'aria-label': "A day in the hills", slides: (__VLS_unwrap(photos, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(photo, {})),
        ...{ class: "photos" },
        'aria-label': "A day in the hills",
        slides: (__VLS_unwrap(photos, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['photos']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { slide: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ slide }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
            src: (slide.src),
            alt: (slide.alt),
            width: "640",
            height: "400",
            loading: "lazy",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({});
        (slide.label);
        // @ts-ignore
        [photo, photos,];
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
