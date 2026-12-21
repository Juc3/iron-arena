"""Validate the authored GLB snapshots without starting Blender."""
from pathlib import Path
import json
import math
import struct
import gzip

ROOT = Path(__file__).parent
for name in ("split-halo", "twin-orbit-censer"):
    results = {}
    for variant in ("master", "mobile"):
        f = ROOT / f"{name}.{variant}.glb"
        data = f.read_bytes() if f.is_file() else gzip.decompress((ROOT/f"{f.name}.gz").read_bytes())
        magic, version, length = struct.unpack_from("<4sII", data)
        assert (magic, version, length) == (b"glTF", 2, len(data))
        n, jtype = struct.unpack_from("<I4s", data, 12)
        assert jtype == b"JSON"
        doc = json.loads(data[20:20+n])
        assert doc["asset"]["version"] == "2.0" and not doc.get("animations")
        prim = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
        assert 3 <= len(prim) <= 5
        assert all(p.get("mode", 4) == 4 and "indices" in p and "NORMAL" in p["attributes"] for p in prim)
        triangles = sum(doc["accessors"][p["indices"]]["count"]//3 for p in prim)
        bounds = [doc["accessors"][p["attributes"]["POSITION"]] for p in prim]
        assert all(math.isfinite(q) for p in bounds for q in [*p["min"], *p["max"]])
        scene_bounds = [[round(fn(a[k][i] for a in bounds), 4) for i in range(3)] for k,fn in (("min",min),("max",max))]
        assert all(hi > lo for lo,hi in zip(*scene_bounds))
        assert not any("uri" in b for b in doc["buffers"])
        assert any("emissiveFactor" in m for m in doc["materials"])
        results[variant] = triangles
        size = (ROOT/f"{f.name}.gz").stat().st_size if (ROOT/f"{f.name}.gz").is_file() else len(data)
        print(f"PASS {name:17} {variant:7} {triangles:>6} tris | {len(prim)} material batches | {size:,} bytes stored | bounds {scene_bounds}")
    assert results["master"] > results["mobile"]*2, results
    assert results["mobile"] < 6000, results
