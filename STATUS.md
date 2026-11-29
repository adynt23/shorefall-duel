# Build status — Shorefall Duel

- Playable end to end: title demo -> fighter/stage select -> best-of-3 fight
  -> KO/timeout round end -> match end -> rematch/select. VS CPU and local
  2P both work; pause, help overlay, mute included.
- Tests: `node --test tests/combat.test.mjs` — 10/10 pass.
- Screenshots: 4 real headless renders from `?shot=` staged scenes, each
  viewed before keeping (cover mid-fight trade, midfight heavy connect,
  lantern-stage projectile vs block, KO winner banner).
- Weakest module: `game/src/stages.js` basalt columns still read a little
  like a skyline at thumbnail size despite angled caps, strata, sea band,
  clouds and tide rocks (fix round 2026-11-29); cover now uses the lantern
  stage, fighters scaled 1.32x with outlines, single move caption above
  the head. Rect-body fighter art caps Look ~8 without a redraw.
- Known limits: no online play (local keyboard only, per bounty), CPU
  difficulty selectable on the select screen (casual/rival/ace, key C),
  sound starts after first input.
