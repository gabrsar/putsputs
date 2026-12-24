"""Pack Thomas, Joseph & Ansty PDS shape tables mirrored in OBJ format.
Input filenames and source URLs are documented alongside the output.
Usage: python3 scripts/saturn-shapes.py <directory containing the four OBJ files>
"""
import struct
import sys
from pathlib import Path

SOURCES = ["S35_Daphnis", "S17_Pandora", "S16_Prometheus", "S7_Hyperion"]
out = Path(__file__).resolve().parents[1] / "assets/saturn/iss-shapes.bin"
with out.open("wb") as stream:
    stream.write(b"ISS1")
    for name in SOURCES:
        points, indices = [], []
        with (Path(sys.argv[1]) / (name + ".obj")).open() as f:
            for row in f:
                if row.startswith("v "):
                    points.extend(map(float, row.split()[1:]))
                elif row.startswith("f "):
                    a,b,c = [int(v.split("/")[0])-1 for v in row.split()[1:]]
                    indices.extend((a,b,c))
        assert len(points)%3 == 0 and 0 <= min(indices) <= max(indices) < len(points)//3 < 65536
        scale = max(map(abs, points))/32766
        stream.write(struct.pack("<IIf",len(points)//3,len(indices),scale))
        stream.write(struct.pack(f"<{len(points)}h",*(round(p/scale) for p in points)))
        stream.write(struct.pack(f"<{len(indices)}H",*indices))
        if stream.tell()%4:
            stream.write(b"\x00\x00")
