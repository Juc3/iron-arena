# Foundry 0.0.2: weight and procedural motion research

The target is legible weight in an isometric phone game, not a real-world combat simulator. Preserve the avatar's controls, the practice drill's authored timing, and the visibility of ground cues. These tuning values are relative game units, not physical specifications.

## Sources and decisions

- [Box2D simulation guide](https://box2d.org/documentation/md_simulation.html): fixed timesteps, substeps for demanding constraints, shape density and center of mass. Iron Arena already ticks at 60 Hz, so the Foundry pass starts with a bounded planar correction at that tick rather than nesting a second general solver in the browser.
- [Rapier JavaScript rigid-body guide](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/): kinematic movement is authored, while dynamic movement is changed by contacts and impulses; mass and inertia are distinct properties. Use this distinction between scripted attack/roll origins and idle/free contact yielding. Body mass governs translational response; equipment inertia governs visual resistance to directional changes. They are deliberately not the same ranking (the Pike is light for its visual reach).
- [Daniel Holden, *Spring-It-On*](https://theorangeduck.com/page/spring-roll-call): closed-form critically damped response approaches a stable target without reintroducing a ringing oscillation for a stationary start. Use the exact update, cap the cosmetic extents, clear state on respawn, and derive weight from acceleration/contact instead of parabolic head bob unrelated to events.
- [Three.js Object3D](https://threejs.org/docs/#api/en/core/Object3D): local and world matrices describe distinct coordinate spaces. Keep each prop and its named grip anchors in a single authored local frame, then transform the wrist/grip targets from that frame and solve limbs on it. Cosmetic recoil must not run a second, independently offset animation on the sword mesh after solving the hands.

## Six chassis, five props

The heavy Kilnback takes longer to respond and shows less immediate compression than the light Loomstalker. The rolling-frame Trunnion holds its attack origin rather than being pushed sideways during its cue. Praetor retains the unloaded baseline response. Anvil Driver has the largest relative inertia and recovery lag; Twin Weavers rebound quickly; Survey Pike is less massive than Aegis Plate but has more angular inertia. A moving weapon detail may follow its own bounded spring, but neither grip can drift because of it.

The planar solver apportions free-body separation by inverse mass, spills correction to the other participant if a wall prevents movement, and removes only the closing normal component of velocity. There is no new tumble, autoattack, ragdoll, room-wide simulation, or mass-based damage multiplier. If a displacement affects gameplay, it must be run before the same frame's lock, hit and footfall sampling, and a committed attack's cue and origin must stay together.

## Acceptance gates

- Run `node audit-forge-physics.mjs`: exact baseline drive, angle symmetry, settled speed parity, bounded stable springs, lighter-vs-heavier reaction, wall spillover, static-body preservation, normal-velocity contact, and seeded replay. Ten groups passed, including 1,536 seeded cases rerun exactly and a stopping-lane check through the actual five combat approach controllers.
- Re-run full combat, roll, touch, orbit, lock, Rail & Pike, and Annex audits. Attack contact ranges, damage, invulnerability and target acquisition must not change as an accidental side effect.
- Sample every weapon's approach, contact, recovery, rest, and blend out with actual GLB geometry. Check primary and secondary wrist anchors, forearm twist, and unintended intersections. Verify cue/mesh alignment from multiple orbit angles rather than a single flattering screenshot.
- On iPhone Safari, compare the same arena, art quality preset, and drill before/after; look for visible stepping, stale offsets after wake, and worsening frame-time spikes. No hardware or thermal claim follows from deterministic unit tests or desktop screenshots.
