"""Avant chaque mise en ligne, lancer python3 preparer.py dans ce dossier."""
from pathlib import Path
import hashlib, json, re
d = Path(__file__).resolve().parent
# L'accueil est servi à la racine. Aucune page de connexion dans la copie locale.
fichiers = ['app.js', 'data.js', 'manifest.webmanifest', 'installation.png']
for motif in ['icons/*.png', 'img/*.webp', 'fonts/*.woff2']:
    fichiers += sorted(p.relative_to(d).as_posix() for p in d.glob(motif))
source = (d / 'sw.js').read_text().split('// Logique du cache\n',1)[1]
# Une adresse propre à chaque script modifié empêche une ancienne
# installation de mélanger le nouveau HTML et les anciens scripts.
html = (d/'index.html').read_text()
adresses = ['./']
for f in fichiers:
    adresse = f
    if f.endswith('.js'):
        adresse += '?v=' + hashlib.sha256((d/f).read_bytes()).hexdigest()[:12]
        html, n = re.subn(r'src="' + re.escape(f) + r'(?:\?v=[0-9a-f]+)?"', 'src="' + adresse + '"', html)
        assert n == 1, f
    adresses.append(adresse)
(d/'index.html').write_text(html)
liste = json.dumps(adresses,indent=2)
h = hashlib.sha256((source+liste).encode())
for f in ['index.html'] + fichiers:
    h.update((d/f).read_bytes())
version = 'portique-' + h.hexdigest()[:14]
(d/'sw.js').write_text(f'// Liste et version produites par preparer.py\nconst VERSION = "{version}";\nconst FICHIERS = {liste};\n\n// Logique du cache\n' + source)
print(version, len(fichiers)+1, 'fichiers')
