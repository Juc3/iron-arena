# Foundry 0.0.2: 54 attack patterns, 15 move slots

This is a reference study of **fictional video-game animation and encounter mechanics**, not real weapon handling. The earlier Armory used alternatives on the same attack. This pass separates a move's anticipation, trajectory, contact schedule, recovery, and useful screen-space footprint; changing the speed or color alone does not count as a different move. Names and shorthands below are original taxonomy labels, not a list of copied attacks. Sources document the examples or broader families indicated; some rows combine two documented ideas into a Foundry design option. No game assets, curves, timing, footage, or move names were imported into the game.

## Primary references and what they contributed

| Key | Official source | What was useful |
| --- | --- | --- |
| ER | [Bandai Namco: Elden Ring combat guide](https://www.bandainamcoent.com/es_mx/news/elden-ring-introduction-part-4-combat-guide), [1.09 notes](https://www.bandainamcoent.com/news/elden-ring-patch-notes-v1-09), [1.12 notes](https://www.bandainamcoent.com/es_mx/news/elden-ring-patch-notes-version-1-12) | Committed actions, buffered input, movement-specific starters, paired weapon behavior, counter conditions, push/rotation skill families. |
| GS | [Capcom: Monster Hunter Generations Great Sword](https://game.capcom.com/manual/MH_Gen/en/page-101.html) | Heavy silhouettes built around deliberate holds, raised vs wide attacks, timing follow-up choice. |
| SS | [Capcom: Monster Hunter Generations Sword & Shield](https://game.capcom.com/manual/MH_Gen/en/page-103.html) | Several clearly different path families in one weapon set: lateral, return, turn, rise, shield, and terrain-context variants. |
| HM | [Capcom: Monster Hunter Generations Hammer](https://game.capcom.com/manual/MH_Gen/en/page-105.html) | Vertical smash vs upward sweep, charge tiers, side attack, and sustained rotational wind-out. |
| LN | [Capcom: Monster Hunter Generations Lance](https://game.capcom.com/manual/MH_Gen/en-UK/page-107.html) | Long line vs sweep, jump and moving variants, counter-only timing, and different exits from the same anticipation. |
| DB | [Capcom: Monster Hunter 4 Ultimate Dual Blades](https://game.capcom.com/manual/MH4U/en-UK/page-105.html), [Monster Hunter Wilds weapon overview](https://www.playstation.com/en-us/games/monster-hunter-wilds/) | Pair identity through simultaneous blade use or successive rhythm; fast combo reward and stamina commitment can coexist. |
| HW | [Capcom: Monster Hunter Rise: Sunbreak action manual](https://game.capcom.com/manual/MHRISE/en/steam/page/3/5), [Monster Hunter Generations Insect Glaive](https://game.capcom.com/manual/MH_Gen/en-UK/page-113.html), [Monster Hunter 4 Ultimate Hunting Horn](https://game.capcom.com/manual/MH4U/en-UK/page-107.html), [Monster Hunter Generations Switch Axe](https://game.capcom.com/manual/MH_Gen/en/page-111.html) | Attachment modes, remote actor, resource release, showpiece attacks with deliberate prepare/resolve phases. |
| BW | [Capcom: Monster Hunter Generations Bow](https://game.capcom.com/manual/MH_Gen/en/page-123.html) | Straight and arced ranged paths can have different contact space and read even if the source is the same object. |
| BL | [Bandai Namco: Bless Unleashed Awakened Update](https://www.bandainamcoent.com/news/release-notes-the-awakening-update), [Dimensional Update](https://www.bandainamcoent.com/news/release-notes-the-dimensional-update) | Follow-up attack logic and short push vs sweeping chain; confirms that the sequence and follow-up condition can signal different actions. |
| D4 | [Blizzard: Diablo IV 2.0 notes](https://news.blizzard.com/en-us/article/24140808/diablo-iv-patch-notes-2-0), [1.3–1.5 notes](https://news.blizzard.com/en-gb/article/24140806/diablo-iv-patch-notes-1-3-1-5), [2.4 notes](https://news.blizzard.com/en-us/article/24222917/diablo-iv-patch-notes-2-4), [combat VFX studio notes](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021) | Lane pierce vs area persistence, returning path, attraction, and directional impact. Combat VFX should clarify the move and scale with salience, not hide the action. |
| H2 | [Supergiant: Hades II Unseen Update](https://www.supergiantgames.com/blog/hades2-unseen-update/), [Olympic Update](https://www.supergiantgames.com/blog/hades2-olympic-update/) | Isometric perspective reference. Named fighting styles and distinctive attack expressions are designed per weapon; polish is not a substitute for an action identity. |

## 54 patterns compared

The third column identifies the design discriminator from the top-down camera. An action marked **used** contributes to one of the 15 Foundry moves. Other rows are reference, not promised features. Examples are mechanically equivalent references or abstract remixes, rather than reproductions.

| # | Pattern | Difference to preserve in a game | Source |
| --- | --- | --- | --- |
| 01 | Level lateral sweep **used** | One side-to-side arc reads broadly in plan view. | SS |
| 02 | Low to high draw | An ascending silhouette opens upward rather than tracing a flat path. | SS |
| 03 | Raised diagonal cleave **used** | A high loaded shape resolves on a compressed, crossing diagonal. | GS, SS |
| 04 | Reverse traverse **used** | Anticipation starts on the other side and releases toward the original resting side; reverse momentum is the tell. | SS return-stroke family |
| 05 | Full circular return | A wrapping end position reads around the actor rather than as an ordinary forward cone. | SS round attack |
| 06 | Advancing slice | The character enters contact space before the sweep. | SS forward action, ER running attack |
| 07 | Short guard-side swipe | Footprint is lateral but narrower; blocked or braced start is the discriminator. | SS guarding action |
| 08 | Committed charged release | The hold is part of the readable move; the release has a different recovery budget. | GS, ER |
| 09 | Draw-into-contact | The action starts in stowed presentation rather than ordinary carry. | HM, GS |
| 10 | Detach-on-turn spin | Repeated visible orbit around the actor, not merely one swing with a full follow-through. | HM rotational charge, D4 Whirlwind family |
| 11 | Heavy vertical drop **used** | High hold and visibly steep fall into one impact. | HM ground impact |
| 12 | Level ram **used** | Squared upper body and compact straight translation; no overhead arc. | HM side-impact principles, BL charge family |
| 13 | Inverted rising impact **used** | The motion visually goes from low to high; recovery remains elevated. | HM upswing |
| 14 | Jump-to-floor impact | Airborne gap and landing compression, rather than grounded downward rotation. | HM jumping attack, ER |
| 15 | Charge-tier branching impact | Build-up can resolve into materially different action branches, not one baseline sped up. | HM |
| 16 | Ground wave after impact | Contact point seeds a second field that propagates away from the actor. | D4 Upheaval family; official size support |
| 17 | Single finisher with exposed-target bonus | A large visible pause separates a deliberately conditional payoff from normal combo timing. | D4 Death Blow, ER critical attacks |
| 18 | Closing shove with body lead | The chassis commits first; object displacement follows. | BL Shoulder Slam family |
| 19 | Long narrow extension **used** | A longer line with low sideways excursion and deliberate full reach. | LN thrust family |
| 20 | Wide pole crossing **used** | Coverage spreads side-to-side rather than extending down the centerline. | LN sweep |
| 21 | Short lifted pulse **used** | High, brief contact motion without the reach or travel silhouette of the longer extension. | LN elevated and fast-exit variants |
| 22 | Protected narrow poke | Contact happens in an already-braced stance and returns there. | LN Guard Thrust |
| 23 | Held reactive counter | Offensive animation is conditional on incoming game contact during a tell. | LN Counter-thrust |
| 24 | Sustained running line | Continuous movement is the action budget, rather than a one-frame extension. | LN Dash Attack |
| 25 | Separate dash finisher | After movement, a second distinct finish replaces continued travel. | LN Finishing Thrust |
| 26 | Airborne pole extension | One committed line is delivered from a changed height and landing state. | LN Jumping Power Thrust |
| 27 | Reverse-direction exit | A moving commitment can branch into a reverse-facing second action. | LN Reverse Attack |
| 28 | Simultaneous inward pair **used** | Two side lanes converge on the same beat; one simultaneous contact event can represent the crossing. | DB, ER paired weapon action |
| 29 | Opposed diagonals **used** | One side rises as the other falls; contrast is spatial, not just faster cadence. | DB paired blade family, original diagonal remix |
| 30 | Staggered double **used** | Two separated accents and a visible gap; for gameplay, two separately resolved contact windows. | DB chain family, ER two-action heavy pattern |
| 31 | Extended flurry | Many smaller events and a longer commitment distinguish the silhouette from a two-hit motion. | DB Blade Dance |
| 32 | Resource-mode paired special | Availability comes from a sustained weapon state, not simply another input. | DB Demon / Archdemon mode |
| 33 | Floor-slide entry into two strokes | A movement-state transition starts a two-beat action with an obvious entry silhouette. | ER movement-specific actions + DB chain, original remix |
| 34 | Two-form transformation hit | The shape change is readable mid-action, distinguishing it from a swing with the same held object. | HW Switch Axe |
| 35 | Stored resource discharge | A loaded form releases a visible stored state; object mode and attack are part of the tell. | HW Switch Axe Element Discharge |
| 36 | Straight plate piston **used** | Frontal compact shove; the plate face stays readable. | SS shield impact, ER Shield Bash |
| 37 | Plate edge fan **used** | A wider arcing reaction, using the plate edge silhouette rather than the face-on shove. | SS shield-to-turn and BL Shield Crash family, original plate remix |
| 38 | Plate vertical drop **used** | Raised plate, vertical stop and short release lane; not a counter or a guard action. | SS shield impact + HM grounded drop, original plate remix |
| 39 | Shield-to-weapon sequence | A sequence changes active prop, not just move direction. | SS combined sword and shield action |
| 40 | Guard-then-heavy return | The event is unlocked after a block, then has its own attack animation. | ER Guard Counter |
| 41 | Perfect-deflect opener | Tight defensive event opens a new move rather than doing normal direct damage itself. | ER parry into critical |
| 42 | Positional critical | A game exposure or relative position selects a different animation gate. | ER critical / back interaction |
| 43 | Low-state starter | Entry shape starts compressed and uses an alternate animation and encounter read. | ER crouch attack |
| 44 | Roll-recovery attack | A movement-end event allows a distinct exit; differs from changing the start speed. | ER post-roll attack |
| 45 | Retreat-then-return starter | Begins out of a backward step instead of a roll or stationary pause. | ER backstep attack, SS retreat-forward branch |
| 46 | Point-blank fictional discharge | A separate instantaneous visual emission adds energy at the point of contact. | HW Gunlance shell action |
| 47 | Long-windup emission | Stationary build-up reads as a sustained commitment before a separate emission; not a snappy pulse. | HW Gunlance Wyvern's Fire family |
| 48 | Arced landing field | Arc and arrival location trade immediacy for control of a distant point. | BW Arc Shot |
| 49 | Piercing line | One resolved attack can continue through multiple targets; geometry primarily axial. | D4 Penetrating Shot |
| 50 | Fan volley | Several held lanes radiate from one source instead of occupying a single pierce lane. | D4 Barrage family |
| 51 | Returning contact path | Outbound and return paths resolve separately; spacing during the wait changes where it goes. | D4 Twisting Blades |
| 52 | Persistent floor zone | Influence remains after release without repeating the actor's movement. | D4 Caltrops |
| 53 | Delayed attraction or re-hit trap | Arming delay and displacement, not direct on-release area damage, define the action. | D4 Death Trap |
| 54 | Secondary companion actor | Affiliated entity moves independently from the controller; body silhouette and contact origin can diverge. | HW Insect Glaive Kinsect |

## Selection and self-audit contract

| Weapon | Selected study rows | Separate identifiers and most important comparisons |
| --- | --- | --- |
| Rivet Edge | 01, 03, 04 | **Draw Sweep / Vertical Cleave / Rising Return:** left/right path reversal, vertical excursion, and commitment. |
| Anvil Driver | 11, 12, 13 | **Die Drop / Piston Ram / Foundry Lift:** downward vs axial vs upward dominant motion. Preserve both grip stations and sell mass in the stop/recovery. |
| Survey Pike | 19, 20, 21 | **Gauge Thrust / Wide Rake / Counter Check:** long straight line vs wide plan-view coverage vs brief lifted pulse. Test sightline and paired grip at extension. |
| Twin Weavers | 28, 29, 30 | **Cross Cut / Scissor Shear / Double Sweep:** independent hand paths, simultaneous vs staggered timing, distinct active beats. |
| Aegis Plate | 36, 37, 38 | **Gate Shove / Rim Swipe / Bulwark Drop:** face-led forward path vs side edge vs high-to-low. Do not imply blocking or immunity unless gameplay supplies it. |

The test target is legibility and responsive interaction, not physical fighting. Silhouettes should remain distinguishable with impact particles off, no move names visible, and the same orbit angle. Measure contact extent against the gameplay rule (especially the short versus long point of a thrust), sample both grips through new extremes, and verify one vs two valid contact windows on fixed time. Compare earlier and later views at the same scale, with neutral weather, before interpreting a sharper image as a better animation. Sampled geometry and software rendering cannot guarantee continuous collision-free paths or frame rate on an iPhone. Keep any first-roll frame-gap evidence distinct from proof that a frame reached the display.

### Quick regression screen

With labels and particles off, stage the same move at the same distance in two or more orbit angles. Verify three independent visual signals: the loaded silhouette, the dominant on-screen trajectory, and the recovery posture. In paired actions, inspect both tools rather than the first mount alone. A separate transform check can project each wrist, elbow, and plausible prop extremity into CSS pixels at several yaw angles to flag near-identical pairs *after* inverse kinematics; it is a triage signal, not a substitute for observing the moving model. Check the narrower portrait view and a wider view because a vertical path can look foreshortened from one shot.

Keep the texture comparison separate: fixed orbit angle, quality mode, and weather state for before/after. The [Three.js drawing-buffer guide](https://threejs.org/manual/pages/responsive.html) explains why sharper internal render resolution does not by itself add material detail; compare sampled maps and filtering separately. [Three.js texture properties](https://threejs.org/docs/pages/Texture.html) distinguish mip filtering, color space, and anisotropy. Do not raise every output to device pixel ratio solely to make a screenshot sharper; use the game's phone limits and verify actual memory and frame pacing before making a device performance claim.
