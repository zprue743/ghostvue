---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostToolCall`, one tool call of an assistant with its name, status, input and result. While the app asks for approval it shows Approve and Reject, opens the input, and emits one `decide` event for that call, also after a double click or a held key. Payloads render as text with invisible characters written out. Your server must still check every approval.
