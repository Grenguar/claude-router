---
worth: yes
where: lib/ui/model/usage.mjs:335
added: 2026-12-14
---
# Delete history cannot be reached in a short pane

The Usage tab clips its last line in a short pane. That line is **Delete history**, and no key reaches it; in the 1.40 QA
the maintainer could not find it. Give it a hotkey or move it near the top, and keep the second-press confirmation.
