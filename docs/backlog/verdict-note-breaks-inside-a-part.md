---
worth: yes
where: lib/ui/terminal/classifier.mjs:130
added: 2026-12-14
---
# a Classifier note breaks in the middle of a part

Below 72 columns the note under a bar wraps at any space, so `1 interrupted` can split into `· 1` and `interrupted`.
Wrap at ` · ` instead. The change touches the terminal goldens.
