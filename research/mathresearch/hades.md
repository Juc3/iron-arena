# Hades • scaling by choices and encounter pressure

[Research index](README.md) · [Method](method.md)

These games separate progression between attempts, upgrades within an attempt and difficulty selected for that attempt. This is useful for Iron Arena because it allows a strong build to feel strong without silently increasing every target's health.

## Hades I

### Track the origin of a bonus

| Layer | Representative mechanics | Question to ask in Iron Arena |
|---|---|---|
| Persistent character | [Mirror of Night](https://hades.wiki.gg/wiki/Hades%3AMirror_of_Night) and [talent choices](https://www.pcinvasion.com/HADES-GUIDE-MIRROR-OF-NIGHT-UPGRADES-FATED-LIST-OF-PROPHECIES/) | Does this buy more mistakes, a higher damage ceiling or reliability? |
| Persistent weapon | [Titan Blood and Aspects](https://www.rpgsite.net/feature/10254-hades-infernal-arms-weapon-aspects-guideevery-weapon-aspect-and-upgrade-unlock) | Does an upgrade change the way the player earns a hit? |
| Temporary move | [Daedalus Hammers](https://hades.wiki.gg/wiki/Hades%3ADaedalus_Hammer) | Does the effect replace the move, add a projectile, change its base, or improve only one matchup? |
| Temporary boon | [Deadly Strike](https://hades.wiki.gg/wiki/Hades%3ADeadly_Strike), [Hangover](https://hades.wiki.gg/wiki/Hades%3AHangover), [Poms](https://minmax.wiki/hades/pom-of-power) | Does the bonus attach to one move, every eligible event or its own timer? |
| Voluntary challenge | [Pact and Heat](https://www.trueachievements.com/game/Hades/walkthrough/7) | Which player's decision does the added challenge test? |

At maximum ranks, Thick Skin adds 50 maximum life. High Confidence instead gives up to +25% damage when above the health condition. [Death Defiance](https://www.neoseeker.com/hades-2020/Mirror_of_Night) restores a share of maximum life on a lethal event. An extra life is discrete. Losing 1 HP just before a threshold or wasting a full restore on an already-ending encounter can matter more than continuous effective HP.

At full rank, Privileged Status gives +40% against foes affected by two or more qualifying statuses. Family Favorite contributes +5% per distinct qualifying Olympian. With four qualifying gods, the second is +20%. The first needs over half of **eligible base damage** delivered while two statuses are active to win if all other factors are equal. Weight by damage, not seconds. A four-second setup that produces a large burst in the fifth second can win with low time uptime.

Aspect of Chiron redirects bow Special shots toward the target tagged by Attack. This changes expected landed arrows per activation. It can outperform a larger displayed damage roll in motion. The [Hammer catalog](https://hades.wiki.gg/wiki/Hades%3ADaedalus_Hammer) separates a base-replacement attack, a secondary wave and an armor-specific benefit. Record these as different event types.

### A practical damage model

For an ordinary eligible event, a community approximation is `(base + eligible base changes) × (1 + sum of applicable ordinary bonuses)`, followed by exceptional multipliers. A default critical deals 3× total eligible damage. At 15% critical chance the expected factor is `.85 + .15 × 3 = 1.30`. A 40 base with +50% and +25% ordinary bonuses averages 91 when that crit chance applies. This isolates critical chance and omits any additional damage granted by a specific boon. [Community stacking explanation](https://www.reddit.com/r/HadesTheGame/comments/t17r1f) · [critical math](https://www.reddit.com/r/HadesTheGame/comments/p5u23d).

An added strike or status can have its own base damage, eligibility, timer and upper limit. Keep an event ledger. For **illustration**, two attacks each produce 100 base damage/s. One delivers ten 10-point hits. The other delivers two 50-point hits. +50% contributes 50/s to each. An independent +8 event per hit gives 80/s and 16/s respectively. A limit of three triggers/s changes those to at most 24/s and 16/s. The number of allowed events is a balance decision.

[Hangover](https://hades.wiki.gg/wiki/Hades%3AHangover) illustrates a different constraint. At a listed 4 per stack per half-second and the normal five-stack limit, full stacks give 40/s before other effects. This is an upper bound after ramp-up, with no time lost to expiry. Faster application can shorten that ramp without raising the cap. [Pom levels](https://minmax.wiki/hades/pom-of-power) generally give diminishing increments, with exceptions. Early ranks should be compared against opening a new effect, especially when the current one is already near saturation.

### Enemy scaling is more than life

An armored foe has an extra pool and resists ordinary hit-stun while protected. Removing it also changes how many attacks the player can interrupt. An extra 60 armor on 100 life may have a larger cost than the raw 1.6× health ratio. Measure time to armor break and attacks completed while protected. [Combat guide](https://www.pcgamer.com/hades-guide-tips-and-tricks/) · [enemy reference](https://teemo.dev/game-design/hades/systems/enemies-and-bosses-reference/).

Room geometry and spawn selection also affect how much damage is possible. [Designer Eduardo Gorinstein's account](https://threadreaderapp.com/thread/1311777010239193088) describes authored spawn points with preferred enemy types. Moving a ranged threat behind a heavy unit can lower player uptime with unchanged stats. Do not infer a universal enemy HP formula from a room's Heat total. A precise cross-room spawn budget was not verified.

| Pact condition | Reported change | Sensitive builds |
|---|---|---|
| Hard Labor | +20% enemy damage per rank, up to +100% | Low life and aggressive trades |
| Calisthenics Program | +15% / +30% life | Cooldown builds that need another cast |
| Jury Summons | +20% / +40% / +60% foes in ordinary encounters | Single-target attacks and weak crowd control |
| Forced Overtime | +20% / +40% enemy speed | Long recovery, tight reaction windows |
| Damage Control | First one or two hits ignored | Slow single-hit burst |
| Benefits Package | Armored enemies receive extra properties | Builds reliant on predictable interruption |
| Extreme Measures | Boss encounters gain new behavior by region | Memorized routes |
| Lasting Consequences | Healing falls by 25 percentage points per rank | Long runs, sustain-heavy builds |
| Tight Deadline | Regional time allocation drops from nine to seven to five minutes | Builds needing long setup or repeated retreats |

Sources • [Pact table](https://www.trueachievements.com/game/Hades/walkthrough/7), [life settings](https://justgameguides.com/game/hades/pact-of-punishment), [speed, shields and time](https://hadeswiki.com/posts/hades-heat-guide), [armored perks](https://www.neoseeker.com/hades-2020/Pact_of_Punishment), [developer tuning example](https://www.supergiantgames.com/blog/hades-the-blood-price-update-patch-notes/). Equal Heat can produce entirely different outcomes by weapon.

At a nominal 100 HP, two attacks doing 50 need two contacts. A 15% life increase requires three, or **50% more contacts**. Damage Control at one rank also takes three if the same attack removes the shield. A ten-hit weapon doing ten per hit instead needs 12 against the added life or 11 against the shield. The direction reverses across other thresholds. Simulate individual attacks before assigning equal reward values.

### Rewards and accessibility

[Bounties](https://www.justplaybetter.com/hades/progression/heat-and-bounties/) track boss progress by weapon and Heat target. Playing far above the requirement does not immediately collect every intermediate reward. This can encourage experimentation while preventing a single high-difficulty clear from paying out a whole progression track.

[God Mode, as described in a developer interview](https://www.inverse.com/gaming/hades-god-mode-interview), starts at 20% resistance and adds two percentage points after deaths up to 80%. With no other modifiers, effective health goes from 1.25× to 5×. The final step from 78% to 80% alone buys 10% more continuous effective health. Keep any accessibility adjustment explicit, opt-in and independent of enemy scaling.

## Hades II

Use [Supergiant’s launch notice](https://www.supergiantgames.com/blog/hades2-now-available/) to distinguish release from Early Access. Detailed numbers below come from community pages and can drift across builds.

### Resource and move design

- **Power versus percentages.** [Power](https://hades.wiki.gg/wiki/Hades_2%3APower) adds to the move's base before eligible percentage bonuses. If base is 20 and bonuses total +100%, +10 Power adds 20 damage. Another +50 percentage points adds 10. At base 60 the same choices add 20 or 30. The crossover is 40 base here. Fast low-base attacks gain disproportionately from flat Power.
- **Magick.** [Ω moves](https://hades.wiki.gg/wiki/Hades_2%3AMagick) consume Magick after a channel. Ordinary replenishment occurs at encounter start, with specific recovery options during combat. Priming restricts usable capacity. Model the maximum affordable burst, the opening resource pool, the rate of gain and the cost of interruption separately. The [Witch's Staff table](https://hades.wiki.gg/wiki/Hades_2%3AWitch%27s_Staff) supplies examples of range, armor, bonus Power and area effects.
- **Repeat location.** [Aspect of Momus](https://hades.wiki.gg/wiki/Hades_2%3AAspect_of_Momus) leaves a repeating Ω effect at the original location and direction. Expected extra damage is the sum of each repeat's damage times the probability the enemy is still in the footprint. A stationary test exaggerates repeat value against a moving target.
- **Character budget.** [Arcana](https://hades.wiki.gg/wiki/Hades_2%3AArcana) use Grasp and can be upgraded. A card has an opportunity cost even when its own combat effect is free. [Origination](https://brokenbuilds.gg/hades-ii/arcana/origination) rewards applying multiple curses. Measure time to qualify, the damage during qualification and conditional uptime.
- **Weapon progression.** [Nightmare and Testaments](https://www.gfinityesports.com/article/how-to-get-and-use-nightmare-in-hades-2) support alternate Aspect upgrades through particular weapon and challenge goals. The relationship between the weapon being tested and the upgrade it earns matters.

### Fear and the Oath

[Supergiant’s Unseen Update](https://www.supergiantgames.com/blog/hades2-unseen-update/) describes Rivals as an alternative set of Guardian challenges. Community [Oath tables](https://mobalytics.gg/hades-2/wiki/oath-of-the-unseen-vows) and [rank costs](https://justgameguides.com/game/hades-II/vows) give these representative ladders.

| Vow | Effect over its ranks | Transferable idea |
|---|---|---|
| Pain | +20%, +60%, +100% foe damage | A nonlinear difficulty step should identify lost survival thresholds. |
| Grit | +10%, +20%, +30% foe life | A fine-grained pressure test for extra casts. |
| Hordes | +20%, +40%, +60% foes in most encounters | Test the total enemy action budget and overlap. |
| Frenzy | +20%, +40% speed | Preserve an independent minimum telegraph duration. |
| Void | 60%, 40%, 20%, then 0% of Grasp available | Restrict loadouts while preserving the move timings. |
| Rivals | Revised Guardian encounters | Offer a learned-pattern challenge without automatic stat inflation. |

A useful comparison is `1.30 life × 1.60 damage = 2.08` times baseline incoming pressure if enemy contact rate and player DPS are unchanged. With +20% action frequency as an **assumption**, that becomes 2.496×. In play, attack spacing, enemy steering and player action choices break that simple product. Never price three modifiers solely by adding their menu scores.

## What to bring back

Keep a fixed practice duel. Let an optional challenge expose one meaningful tradeoff. Price a second life and a stronger damage bonus against different test cases. On a cast-only build, shortening a cooldown, adding a charge and improving reliable contact solve different problems. Compare all three before committing to higher damage. A shield that deletes the first entire cast should carry a clearly different cost from one that consumes a single glyph.
