# Writing & Playtest Guardrails

Permanent quality rules shared by **both** the Writer/Producer and Builder agents. Every narrative beat, cutscene, town scene, and playtest pass must satisfy these six standards.

---

## 1. Zero Future-Knowledge / Foreshadowing Soup
- Never reference mysteries, Oaths, Vaults, crimes, or character names before the player actually learns them in-world.
- Arrival and opening scenes play straight as ordinary village life: strangers introduce themselves naturally, and patrons talk about weather, work, travel, or local rumors rather than reciting plot exposition.
- Let physical environmental details (bolted doors, cedar ash, a locked ledger) carry subtle foreshadowing instead of dialogue spoilers.

## 2. Cutscene Skip vs. Playable Control
- `[Esc]` and `Skip Scene` may **only** skip locked, non-interactive cutscene steps (`lockInput`, `panCamera`, `caption`, `fade`, scripted `say`).
- Never render `Skip Scene` or bind `[Esc]` to scene-skip during playable `awaitTrigger` free-roam—keep `[Esc]` strictly for normal pause/close-menu behavior.
- Fast-forwarding a locked beat must apply that beat's state changes (`setFact`, `setTimePhase`, `transitionMap`), restore the camera, and stop cleanly at the next `unlockInput` / `awaitTrigger` step—never warping across playable hours into the next morning.

## 3. Real Player Agency (Zero Cardboard Cutouts)
- Every tavern or town NPC interaction must offer a genuine player action: a drink/tip exchange, wager, trade, rumor question, or grounded character beat.
- Never ship dead-end 1-bark + `[Back off]` stubs or cartoon comic-relief filler; cut weak NPCs rather than padding a room.
- Keep choices punchy (`<= 3` per box, ~18–25 words per line) and ensure early off-duty introductions never lock out later daytime quests, discounts, or clues.

## 4. Single-Location & Honest Hours
- Never clone the same NPC across two maps at the same time phase; tie spawns cleanly to `core.timePhase` and story stage facts.
- Legitimate daytime artisans (smithies, tailors, stalls) close at dusk/night—enforced by `[OFF_DUTY_SERVICE]` in `npm run validate:narrative`—while taverns, inns, and underground fences stay open after dark.

## 5. Input & Visual Hygiene
- Always flush Phaser `JustDown` input buffers when closing or unlocking overlays so a single `[E]`, `[Space]`, or `[Esc]` press never double-triggers a world action.
- Never render raw dotted i18n keys (`dlg.*`, `prologue.*`) or curly smart quotes; keep straight ASCII `'` / `"` quotes and verified EN/IT parity (`npm run validate:narrative`).
- Flag procedural-art ceilings early instead of iterating endlessly on `fillRect()` loops—use baked pack PNG/JSON sheets or propose a scoped art pass.
- Never stack `DEV:` buttons directly in player-facing footers or HUD bars—always tuck them inside the single `isDev`-only `DEV ▾` popover.

## 6. Candid Mutual Pushback
- Both Writer/Producer and Builder are expected to push back candidly (1–2 concise lines + concrete trade-off) whenever a request introduces scope bloat, pacing traps, continuity leaks, or fragile UX.
- Never follow a flawed brief blindly; surface the risk early, propose the cleaner alternative, and align before editing.
