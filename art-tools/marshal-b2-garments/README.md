# Marshal B2: approved anatomy + localized deformation correction

Owner chose the B2 scan-derived continuous body. This branch preserves the selected silhouette, original 42,342 welded body vertices, 84,680 triangles, and exact 53-joint bind. Local skin weighting reduces sampled added surface-pair crossings from 1,165 to 6 across thirteen poses, leaving the 245 baseline pairs unchanged. Deep-bend compression still exists; neither this stage nor the clothing work verifies all combat motions.

See source/correctives/CORRECTIVES.md and independent-audit.json. The correction experiment scripts preserve their original local dependencies as engineering records; weight-delta.npz contains only changed normalized vectors, not the full original diagnostic matrix. Reconstruct the exact runtime GLB with reconstruct.py. Prior B2 source, provenance and authoring archive are in the parent branch under art-tools/marshal-body-foundation. Current live game remains untouched.

Next stage: separately fitted underarmor, trousers, boots, belt and mantle; independent combined clipping tests, then separate armor production.
