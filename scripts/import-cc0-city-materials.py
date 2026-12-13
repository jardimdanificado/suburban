#!/usr/bin/env python3
"""Bake tileable city maps from official CC0 Poly Haven and ambientCG scans."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

from PIL import Image, ImageFilter, ImageStat

OUTPUT = Path(__file__).resolve().parents[1] / 'data/textures/city-materials'
# Source, neutral luminance, fine/broad contrast, resolution.
POLY = {
    'clay': ('clay_roof_tiles_02', 221, 1.75, .65, 512),
    'corrugated': ('corrugated_iron_02', 222, 2.45, .48, 512),
    'concrete': ('smooth_concrete_floor', 235, 1.05, .13, 512),
    'brick': ('painted_brick', 230, 1.25, .28, 512),
    'pavers': ('concrete_pavers_03', 220, 1.3, .42, 512),
    'leather': ('brown_leather', 225, 2.55, .36, 256),
    'thatch': ('thatch_roof_angled', 222, 1.35, .48, 256),
}
AMBIENT = {
    'plastic': ('Plastic011', 229, 2.25, .65, 256),
    'cardboard': ('Cardboard001', 227, 1.15, .70, 256),
}


def cached(cache, name, url):
    path = cache / name
    if not path.is_file():
        partial = path.with_suffix(path.suffix + '.part')
        subprocess.run(['curl', '-fLsS', '--retry', '2', '--max-time', '60', url, '-o', partial], check=True)
        partial.replace(path)
    return path


def provenance(path, url):
    return dict(url=url, bytes=path.stat().st_size, sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def polyhaven(cache, asset):
    api = 'https://api.polyhaven.com/'
    info = json.loads(cached(cache, f'{asset}-info.json', api + 'info/' + asset).read_text())
    catalog = json.loads(cached(cache, f'{asset}-files.json', api + 'files/' + asset).read_text())
    originals, maps = {}, {}
    for role, key in [('color', 'Diffuse' if 'Diffuse' in catalog else 'diff'), ('normal', 'nor_gl')]:
        entry = catalog[key]['1k']['jpg']
        url = entry['url']
        path = cached(cache, url.rsplit('/', 1)[-1], url)
        if path.stat().st_size != entry['size'] or hashlib.md5(path.read_bytes()).hexdigest() != entry['md5']:
            raise ValueError(f'Source differs from Poly Haven metadata: {path}')
        originals[role] = provenance(path, url)
        with Image.open(path) as image:
            maps[role] = image.convert('RGB')
    return maps, dict(id=asset, name=info['name'], provider='Poly Haven', authors=info['authors'],
                      dimensions_mm=info['dimensions'], page_url='https://polyhaven.com/a/' + asset,
                      license_url='https://polyhaven.com/license', originals=originals)


def ambientcg(cache, asset):
    url = f'https://ambientcg.com/api/v2/full_json?id={asset}&include=downloadData'
    info = json.loads(cached(cache, f'{asset}-info.json', url).read_text())['foundAssets'][0]
    downloads = info['downloadFolders']['default']['downloadFiletypeCategories']['zip']['downloads']
    entry = next(row for row in downloads if row['attribute'] == '1K-JPG')
    url = entry['fullDownloadPath']
    prefix = f'{asset}_1K-JPG'
    path = cached(cache, prefix + '.zip', url)
    if path.stat().st_size != entry['size']:
        raise ValueError(f'Source differs from ambientCG metadata: {path}')
    with zipfile.ZipFile(path) as archive:
        maps = {role: Image.open(archive.open(f'{prefix}_{name}.jpg')).convert('RGB')
                for role, name in [('color', 'Color'), ('normal', 'NormalGL')]}
    return maps, dict(id=asset, name=info['displayName'], provider='ambientCG', page_url='https://ambientcg.com/a/' + asset,
                      license_url='https://docs.ambientcg.com/license/', original=provenance(path, url))


def bake(maps, target, fine, broad, size):
    gray = maps['color'].convert('L').resize((size, size), Image.Resampling.LANCZOS)
    # Wrap the blur so the original tile borders still match.
    wrapped = Image.new('L', (size * 3, size * 3))
    for i in range(3):
        for j in range(3):
            wrapped.paste(gray, (i * size, j * size))
    local = wrapped.filter(ImageFilter.GaussianBlur(size / 23)).crop((size, size, size * 2, size * 2))
    mean = ImageStat.Stat(gray).mean[0]
    gray.putdata([round(max(75, min(255, target + fine * (value - near) + broad * (near - mean))))
                  for value, near in zip(gray.getdata(), local.getdata())])
    return {'color': gray.convert('RGB'), 'normal': maps['normal'].resize((size, size), Image.Resampling.BOX)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path('/tmp/suburban-cc0-downloads'))
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    sources = []
    for catalog, load in [(POLY, polyhaven), (AMBIENT, ambientcg)]:
        for kind, (asset, *settings) in catalog.items():
            maps, source = load(cache, asset)
            source['material'] = kind
            source['outputs'] = []
            for role, image in bake(maps, *settings).items():
                path = OUTPUT / f'{kind}_{role}.webp'
                image.save(path, 'WEBP', method=6, **({'quality': 88} if role == 'color' else {'lossless': True}))
                source['outputs'].append(dict(path=path.name, bytes=path.stat().st_size,
                                              sha256=hashlib.sha256(path.read_bytes()).hexdigest(), dimensions=list(image.size)))
            sources.append(source)
    manifest = dict(license='CC0-1.0', processing='Neutral albedo in sRGB; OpenGL normals in linear space.', sources=sources)
    (OUTPUT / 'sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
