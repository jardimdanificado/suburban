#!/usr/bin/env python3
"""Combine CC0 fibers/grain with the existing prop atlas's paint, seams and wear."""
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parent.parent
DIRECTORY = ROOT / 'data/textures/outdoor-props'
SCANS = ROOT / 'data/textures/surfaces'
CELL = 128

color = Image.open(DIRECTORY / 'color.png').convert('RGB')
normal = Image.open(DIRECTORY / 'normal.png').convert('RGB')
groups = {
    'fine_grained_wood': [0, 1, 7],
    'cotton_jersey': [3, 4, 5, 11, 14, *range(16, 32)],
    'hessian_230': [6],
}
sources = []
for asset, cells in groups.items():
    diffuse_path = SCANS / f'{asset}_diff_1k.webp'
    normal_path = SCANS / f'{asset}_nor_gl_1k.webp'
    diffuse = Image.open(diffuse_path).convert('RGB').resize((CELL, CELL), Image.Resampling.LANCZOS)
    relief = Image.open(normal_path).convert('RGB').resize((CELL, CELL), Image.Resampling.BOX)
    means = ImageStat.Stat(diffuse).mean
    for cell in cells:
        ox, oy = (cell % 8) * CELL, (cell // 8) * CELL
        for y in range(CELL):
            for x in range(CELL):
                rgb = color.getpixel((ox + x, oy + y))
                scan = diffuse.getpixel((x, y))
                # Keep painted stripes, patches and lettering; add photographed grain.
                color.putpixel((ox + x, oy + y), tuple(round(c * (.35 + .65 * max(.55, min(1.5, sample / mean))))
                    for c, sample, mean in zip(rgb, scan, means)))
                old = [v / 127.5 - 1 for v in normal.getpixel((ox + x, oy + y))]
                scanned = [v / 127.5 - 1 for v in relief.getpixel((x, y))]
                # The atlas is flipY=false; its v direction opposes the source image.
                n = [old[0] + scanned[0] * .65, old[1] - scanned[1] * .65, old[2] * max(.2, scanned[2])]
                length = math.hypot(*n)
                normal.putpixel((ox + x, oy + y), tuple(round((v / length * .5 + .5) * 255) for v in n))
    sources.append(dict(id=asset, cells=cells, inputs=[dict(path=str(path.relative_to(ROOT)), sha256=hashlib.sha256(path.read_bytes()).hexdigest())
                   for path in [diffuse_path, normal_path]]))
for name, image in [('color', color), ('normal', normal)]:
    image.save(DIRECTORY / f'{name}.png', optimize=True)
manifest = dict(license='CC0-1.0', source_manifest='../surfaces/sources.json',
    processing='Existing procedural colors, seams, paint and wear multiplied by normalized CC0 albedo; normals combined and renormalized. Atlas flipY=false: scan green direction inverted.',
    cell_size=CELL, sources=sources,
    outputs=[dict(path=name, sha256=hashlib.sha256((DIRECTORY / name).read_bytes()).hexdigest()) for name in ['color.png', 'normal.png']])
(DIRECTORY / 'sources.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('CC0 wood, cotton and burlap baked into the shared prop atlas.')
