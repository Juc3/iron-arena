# Iron Arena isometric camera and touch: next exploratory tasks (not release notes)

## Do first: keep the fight visible at 320×568 and shorter landscape
1. Reproduce locked Combat Lab Prism Sweep by spawning Lantern Ray, approaching the first windup. Verify the hero, safe seam and explicit warning are readable without using color alone.
2. A/B current generic bottom Objective card versus suppressing the redundant locked-combat card while preserving the top move/phase notice, Unlock, foe/range feedback, weapon label in accessibly named UI, and every practice/room objective. No gameplay, assets, cue geometry or release version changes in this A/B.
3. Include actual small physical iPhone in both orientations (bars expanded/collapsed), Reduced Motion, lowest rendering scale, long names and system font size, as well as deterministic Chromium/WebKit UI fixtures.
4. For future Cast use above Attack / right aligned, not above Roll where Unlock is operating. At 568×320 ensure threat floor is clear; consider Cast only in utility Annex and re-evaluate in dual threat, not squeezing a recommendation into production.

## Protect the tap while trying camera changes
1. Retain fixed isometric yaw, screen-space input, current reacquisition range, stable red floor ring and actual rendered frame projection.
2. Test camera easing only in Patrol/Circuit with a no-ease baseline. Combat Lab already frames the single live foe independently of lock. Put immediate feedback/ring first; avoid a bare ease that slides a second target out from underneath the finger during pointer-down.
3. If evaluating framing hold, only during pending valid candidate tap, with a short bounded window, immediate cancellation for drag/scroll/orientation/scene/pointercancel, and a priority escape for hostile cue hard framing. Keep target alive/visible/range checks and resume from actual last presented frame. Independent test order: tap A, immediately tap B, move+Attack, drag started on target, viewport rotate, modal open/close, foe death, off-range target reached with normal movement, reduced movement camera.
4. Confirm camera-only change does not rotate steering, change collision, or briefly conceal critical cue geometry while target anchors remain in view.

## Design studies
- Annex first: one safe dummy, one simple instruction, no damage, reset quickly without travel.
- Gantry: prerequisite hide/preview result tells direction before a scene transition; retain axis and check narrow seam.
- Relay: redesign huge challenge into one live lane at a time rather than zooming out to unreadable hero silhouettes.
- Junction: two explicit training exits and optional intentional secrets, not ambiguous live-threat routes.
- Preserve dominant warning cue > secondary lock feedback > atmospheric and spell decoration.

The 320×568 portrait and 568×320 landscape control-occlusion patterns reproduced in Chromium and desktop WebKit mobile emulation. Neither is a physical iPhone; actual Safari browser chrome, home-indicator insets, hand position, thermal state, and real gesture timing remain explicit release gates.


In the sampled 568×320 attack poses, WebKit's three-line objective card obscured at least 20% of warning perimeter samples in 56,793 of 58,912 modeled poses, versus 16,798 in Chromium. At 320×568 the modeled counts were 57,692 and 56,944 respectively. Same static CSS, desktop browser emulation and independent geometry, not physical user rates. Shortening the string alone still heavily obscured portrait cues, so compare a true reposition/suppression of duplicate content while preserving the top warning and accessible feedback.
