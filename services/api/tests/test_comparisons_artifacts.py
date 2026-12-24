from __future__ import annotations

import hashlib
import json
import re
import uuid

import pytest

from conftest import NETWORK_ID, auth, run_job, scenario
from gridstorm_api.comparisons import branch_max_loading, compare_results, delta_row
from gridstorm_api.config import REPO_ROOT
from gridstorm_api.precomputed import ARTIFACT_KINDS, PrecomputedArtifacts

ALICE = uuid.UUID("11111111-1111-4111-8111-111111111111")
BOB = uuid.UUID("22222222-2222-4222-8222-222222222222")


def test_delta_math():
    assert delta_row(100.0, 120.0) == {
        "baseline": 100.0,
        "scenario": 120.0,
        "delta": 20.0,
        "delta_pct": 20.0,
    }
    assert delta_row(-50.0, -25.0)["delta_pct"] == pytest.approx(50.0)
    assert delta_row(0.0, 5.0) == {
        "baseline": 0.0,
        "scenario": 5.0,
        "delta": 5.0,
        "delta_pct": None,
    }
    assert delta_row(None, 5.0)["delta"] is None  # missing is never treated as 0
    assert delta_row(True, 1.0)["baseline"] is None
    assert delta_row(float("nan"), 1.0)["delta"] is None


def test_compare_results_carriers_and_branches():
    base = {
        "outcome": "feasible",
        "metrics": {
            "total_load_mwh": 400.0,
            "generation_by_carrier_mwh": {"gas": 240.0, "wind": 160.0},
        },
        "assets": {
            "lines": [{"id": "a", "loading_pct": [10.0, -60.0], "outaged": False}],
            "transformers": [{"id": "a", "loading_pct": [30.0], "outaged": False}],
            "links": [{"id": "k", "p_nom_mw": 50.0, "flow_mw": [-25.0, 10.0], "outaged": False}],
        },
    }
    scen = {
        "outcome": "feasible",
        "metrics": {
            "total_load_mwh": 480.0,
            "generation_by_carrier_mwh": {"gas": 300.0, "solar": 10.0},
        },
        "assets": {
            "lines": [{"id": "a", "loading_pct": [0.0, 0.0], "outaged": True}],
            "transformers": [{"id": "a", "loading_pct": [90.0], "outaged": False}],
            "links": [{"id": "k", "p_nom_mw": 50.0, "flow_mw": [50.0], "outaged": False}],
        },
    }
    assert branch_max_loading(base)[("link", "k")]["max_loading_pct"] == 50.0
    out = compare_results(base, scen)
    m = {r["metric"]: r for r in out["metrics"]}
    assert m["total_load_mwh"]["delta"] == 80.0 and m["total_load_mwh"]["unit"] == "MWh"
    assert m["total_load_mwh"]["delta_pct"] == pytest.approx(20.0)
    assert m["total_load_mwh"]["delta_unit"] == "MWh"
    carriers = {r["carrier"]: r for r in out["carriers"]["generation_by_carrier_mwh"]}
    assert carriers["gas"]["delta"] == 60.0
    assert carriers["wind"]["scenario"] is None and carriers["wind"]["delta"] is None
    assert carriers["solar"]["baseline"] is None
    branches = {(b["component"], b["id"]): b for b in out["branch_loading"]}
    assert branches[("line", "a")]["delta_pct_points"] == -60.0
    assert branches[("line", "a")]["scenario_outaged"] is True
    assert branches[("transformer", "a")]["delta_pct_points"] == 60.0
    assert branches[("link", "k")]["delta_pct_points"] == 50.0
    # ordered by |delta| desc
    assert [abs(b["delta_pct_points"]) for b in out["branch_loading"]] == [60.0, 60.0, 50.0]
    assert out["warnings"] == []
    assert compare_results({**base, "outcome": "infeasible"}, scen)["warnings"]


def _solved(**manifest):
    return {
        "outcome": "feasible",
        "engine": {"name": "pypsa", "version": "1.4.0", "formulation": "lopf"},
        "solver": {"name": "highs", "version": "1.16.0", "termination_condition": "optimal"},
        "metrics": {"unserved_energy_mwh": 0.0},
        "manifest": {
            "dataset_sha256": "a" * 64,
            "solver_options": {"threads": 1, "random_seed": 0, "time_limit": 300.0},
            "package_versions": {"pypsa": "1.4.0", "highspy": "1.16.0", "linopy": "0.10.1"},
            **manifest,
        },
    }


