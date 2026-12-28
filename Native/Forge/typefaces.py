"""Fetch the unmodified OFL fonts used by the native HUD."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen, Request
import json, os, time

root=Path(os.environ['EQUATOR_WORK']).parent/'Equator'/'Content'/'IsleData'/'Type'
root.mkdir(parents=True,exist_ok=True)
index=Path(__file__).with_name('fonts.json')
noto="https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/"
barlow="https://raw.githubusercontent.com/google/fonts/main/ofl/barlowcondensed/"
files={
    "NotoSansCJKsc-"+weight+".otf":noto+"OTF/SimplifiedChinese/NotoSansCJKsc-"+weight+".otf"
    for weight in ("Medium","Bold")
}
for weight in ("SemiBold","BoldItalic","ExtraBold"):
    f="BarlowCondensed-"+weight+".ttf"
    files[f]=barlow+f
files.update({"Noto-OFL.txt":noto+"LICENSE","Barlow-OFL.txt":barlow+"OFL.txt"})
pinned=json.loads(index.read_text()) if index.is_file() else {}
def download(item):
    f,url=item
    path=root/f
    for attempt in range(4):
        try:
            if path.exists() and (not pinned or sha256(path.read_bytes()).hexdigest()==pinned[f]):
                data=path.read_bytes()
            else:
                with urlopen(Request(url,headers={'User-Agent':'EquatorRunAssetBuild/6.0'}),timeout=90) as resp:
                    data=resp.read()
            if f.endswith('.txt'):
                assert b'OPEN FONT LICENSE' in data
            else:
                assert data[:4] in (b'OTTO',b'\x00\x01\x00\x00') and len(data)>(10000000 if f.endswith('.otf') else 45000)
            digest=sha256(data).hexdigest()
            if pinned and pinned[f]!=digest:raise ValueError("font digest "+f)
            if not path.is_file() or path.read_bytes()!=data:path.write_bytes(data)
            print(f,len(data),digest[:12],flush=True)
            return f,digest
        except Exception as error:
            if attempt==3:raise
            print(f,str(error),flush=True)
            time.sleep(2**attempt)
with ThreadPoolExecutor(2) as pool:
    result=dict(pool.map(download,files.items()))
if not index.is_file():index.write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
