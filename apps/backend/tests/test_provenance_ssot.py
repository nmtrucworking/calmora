from __future__ import annotations

import json
from pathlib import Path


def test_provenance_ssot_schema_and_frontend_parity() -> None:
    backend_ssot_path = Path(__file__).resolve().parents[1] / "app" / "seed" / "provenance_ssot.json"
    assert backend_ssot_path.is_file()

    payload = json.loads(backend_ssot_path.read_text(encoding="utf-8"))
    assert payload["datasetId"] == "senova-provenance-taxonomy-ssot"
    assert payload["$schemaVersion"] == "1.1.0"

    truth = payload["canonicalIngredientTruth"]
    assert truth["lotus"]["regionId"] == "an-giang"
    assert truth["lotus"]["materialFormId"] == "part-bup-sen-say-kho"
    assert truth["tea"]["regionId"] == "lam-dong"
    assert truth["tea"]["teaId"] == "tea-green-lam-dong"

    nodes = payload["locations"]["terroirAndCraftNodes"]
    node_ids = {node["id"] for node in nodes}
    assert {"an-giang", "lam-dong", "senova-hcm"} <= node_ids

    for cultivar in payload["lotusTaxonomy"]["cultivars"]:
        assert cultivar["originNodeId"] in node_ids

    for tea in payload["teaTaxonomy"]["baseTeas"]:
        assert tea["originNodeId"] in node_ids

    frontend_ssot_path = (
        Path(__file__).resolve().parents[3]
        / "apps"
        / "frontend"
        / "src"
        / "features"
        / "content"
        / "ssot"
        / "senovaProvenanceSsot.json"
    )
    if frontend_ssot_path.is_file():
        frontend_payload = json.loads(frontend_ssot_path.read_text(encoding="utf-8"))
        assert payload == frontend_payload
