---
worth: yes
where: lib/redact.mjs:22
added: 2026-12-14
---
# the classifier mask misses names such as `myapikey`

`secretName` takes only an exact `api`, `secret`, `private` or `access` before a lowercase `key`. Reproduced on
2026-12-15: `myapikey=abc123` and `dbaccesskey: v` pass through `redactSecrets` unchanged, so the value goes to the
classifier. `api_key=` and `MYAPIKEY=` are masked.

Match the prefix as an ending. Keep `monkey=` and `turkey=` unmasked, with a test for each.
