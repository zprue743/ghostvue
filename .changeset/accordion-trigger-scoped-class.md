---
'@ghostvue/vue': patch
---

Fix scoped styles on `GhostAccordionTrigger`. Its root is a heading and `class` lands on the button inside it, but Vue gave the consumer's `<style scoped>` attribute only to the heading, so a scoped `.my-trigger` rule never matched the button. The button now also carries that attribute, as content parts do, so the rule matches. The themed `GhostAccordionTrigger` in `@ghostvue/themes` picks this up through the headless trigger. The heading markup and where `class` lands are unchanged.
