# Dark Souls • where attack power becomes damage

[Research index](README.md) · [Method](method.md)

The three games reward position, commitment and build choices. The following formulas come from community testing and documentation. Treat them as reconstructions. The examples omit special attacks, counter states, rounding, buffs and enemy-specific overrides unless explicitly included.

## I • evaluate the whole swing

### Character and equipment

A useful approximation for one eligible damage type is

`attack rating = reinforced base × (1 + sum of applicable scaling coefficients × stat curve values)`

Each term in that sum is one coefficient times **its own** stat curve. Each damage type can have different eligibility. A letter is a band of coefficients. The same letter on weapons with different base damage, reinforcement or stat curves can give a different gain. The [scaling reference](https://darksouls.wikidot.com/scaling) illustrates a Claymore with 0.51 factors for Strength and Dexterity. On a hypothetical 200 base with curve values .75 and .50, those factors would add 76.5 and 51 for 327.5 before rounding. A letter alone cannot predict the result.

- [Stats](https://darksouls.wikidot.com/stats/) show pronounced Vitality breakpoints at 30 and 50. Endurance stops adding stamina at 40, even though equipment capacity can still matter. The [equipment-load bands](https://darksouls.wikidot.com/equipment-load) can change roll behavior in a single point. An HP increment and an input-timing change are very different upgrade rewards.
- [Two-handing](https://darksouls.wikidot.com/strength) gives an effective Strength of `floor(1.5 × STR)` for the normal calculation. At 27 this gives 40. Treat this separately from an attack's animation multiplier.
- The [normal path](https://darksouls.wikidot.com/normal) can reach +15. [Lightning](https://darksouls.wikidot.com/lightning) trades ordinary STR/DEX scaling for high base output split across physical and lightning. Compare both paths against actual defenses and the player's investment level.
- [Guarding](https://darksouls.wikidot.com/controls) checks chip damage and stamina cost separately. [Poise](https://darksouls.wikidot.com/poise) affects interruption. [Bleed](https://darksouls.wikidot.com/bleed) builds toward a burst based on target maximum HP. An attack can be threatening with modest direct damage even when these systems have separate meters.

### Motion and defense

A motion value (MV) is a multiplier associated with an individual attack. The community [DS1 damage model](https://darksouls.wikidot.com/damage-calculation) and [DS3 combat reference](https://darksouls3.wikidot.com/combat-game-mechanics) give the following shared **shape** of the defense curve. DS3 then has a separate absorption stage. DS2 has its own rules.

For positive matching defense D, set `A = attack rating for this type × MV / 100` and `r = A / D`. The damage contribution before further rules is `A × F(r)`.

| Ratio r | F(r) |
|---|---|
| r ≤ 0.125 | 0.10 |
| 0.125 < r ≤ 1 | 0.10 + (19.2 / 49) × (r − 0.125)² |
| 1 < r ≤ 2.5 | 0.70 − (0.4 / 3) × (r − 2.5)² |
| 2.5 < r ≤ 8 | 0.90 − (0.8 / 121) × (r − 8)² |
| r > 8 | 0.90 |

The pieces meet at 0.10, 0.40, 0.70 and 0.90. For the worked examples, defense is 100 on **each** channel, with no other modifiers.

| Attack | Damage before any absorption | Why |
|---|---:|---|
| 100 in one component | 40.00 | Attack equals defense. |
| 120 in one component | 56.96 | A 20% stronger motion produces about 42.4% more final damage. |
| 200 in one component | 133.33 | A single larger hit crosses more of the curve. |
| 100 physical + 100 fire | 80.00 | Each component faces its own 100 defense. |
| Two separate physical hits of 100 each | 80.00 | Each event resolves independently in this example. |

The split case can win against a lower elemental defense or with an elemental buff. It loses here because the assumed defenses are equal. Test both. **Do not paste this curve into Iron Arena.** Double Sweep and Arc Moths already pay for multiple contact opportunities through missed events. Applying another steep low-damage penalty per event would change their relative power.

### World and party scaling

The first [NG+ step](https://darksouls.wikidot.com/new-game-plus) is uneven. Later HP and souls multipliers are relative to NG+ itself. NG+2 through NG+6 are 1.07, 1.10, 1.14, 1.19 and 1.25 times that reference. NG+7 repeats NG+6. Multiplying these numbers successively would inflate the result. [Co-op](https://darksouls.wikidot.com/co-op) increases boss life to 1.5× with one phantom and 2× with two. Extra attackers can also divide attention, so the boss can become easier even at higher HP.

## II • distinguish permission, scaling and challenge geography

- **Attack bonus.** [Scaling](https://darksouls2.wikidot.com/scaling) draws from the character's physical and elemental attack bonuses. A weapon's coefficient selects a share of each relevant bonus. A hypothetical bonus of 140 and a coefficient of .6 add 84. [Strength bonus gains](https://darksouls2.wikidot.com/physical-atk-strength) slow beyond 40 and again after 50. Test each stat separately. [Infusion](https://darksouls2.wiki.gg/wiki/Upgrade_Paths) can change damage distribution, stat benefit and interactions with buffs.
- **Requirements.** [Two-handing](https://darksouls2.wiki.gg/wiki/Stat_Requirements) halves the Strength requirement under the documented DS2 rule. It does not make a DS1-style 1.5× character attribute a universal DS2 damage formula. [Power stance](https://darksouls2.wiki.gg/wiki/Power_Stance) checks compatibility and about 1.5× the higher one-handed requirement for each of STR and DEX, rounded down. A pair with maxima 11 and 12 requires 16 and 18.
- **Defense.** [Physical and elemental defenses](https://darksouls2.wiki.gg/wiki/Defense) use different calculations. Physical defense takes part in a subtraction with attack, handedness, physical, swing and cut parameters. Elemental resistance uses proportional reduction. Player and NPC rules differ. Avoid treating “12 defense always removes 1 damage” as a universal rule. The linked community page's elemental equation and prose are not fully consistent, so no exact coefficient is imported here.
- **Agility.** The [Agility table](https://darksouls2.wikidot.com/agility) puts 96, 99 and 105 at 11, 12 and 13 roll invulnerability frames on its 30 Hz reference. A threshold adds about 33 ms. In a 60 Hz prototype, copying the raw frame number would halve the intended duration. Iron Arena should preserve its existing dodge and communicate equipment changes through resources and commitment.
- **Local escalation.** A [Bonfire Ascetic](https://darksouls2.wiki.gg/wiki/Bonfire_Ascetic) permanently increases a region's intensity and can restore bosses. [NG cycles](https://darksouls2.wiki.gg/wiki/NG_Cycles) increase intensity globally, with enemy scaling capped at 8 (NG+7) even though the counter can climb higher. Later cycles can change the population itself. [Limited respawns](https://darksouls2.wikidot.com/respawning) also change farming economics. A region can become harder with a changed matchup instead of a global stat hike.

## III • budget more than HP and physical defense

### Equipment and spell routes

[Scaling](https://darksouls3.wikidot.com/scaling) uses stat correction curves and equipment-specific coefficients. The [reinforcement table](https://darksouls3.wikidot.com/reinforcement) shows a maximum 1.4× **scaling coefficient modifier** for the documented ordinary +10 and unique/boss +5 paths. This is not a promise of 40% more final damage. Base damage, scaling, target defense and attack choice all matter. [Raw](https://darksouls3.wikidot.com/material%3Araw-gem) exchanges scaling for base damage, [Heavy](https://darksouls3.wikidot.com/material%3Aheavy-gem) favors STR and [Sharp](https://darksouls3.wikidot.com/material%3Asharp-gem) favors DEX. Compare two routes at low, medium and high investment to find their crossover.

For an eligible catalyst, [Soul Arrow](https://darksouls3.wikidot.com/spell%3Asoul-arrow) uses a listed 1.27 spell-buff coefficient. [Lightning Blade](https://darksouls3.wikidot.com/spell%3Alightning-blade) adds a lightning component at 0.95 for its duration. A rating of 200 suggests 254 before defenses for the projectile versus 190 additional lightning attack per eligible weapon hit. Compare casts per resource, contacts during the buff and defense per event. Neither coefficient alone establishes which is stronger.

### Survival and pressure

After the appropriate defense calculation, [absorption](https://darksouls3.wikidot.com/combat-game-mechanics) multiplies residual damage. A 20% piece and a 15% piece leave `.80 × .85 = .68`, or 32% combined absorption. Our 133.33 example becomes about 90.67. [Vigor](https://darksouls3.wikidot.com/vigor), [stamina recovery](https://darksouls3.wikidot.com/stamina) and [poise during hyper armor](https://darksouls3.wikidot.com/poise) affect different outcomes. Spending the entire stamina pool can invalidate a damage forecast that assumes constant attacking. [Status buildup](https://darksouls3.wikidot.com/status-effects) has separate resistance and proc rules.

### Geography, cycle and matchmaking

The [first NG+ area table](https://darksouls3.wikidot.com/game-mechanics-general) is particularly useful for an arena. It lists separate health, defense, resistance, poise, damage, stamina damage and soul factors. Compare two rows, relative to each area's own first journey.

| Area | HP | Damage | Defense | Stamina damage | Souls |
|---|---:|---:|---:|---:|---:|
| Cemetery of Ash | 3.434× | 1.902× | 1.172× | 1.20× | 5× |
| Irithyll Dungeon / Profaned Capital | 1.479× | 1.239× | 1.18× | 1.128× | 3× |

This strengthens early content more aggressively for returning characters. These are multipliers, not absolute difficulty rankings. [Online matchmaking](https://darksouls3.wikidot.com/online) uses separate character and reinforcement constraints. Match eligibility, PvE enemy scaling and a boss responding to summons are three different problems.

## Handoff to Iron Arena

1. Freeze the original hit clocks, roll windows and walk-clearance test. Price strong actions through reserve, exposed recovery and commitment.
2. For each upgrade, display the integer result per move, full versus partial contact and which enemies cross a kill breakpoint.
3. Use a separate stagger budget if introducing poise. Log interrupts per minute and prevented enemy attacks alongside HP damage.
4. Preserve a no-scaling practice mode. An opt-in rematch can use per-machine HP and damage rows with caps. Choose different modifiers for a slow heavy and a fast attacker after measuring their actual opportunities.
