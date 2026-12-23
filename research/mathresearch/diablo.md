# Diablo • how power travels through an RPG

[Research index](README.md) · [Source conventions and experiment limits](method.md)

Use these as dated case studies. Blizzard changed core systems within individual games. A Season 2 damage formula, a 2.0 progression preview and a 3.0 item do not describe a single Diablo IV build. Numbers in worked examples below are illustrative unless a source is named. All comparisons are PvE.

## I and Hellfire • when a level improves more than one system

Jarulf’s community reference distinguishes character damage, the weapon roll, on-weapon modifiers, contact and critical hits. In the Warrior melee case, character damage has a term `floor(Strength × characterLevel / 100)`. The bow rule differs. A Warrior melee critical doubles damage with a probability of character level in percent. Use the relevant class and attack table before predicting an upgrade.

Consider Strength 80 and an already-adjusted weapon contribution of 20. Ignore misses, monster type, block and other modifiers. Level 20 adds 16 and averages `36 × 1.20 = 43.2` after the critical roll. Level 30 adds 24 and averages `44 × 1.30 = 57.2`. That is about 32.4% more per connected swing with the same weapon. A flat +10 Strength produces +2 at level 20 and +3 at level 30. A stat point has a changing exchange rate.

Monster tables combine authored types, dungeon level, attack and defense, resistance, regeneration and difficulty. In the original Diablo multiplayer tables, a normal monster with 100 base life would have 301 in Nightmare and 403 in Hell under the `3H+1` and `4H+3` rules. Hellfire offsets and single-player rules differ. Unique monsters have exceptions. A displayed increase in hit points understates time to kill if the higher-tier enemy is also harder to hit or recovers during retreats.

**For Iron Arena.** A level that simultaneously increases per-hit damage, critical chance and reserve regeneration is three upgrades. Show the combined result. Keep the existing deterministic footprint check so a visible strike delivers the promised contact.

