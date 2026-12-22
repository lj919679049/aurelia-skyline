"""Build the self-contained project archive, leaving the videos separate."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text(encoding='utf8'))['version']
default = root.parent / f'弦月湾-天空之城-完整项目-v{version}.zip'
dest = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else default
base = ['README.md', 'index.html', 'game.css', '弦月湾-天空之城.html', 'package.json', 'lib/LICENSE']
items = [root / name for name in base]
globs = [
    'src/*.js', 'lib/*.js', 'assets/*.jpg', 'tools/*.py', 'tools/*.cpp',
    'tools/*.cjs', 'tools/*.mjs', 'docs/*.json', 'docs/*.md',
    'preview/实机图集.html', 'preview/contact.jpg', 'preview/[0-9][0-9]-*.jpg'
]
for pattern in globs:
    items.extend(sorted(root.glob(pattern)))
items = sorted(set(items))
if len(list(root.glob('preview/[0-9][0-9]-*.jpg'))) != 40:
    raise RuntimeError('Incomplete album')
for path in items:
    if not path.is_file() or path.is_symlink() or path.stat().st_size < 2:
        raise RuntimeError(f'Missing or invalid file {path.name}')
    if path.suffix == '.json':
        json.loads(path.read_text(encoding='utf-8'))
    if path.suffix == '.md':
        for url in re.findall(r'\]\(([^)]+)\)', path.read_text(encoding='utf-8')):
            if url.startswith('https://'):
                continue
            target = (path.parent / url.split('#')[0]).resolve()
            if target not in items:
                raise RuntimeError(f'Broken packaged link {url}')
dest.parent.mkdir(exist_ok=True, parents=True)
temp = dest.with_suffix('.part.zip')
names = {}
with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=8) as out:
    for path in items:
        name = 'aurelia/' + path.relative_to(root).as_posix()
        buf = path.read_bytes()
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 22, 0, 0, 0))
        info.external_attr = 0o100644 << 16
        info.compress_type = zipfile.ZIP_STORED if path.suffix == '.jpg' else zipfile.ZIP_DEFLATED
        out.writestr(info, buf, compresslevel=8)
        names[name] = hashlib.sha256(buf).hexdigest()
with zipfile.ZipFile(temp, 'r') as packed:
    if packed.testzip() is not None or sorted(names) != sorted(packed.namelist()):
        raise RuntimeError('Incomplete ZIP')
    for name, digest in names.items():
        if hashlib.sha256(packed.read(name)).hexdigest() != digest:
            raise RuntimeError(f'Failed to verify {name}')
temp.replace(dest)
print(dest.name, len(items), 'files', dest.stat().st_size, 'bytes')
print('SHA256', hashlib.sha256(dest.read_bytes()).hexdigest())
