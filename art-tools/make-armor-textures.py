"""Author original repeatable, game-relative PBR finishes; no external imagery.

Base color and OpenGL tangent normals are baked natively at 1024 square.
The lower-frequency occlusion/roughness/metal signal is packed at 512.
Each defect is authored once, then inherited by the three physical channels;
a gouge is not just a dark collection of unrelated noise pixels.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
import numpy as np

N = 1024
ORM_N = 512
out = Path(__file__).resolve().parents[1] / 'dist' / 'art-materials'
out.mkdir(exist_ok=True)
rng = np.random.default_rng(68071)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N


def value_field(w, h):
    """Seamless smooth lattice with independent directional frequencies."""
    grid = rng.random((h, w), dtype=np.float32)
    x = X[0] * w
    y = Y[:, 0] * h
    ix, iy = x.astype(int), y.astype(int)
    tx, ty = x - ix, y - iy
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    rows = grid[iy, :] * (1 - ty[:, None]) + grid[(iy + 1) % h, :] * ty[:, None]
    return (rows[:, ix] * (1 - tx) + rows[:, (ix + 1) % w] * tx - .5).astype(np.float32)


def mask_canvas():
    im = Image.new('L', (N * 3, N * 3))
    return im, ImageDraw.Draw(im)


def recentered(im, radius=0):
    """Wrap analytic/painted features before scaling; preserve sub-tile edges."""
    a = np.asarray(im)
    a = np.maximum.reduce([a[i*N:(i+1)*N, j*N:(j+1)*N] for i in range(3) for j in range(3)])
    if radius:
        p = 12
        bordered = Image.fromarray(np.pad(a, p, mode='wrap'))
        a = np.asarray(bordered.filter(ImageFilter.GaussianBlur(radius)))[p:-p, p:-p]
    return a.astype(np.float32) / 255


def scratches(steel):
    backs, back = mask_canvas()
    cuts, cut = mask_canvas()
    for _ in range(29):
        cx, cy = rng.uniform(0, N, 2) + N
        handling_heading = rng.normal(.13, .21) if steel else rng.uniform(-.8, 1.8)
        for j in range(rng.integers(5, 15)):
            x, y = np.array([cx, cy]) + rng.normal(0, 32, 2)
            heading = rng.normal(handling_heading, .11 if steel else .32)
            n = rng.uniform(12, 112 if steel else 76)
            dx, dy = np.cos(heading), np.sin(heading)
            b = (x, y, x + n * dx, y + n * dy)
            power = int(rng.uniform(61, 161))
            # A softened disturbed patch, a sharp core, and a milled raised lip.
            back.line(b, fill=power, width=int(rng.integers(3, 7)))
            cut.line(b, fill=power, width=1 if j % 4 else 2)
    chatter = recentered(backs, 2.1)
    scratch = recentered(cuts, .58)
    lip = np.maximum(np.roll(scratch, 2, axis=0) - scratch * .29, 0)
    return chatter, scratch, lip


def pitting(steel):
    im, pen = mask_canvas()
    for _ in range(205 if steel else 530):
        x, y = rng.uniform(0, N, 2) + N
        radius = rng.uniform(.65, 5.2 if steel else 7.0)
        tone = int(rng.uniform(28, 143))
        if rng.random() < .20:
            pts = []
            for j in range(7):
                a = j * np.pi * 2 / 7
                r = radius * rng.uniform(.56, 1.38)
                pts.append((x + np.cos(a) * r * 1.35, y + np.sin(a) * r))
            pen.polygon(pts, fill=tone)
        else:
            pen.ellipse((x-radius, y-radius, x+radius, y+radius), fill=tone)
    return recentered(im, .86)


def wear_motifs(steel):
    """Sparse tool scars or ceramic crazing with explicit hand-shaped outlines."""
    im, pen = mask_canvas()
    clusters = [(188, 214), (694, 134), (470, 509), (851, 692), (304, 870)]
    for cx, cy in clusters:
        angle = rng.uniform(-.4, .4) if steel else rng.uniform(-1.3, 2.0)
        for j in range(13):
            x = cx + N + rng.normal(0, 43)
            y = cy + N + rng.normal(0, 38)
            length = rng.uniform(8, 39) if steel else rng.uniform(7, 29)
            tone = int(rng.uniform(61, 192))
            a = angle + rng.normal(0,.30)
            q = [(x, y)]
            for k in range(4):
                a += rng.normal(0, .20 if steel else .62)
                x += np.cos(a) * length * (.4 - k*.067)
                y += np.sin(a) * length * (.4 - k*.067)
                q.append((x,y))
            pen.line(q, fill=tone, width=2 if j % 3 else 3)
            if not steel and j % 4 == 0:
                # Small stress branch joins the chip, rather than a full-tile
                # repeating grid. The coarse markings survive camera minification.
                x, y = q[1]
                pen.line([(x,y),(x+4,y-7),(x+10,y-10)], fill=tone//2,width=1)
    core = recentered(im, .78)
    border = np.maximum(np.roll(core,2,axis=0) - core*.48, 0)
    return core, border

def srgb(v):
    return np.asarray(np.clip(v, 0, 1) * 255 + .5, dtype=np.uint8)


def save(typ, base, height, orm):
    Image.fromarray(srgb(base)).save(out / f'{typ}-color.webp', quality=91, method=6)
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 17
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 17
    # The stored directions use a bounded XY grid. Its small angular step is
    # intentional: subtle micro-relief should not spray isolated specular dots
    # on mips. A deterministic exact palette keeps full-resolution files lean.
    length = np.maximum(np.hypot(dx, dy) / .186, 1)
    nx = np.round((-dx / length) * 42) * 3
    ny = np.round((dy / length) * 42) * 3
    ix, iy = ((nx/3).astype(int)+8), ((ny/3).astype(int)+8)
    cells = iy * 17 + ix
    occupied = np.unique(cells)
    if len(occupied) > 256:
        raise ValueError('Normal palette overflow')
    palette = np.zeros((256, 3), dtype=np.uint8)
    px, py = (occupied % 17 - 8)*3, (occupied // 17 - 8)*3
    palette[:len(occupied), 0] = 128 + px
    palette[:len(occupied), 1] = 128 + py
    palette[:len(occupied), 2] = np.round(127.5 + np.sqrt(127.5**2 - px**2 - py**2))
    index = np.zeros(17*17, dtype=np.uint8)
    index[occupied] = np.arange(len(occupied))
    normal = Image.fromarray(index[cells], mode='P')
    normal.putpalette(palette.reshape(-1).tolist())
    normal.save(out / f'{typ}-normal.png', optimize=True)
    # Quantize the slow packed channels only after box downsampling. Normal
    # and color keep twice the linear resolution, without a new fetch/binding.
    data = np.asarray(Image.fromarray(srgb(orm)).resize((ORM_N, ORM_N), Image.Resampling.BOX))
    data = np.minimum(255, (data.astype(np.uint16)+1)//3*3).astype(np.uint8)
    Image.fromarray(data).save(out / f'{typ}-orm.webp', lossless=True, method=6)



for typ in ('ceramic', 'alloy'):
    steel = typ == 'alloy'
    patina = value_field(6, 7) * .66 + value_field(17, 19) * .34
    temper = value_field(27, 43)
    # Long machining bands on the alloy, irregular kiln mottling on ceramic.
    # Use low enough frequencies to remain visible in the isometric camera.
    machining = value_field(5, 34) if steel else value_field(13, 11)
    brushing = .021 * value_field(18, 195) if steel else .006 * value_field(145, 139)
    grains = value_field(75, 79) * .013 + value_field(310, 323) * .004
    chatter, scratch, lip = scratches(steel)
    pits = pitting(steel)
    wear, bright_rim = wear_motifs(steel)
    chalk = np.clip(-patina * 2 - .18, 0, .52)
    # Controlled hue variation preserves the underlying ceramic/alloy material
    # colors. A scar interrupts the shade and changes specular response.
    level = (.805 if steel else .887) + patina * .245 + temper * .063 + machining * (.115 if steel else .083) + brushing + grains
    level += lip * (.19 if steel else .10) - chatter * .14 - scratch * .27 - pits * .23 - wear * .31 + bright_rim * (.21 if steel else .14)
    base = np.stack([level + chalk*.020, level + temper*.012, level + brushing*.34 - chalk*.021], -1)
    height = patina*.034 + temper*.012 + machining*.018 + brushing*.18 + grains*.14
    height += lip*.0085 - scratch*.0115 - chatter*.0055 - pits*.0135 - wear*.0090 + bright_rim*.0055
    # R AO, G roughness, B metallic. Keep those channels associated with the
    # same wear loci; polished scar lips are smoother than oxidized recesses.
    orm = np.stack([
        .98 - pits*.33 - scratch*.16 - chatter*.088 - wear*.164,
        (.75 if steel else .87) + patina*.105 + temper*.041 + machining*(.14 if steel else .11) + pits*.082 - lip*.155 + wear*.124 - bright_rim*.071,
        (.96 if steel else .87) + lip*.047 - chalk*.029 - pits*.10 - chatter*.024 - wear*.09 + bright_rim*.05,
    ], -1)
    save(typ, base, height, orm)
