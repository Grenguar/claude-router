---
worth: later
added: 2026-12-16
---

# A fresh session's second turn writes the first system-role message to the cache again

In Claude Code 2.1.348 the first system-role message in `messages` goes out on turn 1 as a content array with a `cache_control` mark, and on turn 2 as a plain string without one, when the mark moves to the previous reply and the new user message. The API then misses the turn-1 entry for that block. In real `claude -p` calls on Sonnet 5.5, turn 2 read only the tools and system prompt, about 25.5K tokens, and wrote about 27K again: about $0.10 a session at list prices, all on 1h writes five seconds apart. It happens with the plugin off too, and a local capture of both requests showed the same `thinking` and `output_config`, so neither Router nor the effort causes it.

Two long interactive sessions read their full prefix on later requests, so it is not known whether an interactive session pays this on its second turn as well.

What settles it: capture turns 1 to 3 of an interactive session and compare the reads. If they show the loss, Router's turn-2 estimate is low by that block, and the Usage tab counts the write as `unexplained`. Either way, report the change of serialization to Claude Code.
