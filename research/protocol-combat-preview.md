# Foundry Protocols: combat preview

Combat and Endless share one equipped Protocol and one Cast control (C on keyboard). Debug → Combat selects the loadout. Tap a machine to select, not cast. The hidden Annex prototype and guided timing drills keep their original rules.

| Protocol | Purpose | Cost | Channel | Cooldown |
| --- | --- | ---: | ---: | ---: |
| Arc Lance | Launch a straight, non-homing bolt at a locked machine within 7.2 m, 15 integrity on contact | 31 | .36 s | 3.3 s |
| Flux Pin | Mark a locked machine within 5 m; slow its approach without slowing its attacks. The next melee hit spends the mark and refunds 35% of that swing's reserve cost, capped at 8 | 13 | .28 s | 4.2 s |
| Temper Shell | Brace for 2.8 s; roughly halve one incoming hit. A miss or an invulnerable dodge does not consume it | 23 | .32 s | 5.5 s |

Times are simulation seconds; the existing tempo governs their wall-clock pace. Windups are interruptible by a dodge or damaging hit; costs are paid on completion, never on invalid input. A target moving out of range or being replaced before completion cancels its targeted cast. Already released projectiles travel without retargeting and may miss. Cooldown continues across Endless waves; clearing the arena or returning to the dock clears active spells. No spell is required for a successful fight.

Design choices carry forward the source notes in [isometric magic research](isometric-magic-002.md): [Blizzard's targeting accessibility notes](https://news.blizzard.com/en-us/article/23954932/combatting-demons-with-accessibility-in-diablo-iv) support distinct selection and explicit actions, [No Rest for the Wicked](https://forum.norestforthewicked.com/t/patch-notes-the-breach/15046/1) supports spending on completed casts, and [Riot's clarity study](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) supports distinct signatures and preserving telegraph priority. These mechanics, effects and names are original. Shared hydraulic reserve is intentional for this trial; it gives every cast a dodge cost tradeoff without a second resource HUD.

Tests replay no-lock/out-of-range/replaced targets, non-homing misses, duplicate input and charges, marked-target refund and shield timing; the integration fixture exercises the actual Combat button/keyboard, interrupted shell, and a lethal Arc Lance in Endless. Rendering and physical iPhone ergonomics still need a device playtest.

The fastest authored enemy windup is 0.92 s in simulation (0.80 s at the default 115% and 0.736 s at optional 125%, before its active window). These are authored times, not measured human reaction margins.