def test_comparison_flags_everything_that_changed_besides_the_scenario():
    base = _solved()
    assert compare_results(base, _solved())["warnings"] == []

    solver = _solved()
    solver["solver"] = {**solver["solver"], "version": "1.17.0"}
    cases = {
        "solver (baseline highs 1.16.0, scenario highs 1.17.0)": solver,
        f"network.nc sha256 (baseline {'a' * 64}, scenario {'b' * 64})": _solved(
            dataset_sha256="b" * 64
        ),
        "solver option threads (baseline 1, scenario 4)": _solved(
            solver_options={"threads": 4, "random_seed": 0, "time_limit": 300.0}
        ),
        "package linopy (baseline 0.10.1, scenario 0.11.0)": _solved(
            package_versions={"pypsa": "1.4.0", "highspy": "1.16.0", "linopy": "0.11.0"}
        ),
    }
    for expected, scen in cases.items():
        (warning,) = compare_results(base, scen)["warnings"]
        assert expected in warning and "Not a controlled comparison" in warning

    # A time limit that neither optimal solve reached cannot have changed the result.
    limit = _solved(solver_options={"threads": 1, "random_seed": 0, "time_limit": 120.0})
    assert compare_results(base, limit)["warnings"] == []


def test_infeasible_scenario_is_compared_as_missing_not_zero(client):
    base = run_job(client, scenario("inf-base"))
    failed = run_job(client, scenario("inf-scen", assumptions=["fake:infeasible"]))
    r = client.post(
        "/api/v1/comparisons", json={"baseline_job_id": base["id"], "scenario_job_id": failed["id"]}
    )
    assert r.status_code == 201, r.text
    rep = r.json()["report"]
    assert rep["scenario"]["outcome"] == "infeasible"
    assert any("scenario run outcome is 'infeasible'" in w for w in rep["warnings"])
    for row in [*rep["metrics"], *rep["carriers"]["generation_by_carrier_mwh"]]:
        assert row["scenario"] is None and row["delta"] is None, row
    assert all(b["delta_pct_points"] is None for b in rep["branch_loading"])


def test_comparison_flags_mitigation_and_horizon_changes_next_to_events(client):
    def warnings(base_spec, scen_spec):
        jobs = [run_job(client, s) for s in (base_spec, scen_spec)]
        body = {"baseline_job_id": jobs[0]["id"], "scenario_job_id": jobs[1]["id"]}
        found = client.post("/api/v1/comparisons", json=body).json()["report"]["warnings"]
        return [w for w in found if "Cost bases" not in w]  # the fixture network declares none

    no_shed = {"load_shedding": {"enabled": False}}
    base = scenario("ctl-base")
    assert warnings(base, scenario("ctl-event", demand=1.2)) == []
    # Changing only the mitigation is a mitigation study: one factor, no warning.
    assert warnings(base, scenario("ctl-mitigation", mitigation=no_shed)) == []
    (both,) = warnings(base, scenario("ctl-both", demand=1.2, mitigation=no_shed))
    assert "mitigation" in both
    (horizon,) = warnings(base, scenario("ctl-horizon", horizon={"start": 0, "snapshots": 1}))
    assert "horizon" in horizon


