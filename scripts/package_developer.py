#!/usr/bin/env python3
"""Build a clean-source, self-contained Linux amd64 developer alpha ZIP."""
import argparse
import datetime
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()


def digest(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    if run('git', 'status', '--porcelain'):
        raise SystemExit('Commit source changes first; the image must identify a clean source commit.')
    commit = run('git', 'rev-parse', 'HEAD')
    tag = f'stitchinator:alpha-test-{commit[:12]}'
    name = f'stitchinator-linux-amd64-alpha-{commit[:12]}'
    output = args.output.resolve()
    folder = output / name
    if folder.exists() or (output / f'{name}.zip').exists():
        raise SystemExit(f'Output already exists: {folder}. Choose a new output directory.')
    subprocess.run(['docker', 'build', '--platform', 'linux/amd64', '--build-arg',
                    f'VCS_REF={commit}', '-t', tag, '.'], cwd=ROOT, check=True)
    metadata = json.loads(run('docker', 'image', 'inspect', tag))[0]
    if metadata['Config']['Labels']['org.opencontainers.image.revision'] != commit:
        raise SystemExit('Image source label does not match HEAD.')
    folder.mkdir(parents=True)
    for template in sorted((ROOT / 'packaging' / 'developer').iterdir()):
        target = folder / template.name
        target.write_text(template.read_text().replace('stitchinator:local', tag))
        if template.suffix == '.sh':
            target.chmod(0o755)
    with gzip.open(folder / 'stitchinator-image.tar.gz', 'wb', compresslevel=6) as archive:
        process = subprocess.Popen(['docker', 'save', tag], stdout=subprocess.PIPE)
        try:
            shutil.copyfileobj(process.stdout, archive)
        finally:
            process.stdout.close()
        if process.wait():
            raise SystemExit('docker save failed; package is incomplete.')
    build = {'purpose': 'developer alpha testing', 'source_commit': commit,
             'image': tag, 'image_id': metadata['Id'],
             'platform': f"{metadata['Os']}/{metadata['Architecture']}",
             'built_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
             'docker': run('docker', 'version', '--format', '{{.Server.Version}}'),
             'compose': run('docker', 'compose', 'version', '--short')}
    (folder / 'BUILD.json').write_text(json.dumps(build, indent=2) + '\n')
    files = sorted(folder.iterdir())
    (folder / 'SHA256SUMS').write_text(''.join(f'{digest(path)}  {path.name}\n' for path in files))
    destination = output / f'{name}.zip'
    with zipfile.ZipFile(destination, 'w', compression=zipfile.ZIP_STORED) as archive:
        for path in sorted(folder.iterdir()):
            archive.write(path, f'{name}/{path.name}')
    checksum = destination.with_suffix('.zip.sha256')
    checksum.write_text(f'{digest(destination)}  {destination.name}\n')
    print(f'Package: {destination}\nChecksum: {checksum}\nImage: {tag}\nCommit: {commit}')


if __name__ == '__main__':
    main()
