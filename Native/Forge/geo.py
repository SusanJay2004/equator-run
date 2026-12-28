"""Writer for survey-space bundles shared by DCC exports and Win64."""
from pathlib import Path
from struct import pack
import os
import zlib
import numpy as np

WORK = Path(os.environ["EQUATOR_WORK"])
CONTENT = Path(os.environ.get("EQUATOR_CONTENT", WORK.parent/"Equator"/"Content"))
OUTPUT = CONTENT/"IsleData"
REGIONS = OUTPUT/"Regions"
VERTEX = np.dtype([("p", "<f4", (3,)), ("uv", "<f4", (2,)), ("n", "i1", (3,)),
                   ("s", "u1"), ("tint", "u1", (3,)), ("layer", "u1")])
assert VERTEX.itemsize == 28


def parcel(vertices, indices):
    assert vertices.dtype == VERTEX
    ids = np.asarray(indices, dtype="<u4").reshape(-1)
    assert len(ids) % 3 == 0 and (not len(ids) or ids.max() < len(vertices))
    assert np.isfinite(vertices["p"]).all() and np.isfinite(vertices["uv"]).all()
    return pack("<5I", 0x36544745, len(vertices), len(ids), 0, 0) + vertices.tobytes() + ids.tobytes()


class Volume:
    def __init__(self, name):
        REGIONS.mkdir(exist_ok=True, parents=True)
        self.root = REGIONS / name
        self.rows = []
        self.archive = open(self.root.with_suffix(".edb.new"), "wb")

    def add(self, x, z, ranges, raw, near=0, ident=None):
        offset = self.archive.tell()
        data = zlib.compress(raw, 3)
        row = pack("<7fIQII", x, z, *ranges, near, len(self.rows) if ident is None else ident,
                   offset, len(data), len(raw))
        assert len(row) == 48
        self.rows.append(row)
        self.archive.write(data)

    def close(self):
        self.archive.close()
        self.root.with_suffix(".eix.new").write_bytes(pack("<II", 0x36584745, len(self.rows)) + b"".join(self.rows))
        for suffix in (".edb", ".eix"):
            self.root.with_suffix(suffix+".new").replace(self.root.with_suffix(suffix))
