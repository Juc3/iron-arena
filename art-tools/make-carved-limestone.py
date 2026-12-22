"""Deterministically bake original, tileable game limestone. Requires Pillow."""
from math import sin, cos, tau, exp
from pathlib import Path
from random import Random
from PIL import Image

N = 512
rng = Random(31621)
grain = [rng.gauss(0, 1.8) for _ in range(N * N)]
pixels = []
for y in range(N):
    for x in range(N):
        u, v = x / N, y / N
        bend = sin(tau * (2*u + v)) * .33 + cos(tau * (u-2*v)) * .2
        bed = sin(tau * (6*v + 2*u) + bend)
        seam = -10 * exp(-24 * (1-bed))
        abrasion = 3*sin(tau*(14*v+3*u)+bend*3) + 4*cos(tau*(u-3*v))
        cloud = 6*cos(tau*(2*u+v)) + 4*sin(tau*(3*v-u)) + 3*cos(tau*(5*u-3*v))
        pit = min(0, (grain[(y//2)*N + x//2] + 2.8) * 3.5)
        a = seam + abrasion + cloud + pit + grain[y*N+x]
        pixels.append(tuple(max(0, min(255, round(c+a))) for c in (163, 153, 138)))
im = Image.new("RGB", (N, N))
im.putdata(pixels)
im.save(Path(__file__).resolve().parents[1] / "dist/roster/environment/carved-limestone.webp", quality=82)
