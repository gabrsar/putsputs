const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

test('the local Lab catalog accepts native EEL data, updates snapshots by ID and persists valid static JSON',()=>{
  const python = process.platform === 'win32' ? 'python' : 'python3';
  execFileSync(python,['-c',`
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import runpy

server = runpy.run_path("dev-server.py")
stage = server["stage_lab_snapshot"]
validate = server["valid_lab_snapshot"]
header = server["LAB_HEADER"]

def record(identity, name):
    layer = {"baseVals": {}, "init_eqs_eel": "", "frame_eqs_eel": ""}
    preset = {**layer, "version": 2, "pixel_eqs_eel": "", "warp": "", "comp": "",
              "shapes": [layer] * 4, "waves": [{**layer, "point_eqs_eel": ""}] * 4}
    return {"id": identity, "name": name, "preset": preset}

with TemporaryDirectory() as temp:
    catalog = Path(temp) / "lab-catalog.js"
    catalog.write_text(header + "[];\\n", encoding="utf-8")
    stage.__globals__["LAB_CATALOG"] = catalog
    one = record("58dd557b-bbd7-4ce7-a35f-5fab15918eaf", "Onda")
    two = record("58dd557b-bbd7-4ce7-a35f-5fab15918eae", "Outro preset")
    assert validate(one) and validate(two)
    assert not validate({**one, "preset": {"init_eqs_str": "return a;"}})
    stage(one)
    stage(two)
    stage({**one, "name": "Órbita"})
    result = catalog.read_text(encoding="utf-8").strip()
    entries = json.loads(result[len(header):-1])
    assert len(entries) == 2 and entries[0] == two
    assert entries[1]["name"] == "Órbita"
`],{ cwd: require('node:path').resolve(__dirname,'..'), stdio:'pipe' });
});