def test_comparison_endpoint_and_reports(client):
    base = run_job(client, scenario("cmp-base"))
    stress = run_job(client, scenario("cmp-stress", demand=1.5))
    r = client.post(
        "/api/v1/comparisons", json={"baseline_job_id": base["id"], "scenario_job_id": stress["id"]}
    )
    assert r.status_code == 201, r.text
    comp = r.json()
    rep = comp["report"]
    assert rep["schema_version"] == "gridstorm-comparison/1.0"
    assert rep["provenance"] == "calculated" and rep["network_id"] == NETWORK_ID
    m = {row["metric"]: row for row in rep["metrics"]}
    assert m["total_load_mwh"]["baseline"] == 400.0 and m["total_load_mwh"]["scenario"] == 600.0
    assert m["total_load_mwh"]["delta"] == 200.0 and m["total_load_mwh"]["delta_pct"] == 50.0
    assert m["unserved_energy_mwh"]["delta"] == pytest.approx(160.0)
    line = next(b for b in rep["branch_loading"] if b["component"] == "line")
    assert line["delta_pct_points"] == pytest.approx(20.0)
    assert {b["component"] for b in rep["branch_loading"]} == {"line", "transformer"}
    repro = rep["reproducibility"]
    assert repro["baseline"]["scenario_hash"] == base["scenario_hash"]
    assert repro["scenario"]["result_sha256"] == stress["result_sha256"]
    assert repro["scenario"]["scenario_spec"]["events"][0]["value"] == 1.5
    assert repro["baseline"]["dataset"]["network_sha256"] is not None
    assert repro["baseline"]["dataset"]["license"]["spdx"] == "CC0-1.0"
    canon = json.dumps(rep, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    assert hashlib.sha256(canon.encode()).hexdigest() == comp["report_sha256"]

    assert (
        client.get(f"/api/v1/comparisons/{comp['id']}").json()["report_sha256"]
        == comp["report_sha256"]
    )
    js = client.get(f"/api/v1/reports/{comp['id']}?format=json")
    assert js.status_code == 200 and js.json()["schema_version"] == "gridstorm-comparison/1.0"
    # The saved download verifies against the advertised checksum (LA-02).
    assert hashlib.sha256(js.content).hexdigest() == js.headers["x-gridstorm-report-sha256"]
    assert js.headers["x-gridstorm-report-sha256"] == comp["report_sha256"]
    again = client.post(
        "/api/v1/comparisons", json={"baseline_job_id": base["id"], "scenario_job_id": stress["id"]}
    )
    assert again.status_code == 200 and again.json()["id"] == comp["id"]  # no duplicate row
    md = client.get(f"/api/v1/reports/{comp['id']}?format=md")
    assert md.status_code == 200 and md.headers["content-type"].startswith("text/markdown")
    assert "# GridStorm comparison" in md.text and base["scenario_hash"] in md.text
    assert "## Reproducibility" in md.text

    run_md = client.get(f"/api/v1/reports/{base['id']}?format=md")
    assert run_md.status_code == 200 and "# GridStorm run" in run_md.text
    run_js = client.get(f"/api/v1/reports/{base['id']}").json()
    assert run_js["schema_version"] == "gridstorm-run-report/1.0"
    assert client.get(f"/api/v1/reports/{base['id']}?format=pdf").status_code == 422
    assert client.get(f"/api/v1/reports/{uuid.uuid4()}").status_code == 404
    assert client.get(f"/api/v1/comparisons/{uuid.uuid4()}").status_code == 404


def test_legacy_stored_report_exports_markdown_and_500s_keep_cors(client, monkeypatch):
    from gridstorm_api.db.models import ComparisonReport
    from gridstorm_api.routers import comparisons as router

    base = run_job(client, scenario("legacy-base"))
    stress = run_job(client, scenario("legacy-stress", demand=1.5))
    body = {"baseline_job_id": base["id"], "scenario_job_id": stress["id"]}
    comp = client.post("/api/v1/comparisons", json=body).json()
    # Rewrite the stored document as a pre-cost-basis, pre-percentage-point report.
    with client.app.state.ctx.db.session() as session:
        row = session.get(ComparisonReport, uuid.UUID(comp["id"]))
        legacy = json.loads(json.dumps(row.report))
        legacy.pop("cost_basis"), legacy.pop("costs_comparable")
        for metric in legacy["metrics"]:
            metric.pop("delta_unit")
        row.report = legacy
        session.commit()
    md = client.get(f"/api/v1/reports/{comp['id']}?format=md")
    assert md.status_code == 200, md.text
    hydrated = client.get(f"/api/v1/comparisons/{comp['id']}").json()["report"]
    for metric in hydrated["metrics"]:
        assert metric["delta_unit"] == ("pp" if metric["unit"] == "%" else metric["unit"])

    def explode(*_args, **_kwargs):
        raise RuntimeError("boom")

    monkeypatch.setattr(router, "comparison_markdown", explode)
    origin = {"Origin": "http://localhost:5173"}
    r = client.get(f"/api/v1/reports/{comp['id']}?format=md", headers=origin)
    assert r.status_code == 500 and r.json()["error"]["code"] == "internal_error"
    # Browsers must see the 500, not a CORS failure presented as "backend unreachable".
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert r.headers["x-content-type-options"] == "nosniff"


def test_comparison_requires_completed_jobs(client):
    done = run_job(client, scenario("cmp-ok"))
    failed = run_job(client, scenario("cmp-fail", assumptions=["fake:fail"]))
    r = client.post(
        "/api/v1/comparisons", json={"baseline_job_id": done["id"], "scenario_job_id": failed["id"]}
    )
    assert r.status_code == 409 and r.json()["error"]["code"] == "job_not_completed"
    r = client.post(
        "/api/v1/comparisons",
        json={"baseline_job_id": done["id"], "scenario_job_id": str(uuid.uuid4())},
    )
    assert r.status_code == 404


def test_comparison_with_private_job_is_private(client):
    pub = run_job(client, scenario("cmp-public"))
    priv = run_job(client, scenario("cmp-private", demand=1.2), headers=auth(ALICE))
    body = {"baseline_job_id": pub["id"], "scenario_job_id": priv["id"]}
    assert client.post("/api/v1/comparisons", json=body, headers=auth(BOB)).status_code == 404
    r = client.post(
        "/api/v1/comparisons", json={**body, "visibility": "public"}, headers=auth(ALICE)
    )
    assert r.status_code == 422 and r.json()["error"]["code"] == "visibility_conflict"
    r = client.post("/api/v1/comparisons", json=body, headers=auth(ALICE))
    assert r.status_code == 201 and r.json()["visibility"] == "private"
    cid = r.json()["id"]
    assert client.get(f"/api/v1/comparisons/{cid}", headers=auth(BOB)).status_code == 404
    assert client.get(f"/api/v1/reports/{cid}").status_code == 404
    assert client.get(f"/api/v1/reports/{cid}", headers=auth(ALICE)).status_code == 200


def test_precomputed_artifact_index_and_documents(client):
    page = client.get("/api/v1/artifacts").json()
    assert page["total"] == 4
    ids = {(a["engine"], a["artifact_id"]): a for a in page["items"]}
    assert ids[("pandapower", "listed-but-missing")]["available"] is False
    assert ids[("pandapower", "n1-tiny")]["description"] == "n1-tiny description"
    only = client.get("/api/v1/artifacts?engine=pypsa&kind=simulation").json()
    assert [a["artifact_id"] for a in only["items"]] == ["preset-base-result"]
    assert client.get(f"/api/v1/artifacts?network_id={NETWORK_ID}&limit=1").json()["total"] == 4
    assert client.get("/api/v1/artifacts?network_id=other").json()["total"] == 0

    r = client.get("/api/v1/artifacts/pandapower/n1-tiny")
    assert r.status_code == 200 and r.headers["x-gridstorm-payload-verified"] == "true"
    doc = r.json()
    assert doc["artifact"]["execution_mode"] == "precomputed"
    assert (
        client.get("/api/v1/artifacts/pandapower/tampered").headers["x-gridstorm-payload-verified"]
        == "false"
    )
    assert client.get("/api/v1/artifacts/pandapower/listed-but-missing").status_code == 404
    assert client.get("/api/v1/artifacts/pandapower/..%2Fsecrets").status_code == 404
    assert client.get("/api/v1/artifacts/nope/n1-tiny").status_code == 404
    r = client.get("/api/v1/artifacts?kind=no-such-kind")
    assert r.status_code == 422 and r.json()["error"]["code"]


def test_artifact_kinds_match_contract_and_committed_data(tmp_path):
    # VER-008: the API kind enum is the contract §5 list, and covers every committed artifact
    text = (REPO_ROOT / "docs" / "architecture" / "contracts.md").read_text(encoding="utf-8")
    contract = re.search(r'"kind": "([a-z0-9_|]+)"', text.split("## 5.")[1]).group(1).split("|")
    assert ARTIFACT_KINDS == tuple(contract)
    assert {"timeseries", "risk"} <= set(ARTIFACT_KINDS)

    root = REPO_ROOT / "data" / "artifacts"
    committed = []
    for index in root.glob("*/index.json"):
        raw = json.loads(index.read_text(encoding="utf-8"))
        committed += raw.get("artifacts", []) if isinstance(raw, dict) else raw
    assert committed and {e["kind"] for e in committed} <= set(ARTIFACT_KINDS)
    assert len(PrecomputedArtifacts(root).index()) == len(committed)

    # an entry with an unknown kind is skipped instead of breaking the index response
    (tmp_path / "eng").mkdir()
    entries = [{"artifact_id": "a", "kind": "bogus"}, {"artifact_id": "b", "kind": "risk"}]
    (tmp_path / "eng" / "index.json").write_text(json.dumps(entries))
    assert [i["artifact_id"] for i in PrecomputedArtifacts(tmp_path).index()] == ["b"]
