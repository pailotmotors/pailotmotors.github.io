"""Create a slim static Netlify bundle whose ZIP stays below 10 MB.

Uses the meshopt-compressed lite 112F model (assets/models/112F-lite.glb) and a
recompressed product-overview image. The full-fidelity GLB stays in dist/ only.
"""
from pathlib import Path
import shutil, zipfile
from PIL import Image

root = Path(__file__).resolve().parents[1]
source, output = root / 'dist', root / 'netlify-dist'
if output.exists():
    shutil.rmtree(output)
shutil.copytree(source, output, ignore=shutil.ignore_patterns('112F-web.glb', '112F-embedded.js', 'LICENSE.txt', '*.ttf'))
# the Ubuntu Sans variable font is 1 MB; keep it (used for body text)
shutil.copy(source / 'assets/fonts/ubuntu-sans.ttf', output / 'assets/fonts/ubuntu-sans.ttf')
mini = output / 'assets/mini-catalogue.jpeg'
im = Image.open(source / 'assets/mini-catalogue.jpeg').convert('RGB')
im = im.resize((1400, round(im.height * 1400 / im.width)), Image.LANCZOS)
im.save(mini, quality=80, optimize=True, progressive=True)
(output / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
(output / 'netlify.toml').write_text('[build]\n  command = ""\n  publish = "."\n')
archive = root / 'UPLOAD-THIS-pailot-netlify.zip'
files = sorted(p for p in output.rglob('*') if p.is_file())
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in files:
        z.write(p, p.relative_to(output))
size = archive.stat().st_size
print(f'Files: {len(files)}; ZIP: {size/1e6:.2f} MB -> {archive}')
assert size < 10_000_000, 'ZIP must stay below 10 MB'
