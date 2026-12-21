"""Bake the Foundry's seamless, non-emissive compacted ash tile. No source photos."""
from pathlib import Path
import numpy as np
from PIL import Image

SIZE = 768
rng = np.random.default_rng(642021)
u, v = np.meshgrid(np.arange(SIZE, dtype=np.float32)/SIZE, np.arange(SIZE, dtype=np.float32)/SIZE)

def noise(period):
    corners = rng.random((period, period), dtype=np.float32)
    x, y = u*period, v*period
    ix, iy = x.astype(np.int32), y.astype(np.int32)
    a, b = x-ix, y-iy
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    lo = (1-a)*corners[iy,ix]+a*corners[iy,(ix+1)%period]
    hi = (1-a)*corners[(iy+1)%period,ix]+a*corners[(iy+1)%period,(ix+1)%period]
    return lo+(hi-lo)*b

coarse, ash, debris, skin, grains = [noise(n) for n in (4, 13, 37, 89, 207)]
vein = (ash+.16*(debris-.5)-.55)
hairline = np.exp(-np.abs(vein)*104)*(np.clip((skin-.55)*2.4,0,.55))
chips = np.clip((debris-.64)*(7+2*skin),0,1.6)*(grains-.50)
dust = rng.normal(0,.29,(SIZE,SIZE))
luminance = (coarse-.5)*12+(ash-.5)*13+(debris-.5)*11+(skin-.5)*6+(grains-.5)*4.3+chips*11-hairline*14+dust
colors = np.stack([121+luminance+2*(ash-.5), 111+luminance, 103+luminance-3*(ash-.5)], axis=2)
out = Path(__file__).resolve().parents[1]/'dist'/'art-materials'/'foundry-ash.webp'
Image.fromarray(np.clip(np.rint(colors),0,255).astype(np.uint8)).save(out,quality=87,method=6,exact=True)
print(out.name, out.stat().st_size)
