---
description: Packager - Generate single-file handoff bundle for external Claude/ChatGPT
---
1. Ask or infer mode: `architect`, `qa`, or `design-review`.
2. Run `node .office/pack.mjs <mode>` in the terminal.
3. Confirm `handoff/OUT_<mode>.md` was generated, show its path and approximate size, and remind CEO to save the external response into `handoff/IN_<mode>.md`.