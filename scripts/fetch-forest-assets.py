# Reproducible downloads of the CC0 files listed in the checked-in manifest.
from pathlib import Path
import hashlib,io,json,urllib.request,zipfile
root=Path(__file__).resolve().parent.parent
manifest=json.loads((root/'scripts/forest-assets.json').read_text())
directory=root/'assets/forest';directory.mkdir(parents=True,exist_ok=True)
cache={}
for name,item in manifest.items():
    if '/' in name or '..' in name:raise ValueError('Unexpected output path')
    url=item['url']
    if not (url.startswith('https://dl.polyhaven.org/') or url=='https://ambientcg.com/get?file=Moss001_1K-JPG.zip'):raise ValueError('Unexpected source')
    if url not in cache:
        with urllib.request.urlopen(url,timeout=90) as response:cache[url]=response.read()
    data=cache[url]
    if 'archiveEntry' in item:data=zipfile.ZipFile(io.BytesIO(data)).read(item['archiveEntry'])
    if hashlib.md5(data).hexdigest()!=item['md5']:raise ValueError('Checksum mismatch '+name)
    (directory/name).write_bytes(data)
    print('Saved',name,len(data))
