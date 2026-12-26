"""Isolated tests for local Asas de Luz defaults. No server is started."""
import importlib.util
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

SPEC = importlib.util.spec_from_file_location("putsputs_dev_server", Path(__file__).resolve().parents[1] / "dev-server.py")
SERVER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SERVER)


class AsasDefaultsTest(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        for name, path in {
            "ASAS_STATE": root / ".dev/asas-de-luz.json",
            "ASAS_BACKUP": root / ".dev/asas-de-luz.backup.json",
            "ASAS_DEFAULTS": root / "asas-defaults.js",
        }.items():
            old = getattr(SERVER, name)
            setattr(SERVER, name, path)
            self.addCleanup(setattr, SERVER, name, old)
        SERVER.ASAS_DEFAULTS.write_text("globalThis.PutsAsasDefaults = null;\n")
        self.values = {key: row[5] for key, row in SERVER.asas_fields().items()}

    def test_lifecycle(self):
        self.assertEqual(SERVER.read_asas_state(), {"revision": 0, "gabriel": None, "putsputs": None})
        state = SERVER.write_asas_action({"action": "save", "revision": 0, "values": self.values})
        self.assertEqual(state["revision"], 1)
        updated = {**self.values, "wingLight": -100000}
        SERVER.write_asas_action({"action": "save", "revision": 1, "values": updated})
        self.assertEqual(json.loads(SERVER.ASAS_BACKUP.read_text()), self.values)
        state = SERVER.write_asas_action({"action": "promote", "revision": 2})
        self.assertEqual(state["putsputs"], updated)
        script = SERVER.ASAS_DEFAULTS.read_text()
        self.assertEqual(json.loads(script.removeprefix("globalThis.PutsAsasDefaults = ").removesuffix(";\n")), updated)
        state = SERVER.write_asas_action({"action": "factory", "revision": 3})
        self.assertEqual(state["gabriel"], updated)
        self.assertIsNone(state["putsputs"])
        self.assertEqual(SERVER.ASAS_DEFAULTS.read_text(), "globalThis.PutsAsasDefaults = null;\n")

    def test_invalid_values(self):
        for values in ({}, {**self.values, "terrainRate": 1e6}, {**self.values, "wingStrands": 2.25}, {**self.values, "unknown": 2}, {**self.values, next(iter(self.values)): float("nan")},
                       {**self.values, next(iter(self.values)): float("inf")},
                       {**self.values, next(iter(self.values)): True},
                       {**self.values, next(iter(self.values)): 100000001}):
            with self.assertRaises(ValueError):
                SERVER.write_asas_action({"action": "save", "revision": 0, "values": values})
        with self.assertRaises(ValueError):
            SERVER.write_asas_action({"action": "promote", "revision": 0})
        self.assertFalse(SERVER.ASAS_STATE.exists())

    def test_modulations_persist_and_promote(self):
        control = next(iter(self.values))
        modulation = {"mode": "triangle", "amplitude": -10000000, "period": 0.05, "phase": 180}
        values = {**self.values, "modulations": {control: modulation}}
        for mode in ("sin", "cos", "iTime", "triangle", "saw", "square"):
            self.assertTrue(SERVER.valid_asas_values({**values, "modulations": {control: {**modulation, "mode": mode}}}))
        self.assertTrue(SERVER.valid_asas_values({**self.values, "modulations": {}}))
        SERVER.write_asas_action({"action": "save", "revision": 0, "values": values})
        self.assertEqual(SERVER.read_asas_state()["gabriel"], values)
        state = SERVER.write_asas_action({"action": "promote", "revision": 1})
        self.assertEqual(state["putsputs"], values)
        self.assertEqual(SERVER.read_asas_state()["putsputs"], values)
        SERVER.write_asas_action({"action": "save", "revision": 2, "values": self.values})
        self.assertEqual(json.loads(SERVER.ASAS_BACKUP.read_text()), values)

    def test_invalid_modulations(self):
        control = next(iter(self.values))
        good = {"mode": "sin", "amplitude": 1, "period": 1, "phase": 0}
        invalid = [None, [], {"unknown": good}, {control: None}, {control: {}},
                   {control: {**good, "extra": 1}}]
        for key, bad_values in {"mode": ["other", None, 1], "amplitude": [True, float("nan"), float("inf"), -10000001, 10000001],
                                "period": [False, 0, 0.049, 100001], "phase": [True, -181, 181]}.items():
            invalid.extend({control: {**good, key: value}} for value in bad_values)
        for modulations in invalid:
            with self.subTest(modulations=modulations), self.assertRaises(ValueError):
                SERVER.write_asas_action({"action": "save", "revision": 0,
                                        "values": {**self.values, "modulations": modulations}})
        self.assertFalse(SERVER.ASAS_STATE.exists())

    def test_concurrent_revision(self):
        def save(_):
            try:
                SERVER.write_asas_action({"action": "save", "revision": 0, "values": self.values})
                return True
            except RuntimeError:
                return False
        with ThreadPoolExecutor(max_workers=4) as pool:
            self.assertEqual(sum(pool.map(save, range(4))), 1)
        self.assertEqual(SERVER.read_asas_state()["revision"], 1)


if __name__ == "__main__":
    unittest.main()