Evidence • [Jarulf’s Guide v1.62, character damage](https://diablo.uvmaps.net/reference/jarulf162.pdf#page=14), [critical hits](https://www.purediablo.com/wp-content/uploads/2020/02/jarulf162.pdf#page=15), [ordinary monster HP](https://www.purediablo.com/wp-content/uploads/2020/02/jarulf162.pdf#page=87), [unique exceptions](https://www.purediablo.com/wp-content/uploads/2020/02/jarulf162.pdf#page=108), [Warrior example](https://d1constantine.wordpress.com/class-overview-warrior/). Historical community research, not an official modern ruleset.

## II and Resurrected • separate hit chance, damage, difficulty and rewards

### Contact and progression

The [Amazon Basin attack reference](https://theamazonbasin.com/wiki/index.php/Attack) gives this continuous approximation for ordinary attack-rating checks, before any separate block check. The engine has integer rounding and skills that skip this check.

`pHit = clamp(2 × attackerLevel / (attackerLevel + defenderLevel) × AR / (AR + Defense), .05, .95)`

Here AR means **attack rating for accuracy**. In Dark Souls the same abbreviation refers to **attack power**. At equal levels with 900 AR and 600 Defense the hit probability is 60%. At level 40 against 60, it falls to 48%. Raising AR to 1,200 then gives about 53.3%. Defense changes connection probability in this calculation. A separate resistance rule governs damage taken. See [Blizzard on attack rating](https://classic.battle.net/Diablo2exp/basics/characters.shtml).

Level gaps also affect [XP](https://classic.battle.net/diablo2exp/basics/experience.shtml). Early, later and high-level bands have distinct rules. The reward for skipping ahead need not grow at the same rate as the fight's risk. In the [D2R 2.5 Terror Zone design](https://news.blizzard.com/en-us/article/23827590/diablo-ii-resurrected-ladder-season-two-has-concluded), monsters use the creator’s level with minimums and ceilings. Hell targets for standard, champion and unique monsters are +2, +4 and +5 up to 96, 98 and 99 respectively, with existing levels as a floor. Difficulty can be localized to a zone while the rest of the world stays familiar.

### Physical weapon pipeline

For a conventional physical strike, a useful staged reconstruction is

1. Take the base weapon range, including any applicable ethereal modifier.
2. Apply enhanced damage on the weapon and round down, then add relevant flat damage.
3. Apply the off-weapon percentage pool, including eligible skill bonuses and the weapon class's attribute factors. A bow, conventional melee weapon and special skill can have different stat treatment.
4. Resolve eligible critical or deadly effects, physical mitigation and other typed components according to the attack. Individual skills, conversion, poison and thrown attacks need separate tests.

On a representative endpoint of 40, +100% local enhanced damage, +10 flat and +150% in the other pool give `(40 × 2 + 10) × 2.5 = 225`. Adding 50 percentage points locally gives 275. Adding them to the other pool gives 270. The same label on two item slots need not have the same marginal value. Compare [local enhanced damage](https://theamazonbasin.com/wiki/index.php/Enhanced_Damage), [other percentage damage](https://www.theamazonbasin.com/wiki/index.php/%25_Damage) and [worked weapon rules](https://d2runewizard.com/articles/mechanics/damage-calculation).

- **Cadence.** [Attack cycles](https://theamazonbasin.com/wiki/index.php/Attack_speed) use 25 simulation frames per second. Ten frames to nine changes 2.50 to 2.78 cycles/s. A speed roll that leaves a move at ten frames adds no cycles. Check the actual contact tick.
- **Large targets.** [Crushing Blow](https://www.theamazonbasin.com/wiki/index.php/Crushing_Blow) takes a fraction of current life before normal damage. A default melee proc starts at one quarter, a super unique or boss at one eighth. Ranged fractions are halved. Player-count adjustment and physical resistance matter. On 800 remaining life, an eligible unmitigated boss melee proc removes 100 initially and 87.5 in continuous math on 700. Ordinary damage must finish the fight. This effect is distinct from a [physical critical](https://www.theamazonbasin.com/wiki/index.php/Deadly_Strike).
- **Resistances.** [Expansion resistance penalties](https://classic.battle.net/diablo2exp/basics/resistances.shtml) are −40 in Nightmare and −100 in Hell with a default 75% maximum and −100% minimum. With 75 points before the penalty, an otherwise unmitigated 100 elemental hit becomes 25, 65 or 125. A difficulty penalty can quintuple damage received without touching the enemy's attack.
- **Party size.** [Blizzard’s multiplayer rule](https://classic.battle.net/diablo2exp/monsters/basics.shtml) gives monster life at creation as `H × (players + 1) / 2`. Four players face 2.5× life. If all contribute identical uninterrupted damage, the HP-only time ratio is 2.5/4 = 0.625. Split attention, control, participation and access to loot make actual play different.

**For Iron Arena.** Show the final integer damage and number of reachable hits. Keep a separate encounter difficulty parameter. A party-size multiplier would be premature in the present one-machine lab. If added later, snapshot it at spawn and cap any percentage-life attack per cast.

## III • a shared weapon base with independent challenge controls

[Patch 2.0.1](https://news.blizzard.com/en-us/article/12671560/patch-2-0-1-now-live) introduced dynamic monster leveling alongside a selectable difficulty and reward ladder. A later [community difficulty table, labeled 2.8.0](https://www.d3guides.de/en/database/difficulties) gives Hard as 2× Normal monster life and 1.30× damage, Expert as 3.20× and 1.89×. These are table-specific mode ratios. Greater Rifts have their own progression. Blizzard's [Rift design explanation](https://news.blizzard.com/en-us/article/20541708/developer-chronicles-rift-fishing) also identifies layout, population, execution and adaptability as important.

### Offense

For an ordinary weapon-based damage event, start with the mean eligible damage range, multiply by the skill coefficient, primary-stat factor, additive bonus group and independent multipliers. For a fixed eligible critical chance `c` and extra critical damage `b`, the expected critical factor is `1 + cb`. Multiply by **actual events per second**, accounting for resource cost and animation limits. [Damage per second reference](https://www.diablowiki.net/Damage_Per_Second) · [primary attribute](https://dev.diablowiki.net/Mainstat).

Example with all other multipliers folded into the base of 100, 250% skill coefficient, 30% crit chance, +150% extra crit damage and two events/s gives `100 × 2.5 × 1.45 × 2 = 725`. If four attacks exhaust the resource and recovery takes another two seconds, the simple two-seconds-on/two-seconds-off output falls to 362.5. Do not multiply by attack speed again when the starting figure is already weapon DPS. Pets, channels, cooldown-limited casts and separate procs need their own event clocks.

### Defense

A [historical community model](https://blog.thelonepole.com/2012/6/damage-reduction-and-effective-hp-in-diablo-iii) for attacker level L gives residual fractions `50L/(Armor + 50L)` and `5L/(Resistance + 5L)` for applicable resistance. Multiply the residuals. At L=70, 3,500 armor and 350 relevant resistance leave 25% damage. 1,000 HP withstands 4,000 continuous pre-mitigation damage. Doubling armor alone gives 6,000. Each extra point of that single rating adds constant effective HP while the other inputs stay fixed, even as the displayed mitigation gain shrinks.

**For Iron Arena.** A diminishing mitigation percentage can still support linear effective-health growth. If body upgrades exist, surface the next survivable hit, especially when half damage is rounded upward. Keep character armor separate from an expendable guard.

## IV • treat patch history as a series of experiments

| Snapshot | Verified design change | Implication for an arena |
|---|---|---|
| [Season of Blood / 1.2](https://news.blizzard.com/en-us/article/24014289/master-your-power-in-season-of-blood) | Critical and Vulnerable kept base multipliers of 1.50 and 1.20. Additional bonuses in these categories moved into the additive pool unless specifically multiplicative. Overpower also changed, with its own life mechanics. | Limit automatic multiplication across attributes that are easy to maintain together. |
| [Loot Reborn](https://news.blizzard.com/en-gb/article/24077223/galvanize-your-legend-in-season-4-loot-reborn) | Greater affixes, Tempering and Masterworking changed item improvement. | Budget affix magnitude and upgrade count together. Test well-rolled endgame items alongside ordinary ones. |
| [2.0 PTR](https://news.blizzard.com/en-us/article/24130178/the-2-0-ptr-what-you-need-to-know) and [release notes](https://news.blizzard.com/en-us/article/24140808/diablo-iv-patch-notes-2-0) | The preview separated level 60 character progression from Paragon and moved monster challenge to difficulty settings. Release tuning explicitly changed dungeon monsters to smooth the boss transition. | Measure the final normal encounter and first boss back-to-back. A progression boundary can create a larger spike than the stage shown on the menu. |
| [Season 11 systems](https://news.blizzard.com/en-us/article/24243142/sanctuary-ignites-with-itemization-systems-changes) and [2.5 notes](https://news.blizzard.com/en-us/article/24244466/diablo-iv-patch-notes-2-5) | Armor and resistances moved to ratings with diminishing returns. Armor covers all damage, physical resistance is separate, and earlier Torment penalties were removed. Toughness compares alternatives. | Separate rules by version. Never charge the old difficulty penalty on top of a replacement rating curve. |
| [Lord of Hatred changes](https://news.blizzard.com/en-gb/article/24267729/prepare-for-the-reckoning-lord-of-hatred-draws-near) and [3.0 notes](https://news.blizzard.com/en-us/article/24271857/diablo-iv-patch-notes-3-0) | The progression update lists a level cap of 70, expanded Torment tiers and revised skill choices. | A change to the power ceiling requires a fresh baseline. Do not present the 2.0 cap as timeless. |

**Why the groups matter.** Under the 1.2 illustration, a 100 base hit with +80% eligible additive damage, a critical and Vulnerable deals `100 × 1.8 × 1.5 × 1.2 = 324`. Another +20 percentage points contributes 36 to that hit. A separate ×1.20 contributes 64.8. Both might read “20%” in a poor UI. When a condition is absent, remove both the conditional contribution and any conditional multiplier. Compute different states separately if they correlate. A crit guaranteed only against exposed enemies does not have independent uptime.

## Immortal • relative rating as a caution

A [community description of Combat Rating](https://www.gamerguides.com/diablo-immortal/guide/gameplay/stats/what-is-resonance-in-diablo-immortal/) reports that relative rating affects both damage dealt and received. Blizzard's [item rating revision](https://news.blizzard.com/en-gb/article/23967319/steel-yourself-in-the-face-of-destructions-wake) separated the displayed Combat Rating from item attributes. Treat the relationship as a design pattern. The early [Offense/Defense Rating article](https://news.blizzard.com/en-us/article/23574266/itemization-in-diablo-immortal?blzcmp=blizzard-news) describes a different system and cannot supply current constants.

A fictional −20% outgoing and +20% incoming mismatch means 1.25× longer exposure and about 1.50× incoming damage over the fight under constant pressure. A single score can quietly punish the same deficit twice. Iron Arena should show independent outgoing, survival and pacing effects, even if the lobby eventually presents one suggested tier.

## Decisions worth retaining

1. Keep the player's equipment choice independent of the monster's HP roll. Snapshot at spawn. A better weapon should sometimes visibly remove an entire action.
2. Record the origin and stacking group for every modifier. On-weapon improvement, conditional bonuses, separate procs and a temporary exposure window need distinct tests.
3. Let a challenge increase one axis at a time. Label reward changes separately and check rewards per minute and losses per attempt.
4. Treat repeated contacts as one activation for fixed bonuses unless a per-hit effect explicitly has a cap and an intended fast-weapon benefit.
