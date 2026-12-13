#!/usr/bin/env python3
"""Download and verify the game's small, fixed selection of Poly Haven CC0 scans."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ['sand_03', 'brown_mud_dry', 'farm_soil', 'cotton_jersey', 'hessian_230', 'fine_grained_wood',
          'bark_brown_02', 'white_plaster_rough_02', 'rusty_painted_metal']
SOIL_RESOLUTIONS = {'brown_mud_dry': 128, 'farm_soil': 128}
MAPS = [('Diffuse', 'diff', 'albedo'), ('nor_gl', 'nor_gl', 'OpenGL normal'), ('arm', 'arm', 'R=AO, G=roughness, B=metalness')]


def download(url, path):
    if not path.exists():
        subprocess.run(['curl', '-sS', '-L', '--fail', '--retry', '2', '--max-time', '90',
                        '-A', 'Suburban/1.0 (CC0 texture integration)', url, '-o', str(path)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path('/tmp/suburban-cc0-downloads'))
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    output = ROOT / 'data/textures/surfaces'
    output.mkdir(parents=True, exist_ok=True)
    sources = []
    for asset_id in ASSETS:
        metadata = {}
        for endpoint in ['info', 'files']:
            path = args.cache / f'{asset_id}-{endpoint}.json'
            download(f'https://api.polyhaven.com/{endpoint}/{asset_id}', path)
            metadata[endpoint] = json.loads(path.read_text())
        info = metadata['info']
        source = dict(id=asset_id, name=info['name'], provider='Poly Haven',
                      page_url=f'https://polyhaven.com/a/{asset_id}',
                      metadata_url=f'https://api.polyhaven.com/info/{asset_id}',
                      files_url=f'https://api.polyhaven.com/files/{asset_id}',
                      authors=info['authors'], dimensions_mm=info['dimensions'], maps=[])
        for api_key, suffix, role in MAPS:
            published = metadata['files'][api_key]['1k']['jpg']
            original = args.cache / f'{asset_id}_{suffix}_1k.jpg'
            download(published['url'], original)
            data = original.read_bytes()
            if len(data) != published['size'] or hashlib.md5(data).hexdigest() != published['md5']:
                raise RuntimeError(f'Original integrity mismatch: {original}')
            resolution = SOIL_RESOLUTIONS.get(asset_id)
            derived = output / f'{asset_id}_{suffix}_{resolution or "1k"}.webp'
            with Image.open(original) as image:
                if image.width != 1024 or not 1000 <= image.height <= 1050:
                    raise RuntimeError(f'Unexpected scan size: {original}')
                rgb = image.convert('RGB')
                if resolution:
                    rgb = rgb.resize((resolution, resolution), Image.Resampling.BOX)
                options = dict(method=6, lossless=suffix != 'diff')
                if suffix == 'diff':
                    options['quality'] = 90
                if not derived.exists():
                    rgb.save(derived, 'WEBP', **options)
                with Image.open(derived) as decoded:
                    if decoded.size != rgb.size or (suffix != 'diff' and decoded.tobytes() != rgb.tobytes()):
                        raise RuntimeError(f'Lossless data verification failed: {derived}')
            encoded = derived.read_bytes()
            source['maps'].append(dict(role=role, suffix=suffix, dimensions_px=list(rgb.size),
                original=dict(url=published['url'], bytes=len(data), md5=published['md5'], sha256=hashlib.sha256(data).hexdigest()),
                derived=dict(path=derived.name, bytes=len(encoded), sha256=hashlib.sha256(encoded).hexdigest(), **options)))
            print(f'{derived.name}: {len(encoded):,} bytes', flush=True)
        sources.append(source)
    manifest = dict(license='CC0-1.0', license_url='https://creativecommons.org/publicdomain/zero/1.0/',
                    provider_license_url='https://polyhaven.com/license',
                    processing=dict(tool='Pillow', resolution='128 px soil maps; native 1K dimensions for other scans',
                        albedo='WebP quality=90; sRGB', normal_and_arm='Lossless WebP; linear data',
                        changes='Soil maps downsampled with box averaging; no channel repacking or normal inversion'),
                    sources=sources)
    (output / 'sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    # Grass only needs the diffuse image for the neutral foliage texture.
    for endpoint in ['info', 'files']:
        download(f'https://api.polyhaven.com/{endpoint}/leafy_grass', args.cache / f'leafy_grass-{endpoint}.json')
    grass = json.loads((args.cache / 'leafy_grass-files.json').read_text())['Diffuse']['1k']['jpg']
    download(grass['url'], args.cache / 'leafy_grass_diff_1k.jpg')
    ambient_meta = args.cache / 'LeafSet001-info.json'
    ambient_zip = args.cache / 'LeafSet001_1K-JPG.zip'
    download('https://ambientcg.com/api/v2/full_json?id=LeafSet001&include=downloadData', ambient_meta)
    ambient = json.loads(ambient_meta.read_text())['foundAssets'][0]
    published = next(file for file in ambient['downloadFolders']['default']['downloadFiletypeCategories']['zip']['downloads']
                     if file['attribute'] == '1K-JPG')
    download(published['fullDownloadPath'], ambient_zip)
    subprocess.run(['python3', str(ROOT / 'scripts/build-cc0-material-details.py'), '--cache', str(args.cache)], check=True)


if __name__ == '__main__':
    main()
