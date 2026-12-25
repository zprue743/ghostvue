---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Dropdown menus, context menus, menubars and submenus now fade out when they close, like popovers. Focus, events and ARIA still change right away, and a closing menu can no longer be clicked. Moving to the next menu in a menubar, or to a sibling submenu, swaps them without a fade. A test that expects a menu to be gone right after it closes must wait for it. Without exit motion in your CSS nothing changes.
