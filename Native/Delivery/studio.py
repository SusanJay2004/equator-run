"""Publish only game art needed for reimport. Unreal is installed separately."""
from pathlib import Path
import argparse, hashlib, json, re, zipfile

repo = Path(__file__).resolve().parents[2]

def textures(home, manifests):
    out = {}
    for name in manifests:
        records = json.loads((home / name).read_text(encoding="utf8"))
        for k, row in records.items():
            source = (home / row["path"]).resolve(strict=True)
            if not re.fullmatch(r"[a-zA-Z0-9_]+", k):
                raise ValueError(k)
            if home.name == "Cast":
                if source.parent != repo / "Native/Art/References":
                    raise ValueError(k)
                item = source.name
            else:
                if source.parent != home or source.stem != "T_" + k:
                    raise ValueError(k)
                item = source.name
            out[k] = dict(path=item,mode=row["mode"],w=row["w"],h=row["h"])
    return out

def build(studio, archive):
    work = studio.resolve() / "Work"
    art, cast = work / "Art", work / "Cast"
    props = textures(art, ["manifest.json","venues.json"])
    faces = textures(cast, ["manifest.json","neighbours.json"])
    if len(props)<47 or len(faces)!=8:
        raise RuntimeError("Missing source sheets")
    members = {f'Art/{v["path"]}': art / v["path"] for v in props.values()}
    # Retain the underlying face cages for cab / passenger LOD edits,
    # and the guide curves for re-grooming the characters from source.
    guides = [f"Cameo{i}.cage" for i in range(16)]
    guides += [f"{n}.curves.json" for n in ("Lan","Hami","Du","Mia")]
    guides += [f"Civic{i}.json" for i in range(16) if i!=7]
    guides += ["wardrobe.json","teams.json"]
    for name in guides:
        file = cast / name
        if file.suffix==".json":
            if not json.loads(file.read_text(encoding="utf8")):
                raise ValueError(name)
        else:
            with file.open("rb") as f:
                n = int.from_bytes(f.read(4), "little")
                m = int.from_bytes(f.read(4), "little")
            if not n or not m or m%3 or file.stat().st_size!=8+n*27+m*4:
                raise ValueError(name)
        members["Cast/"+name] = file
    counts = {}
    for ending in ["eas", "eag", "era"]:
        # EAS6 for static meshes, EAG6 for strands, EAR6 for skeletal rigs
        magic = b"EAR6" if ending=="era" else (ending.upper()+"6").encode()
        for file in sorted(cast.glob("*."+ending)):
            if not re.fullmatch(r"[a-zA-Z0-9_]+", file.stem):
                raise ValueError(file.name)
            with file.open("rb") as f:
                if f.read(4)!=magic:
                    raise ValueError(file.name)
            members["Cast/"+file.name] = file
            counts[ending] = 1+counts.get(ending,0)
    required = {f"Cast/Ride{i}.era" for i in range(21)}
    required.add("Cast/StreetHelmet.eas")
    required.update(f"Cast/Panels{i}.eas" for i in range(17,21))
    if not required <= members.keys():
        raise RuntimeError(f"Missing driveable models {required - members.keys()}")
    if counts.get("eas",0)<90 or counts.get("era",0)<168 or counts.get("eag",0)<19:
        raise RuntimeError(f"Incomplete geometry payload {counts}")
    archive.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=4) as z:
        for rel, file in sorted(members.items()):
            mode = zipfile.ZIP_STORED if file.suffix in {".png",".jpg"} else zipfile.ZIP_DEFLATED
            z.write(file,rel,compress_type=mode,compresslevel=4)
        z.writestr("Art/manifest.json",json.dumps(props,sort_keys=True))
        z.writestr("Cast/manifest.json",json.dumps(faces,sort_keys=True))
        z.write(repo/"THIRD_PARTY_NOTICES.md","THIRD_PARTY_NOTICES.md")
    size = archive.stat().st_size
    assert 0<size<2**31
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        for name in z.namelist():
            if name.endswith((".json",".md")):
                text = z.read(name).decode()
                assert not re.search(r"[a-zA-Z]:[/\\]+(?:Users|EquatorStudio)\b",text,re.I)
    with archive.open("rb") as f:
        sha = hashlib.file_digest(f,"sha256").hexdigest()
    print("geometry",counts,"surfaces",len(props),"portraits",len(faces))
    print(sha,size,archive.name)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("studio",type=Path)
    p.add_argument("archive",type=Path)
    a=p.parse_args()
    build(a.studio,a.archive)
