#!/usr/bin/env python3
"""Bake neutral CC0 grain, a botanical atlas, and subtle window imperfections."""
import argparse
import hashlib
import json
import math
import zipfile
from pathlib import Path

from PIL import Image, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parent.parent
SCANS = ROOT / 'data/textures/surfaces'
OUTPUT = ROOT / 'data/textures/material-details'
ASSETS = {'cotton': 'cotton_jersey', 'wood': 'fine_grained_wood',
          'plaster': 'white_plaster_rough_02', 'metal': 'rusty_painted_metal'}


def save(image, name, color=False):
    path = OUTPUT / name
    image.save(path, 'WEBP', method=6, **({'quality': 90} if color else {'lossless': True}))
    return dict(path=name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(), dimensions=list(image.size))


def grass_detail(cache):
    info = json.loads((cache / 'leafy_grass-info.json').read_text())
    published = json.loads((cache / 'leafy_grass-files.json').read_text())['Diffuse']['1k']['jpg']
    original = cache / 'leafy_grass_diff_1k.jpg'
    data = original.read_bytes()
    if len(data) != published['size'] or hashlib.md5(data).hexdigest() != published['md5']:
        raise RuntimeError(f'Original integrity mismatch: {original}')
    grass = Image.open(original).convert('L').resize((512, 512), Image.Resampling.BOX)
    # Filter across repeat boundaries so broad shading fades without seams.
    tiled = Image.new('L', (1536, 1536))
    for y in range(3):
        for x in range(3):
            tiled.paste(grass, (x * 512, y * 512))
    broad = tiled.filter(ImageFilter.GaussianBlur(17)).crop((512, 512, 1024, 1024))
    mean = ImageStat.Stat(grass).mean[0]
    grass.putdata([round(max(144, min(255, 219 + 1.5 * (value - local) + .24 * (local - mean))))
                   for value, local in zip(grass.tobytes(), broad.tobytes())])
    source = dict(id='leafy_grass', name=info['name'], provider='Poly Haven', authors=info['authors'],
                  license='CC0-1.0', license_url='https://polyhaven.com/license', page_url='https://polyhaven.com/a/leafy_grass',
                  original=dict(url=published['url'], bytes=len(data), md5=published['md5'], sha256=hashlib.sha256(data).hexdigest()),
                  processing='Neutral sRGB luminance with reduced broad shading and enhanced leaf detail, tiled at 512px')
    return source, save(grass.convert('RGB'), 'grass_color.webp', True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path('/tmp/suburban-cc0-downloads'))
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    sources, outputs = [], []
    for kind, asset in ASSETS.items():
        original = Image.open(SCANS / f'{asset}_diff_1k.webp').convert('L').resize((512, 512), Image.Resampling.LANCZOS)
        mean = ImageStat.Stat(original).mean[0]
        if kind == 'plaster':
            broad = original.filter(ImageFilter.GaussianBlur(23))
            neutral = Image.new('L', original.size)
            neutral.putdata([round(max(208, min(255, 244 + .83 * (value - local) + .10 * (local - mean))))
                             for value, local in zip(original.getdata(), broad.getdata())])
        elif kind == 'wood':
            neutral = original.point(lambda v: round(max(105, min(255, 220 + 1.6 * (v - mean)))))
        else:
            neutral = original.point(lambda v: round(max(115, min(255, 222 * v / mean))))
        neutral = neutral.convert('RGB')
        outputs.append(save(neutral, f'{kind}_color.webp', True))
        for suffix, name in [('nor_gl', 'normal'), ('arm', 'surface')]:
            image = Image.open(SCANS / f'{asset}_{suffix}_1k.webp').convert('RGB').resize((512, 512), Image.Resampling.BOX)
            outputs.append(save(image, f'{kind}_{name}.webp'))
        processing = {'plaster': 'Neutral albedo: attenuated broad stains while keeping the photographed pits and trowel marks',
                      'wood': 'Neutral albedo with expanded contrast along the photographed grain'}.get(kind, 'Neutral luminance around 222/255')
        sources.append(dict(id=asset, provider='Poly Haven', source_manifest='../surfaces/sources.json',
                            processing=f'{processing}; maps reduced to 512px'))

    # Enlarge the photographed threads so the weave survives the game camera's mip levels.
    crop = (412, 350, 540, 478)
    fiber = Image.open(SCANS / 'hessian_230_diff_1k.webp').convert('L').crop(crop)
    fiber = fiber.point(lambda v: round(max(93, min(248, 184 + 1.38 * (v - 109)))))
    weave = Image.new('L', (256, 256))
    for y, row in enumerate([fiber, fiber.transpose(Image.Transpose.FLIP_TOP_BOTTOM)]):
        weave.paste(row, (0, y * 128))
        weave.paste(row.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (128, y * 128))
    outputs.append(save(weave.convert('RGB'), 'weave_color.webp', True))
    sources.append(dict(id='hessian_230', provider='Poly Haven', source_manifest='../surfaces/sources.json',
                        processing='Enlarged grayscale crop of the actual threads, mirrored to tile for clothes, flags and sails', crop=list(crop)))

    archive = args.cache / 'LeafSet001_1K-JPG.zip'
    metadata = json.loads((args.cache / 'LeafSet001-info.json').read_text())['foundAssets'][0]
    published = next(d for d in metadata['downloadFolders']['default']['downloadFiletypeCategories']['zip']['downloads'] if d['attribute'] == '1K-JPG')
    if archive.stat().st_size != published['size']:
        raise RuntimeError('Leaf atlas download size mismatch')
    with zipfile.ZipFile(archive) as z:
        if z.testzip():
            raise RuntimeError('Leaf atlas CRC mismatch')
        leaf = Image.open(z.open('LeafSet001_1K-JPG_Color.jpg')).convert('L')
        leaf_normal = Image.open(z.open('LeafSet001_1K-JPG_NormalGL.jpg')).convert('RGB')
        opacity = Image.open(z.open('LeafSet001_1K-JPG_Opacity.jpg')).convert('L')
    # One photographed lamina is fitted into existing leaf geometry. The crown
    # uses all six leaves and their original opacity to retain actual openings.
    crop = (53, 38, 249, 409)
    lamina = leaf.crop(crop).resize((256, 512), Image.Resampling.LANCZOS)
    lamina_normal = leaf_normal.crop(crop).resize((256, 512), Image.Resampling.BOX)
    alpha = opacity.crop(crop).resize((256, 512), Image.Resampling.LANCZOS)
    pixels = lamina.load()
    for y in range(512):
        valid = [x for x in range(256) if alpha.getpixel((x, y)) > 200]
        if not valid:
            for x in range(256):
                pixels[x, y] = 225
                lamina_normal.putpixel((x, y), (128, 128, 255))
            continue
        left, right = min(valid), max(valid)
        for x in range(256):
            if x < left or x > right:
                pixels[x, y] = pixels[max(left, min(right, x)), y]
                lamina_normal.putpixel((x, y), lamina_normal.getpixel((max(left, min(right, x)), y)))
    mean = ImageStat.Stat(lamina).mean[0]
    lamina = lamina.point(lambda v: round(max(130, min(255, 225 * v / mean)))).convert('RGBA')
    bark = Image.open(SCANS / 'bark_brown_02_diff_1k.webp').convert('L').resize((256, 512), Image.Resampling.LANCZOS)
    mean = ImageStat.Stat(bark).mean[0]
    bark = bark.point(lambda v: round(max(85, min(255, 220 * v / mean)))).convert('RGBA')
    bark_normal = Image.open(SCANS / 'bark_brown_02_nor_gl_1k.webp').convert('RGB').resize((256, 512), Image.Resampling.BOX)
    crown = leaf.resize((256, 512), Image.Resampling.LANCZOS)
    crown = crown.point(lambda v: max(110, min(255, round(v * 2.6)))).convert('RGBA')
    crown.putalpha(opacity.resize((256, 512), Image.Resampling.LANCZOS))
    color = Image.new('RGBA', (768, 512))
    normals = Image.new('RGB', (768, 512), (128, 128, 255))
    for i, image in enumerate([bark, lamina, crown]):
        color.paste(image, (i * 256, 0))
    for i, image in enumerate([bark_normal, lamina_normal, leaf_normal.resize((256, 512), Image.Resampling.BOX)]):
        normals.paste(image, (i * 256, 0))
    outputs.extend([save(color, 'botanical_color.webp', True), save(normals, 'botanical_normal.webp')])
    sources.append(dict(id='bark_brown_02', provider='Poly Haven', source_manifest='../surfaces/sources.json',
                        processing='Neutral bark luminance and OpenGL normal in the first botanical strip'))
    sources.append(dict(id=metadata['assetId'], name=metadata['displayName'], provider='ambientCG', license='CC0-1.0',
                        license_url='https://docs.ambientcg.com/license/', page_url='https://ambientcg.com/a/LeafSet001',
                        original=dict(url=published['fullDownloadPath'], bytes=archive.stat().st_size, sha256=hashlib.sha256(archive.read_bytes()).hexdigest()),
                        processing='Leaf crop and crown atlas resized to original UV strips; neutral luminance, crown alpha retained; bark from bark_brown_02', crop=list(crop)))
    # Glass remains translucent. Fine irregular streaks represent hand-made
    # panes and dirt; the texture is generated locally and dedicated to CC0.
    glass = Image.new('RGB', (256, 256))
    glass_normal = Image.new('RGB', (256, 256))
    rough = Image.new('RGB', (256, 256))
    height = lambda x, y: math.sin(x * .17 + math.sin(y * .024) * .6) * .06 + math.sin(x * .61 + y * .012) * .012
    for y in range(256):
        for x in range(256):
            streak = math.sin(x * .11 + math.sin(y * .04)) ** 12
            noise = ((x * 1973 + y * 9277) ^ (x * y * 26699)) % 256 / 255
            value = round(244 - streak * 22 - noise * 5)
            glass.putpixel((x, y), (value, value, value))
            dx, dy = height(x - 1, y) - height(x + 1, y), height(x, y - 1) - height(x, y + 1)
            length = math.hypot(dx, dy, 1)
            glass_normal.putpixel((x, y), tuple(round((v / length * .5 + .5) * 255) for v in [dx, dy, 1]))
            rough.putpixel((x, y), (255, round(70 + streak * 90 + noise * 14), 0))
    outputs.extend([save(glass, 'glass_color.webp', True), save(glass_normal, 'glass_normal.webp'), save(rough, 'glass_surface.webp')])
    sources.append(dict(id='window-imperfections', provider='Suburban', license='CC0-1.0', processing='Deterministic generated streaks, shallow waves and roughness; no external image'))
    grass_source, grass_map = grass_detail(args.cache)
    sources.append(grass_source)
    outputs.append(grass_map)
    manifest = dict(license='CC0-1.0', sources=sources, outputs=outputs)
    (OUTPUT / 'sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f'{len(outputs)} material detail maps generated, with provenance.')


if __name__ == '__main__':
    main()
